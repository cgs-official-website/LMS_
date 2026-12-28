
import { useEffect, useMemo, useState } from 'react'

function InstructorLearners() {
  const [learners, setLearners] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [courseFilter, setCourseFilter] = useState('All')
  const [selectedLearner, setSelectedLearner] = useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    const fetchLearners = async () => {
      try {
        setLoading(true)
        setError('')

        const token = localStorage.getItem('nexora_token')

        if (!token) {
          throw new Error('Please log in again to continue.')
        }

        const response = await fetch('/api/instructor/learners', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to fetch learners.')
        }

        setLearners(data.learners || [])
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Something went wrong.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchLearners()

    return () => controller.abort()
  }, [])

  const courses = useMemo(
    () => [...new Set(learners.map((learner) => learner.course))],
    [learners],
  )

  const filteredLearners = useMemo(() => {
    return learners.filter((learner) => {
      const matchesSearch =
        (learner.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (learner.email || '').toLowerCase().includes(searchTerm.toLowerCase())

      const matchesStatus =
        statusFilter === 'All' || learner.status === statusFilter

      const matchesCourse =
        courseFilter === 'All' || learner.course === courseFilter

      return matchesSearch && matchesStatus && matchesCourse
    })
  }, [learners, searchTerm, statusFilter, courseFilter])

  const activeCount = learners.filter(
    (learner) => learner.status === 'Active',
  ).length

  const averageProgress =
    learners.length > 0
      ? Math.round(
          learners.reduce(
            (total, learner) => total + (Number(learner.progress) || 0),
            0,
          ) / learners.length,
        )
      : 0

  const totalLessons = courses.reduce((total, course) => {
    const courseData = learners.find(
      (learner) => learner.course === course,
    )

    return total + (Number(courseData?.totalLessons) || 0)
  }, 0)

  return (
    <div className="instructor-learners-page">
      <div className="instructor-learners-header">
        <div>
          <span className="instructor-header-label">
            LEARNER MANAGEMENT
          </span>
          <h1>Learners</h1>
          <p>
            View your learners, monitor their learning progress and
            understand their course activity.
          </p>
        </div>

        <div className="instructor-learners-header-count">
          <span>Total Lessons</span>
          <strong>{String(totalLessons).padStart(2, '0')}</strong>
        </div>
      </div>

      <div className="instructor-learners-stats">
        <div className="instructor-learners-stat">
          <span>Total Learners</span>
          <strong>{learners.length.toString().padStart(2, '0')}</strong>
          <small>Across your courses</small>
        </div>

        <div className="instructor-learners-stat">
          <span>Active Learners</span>
          <strong>{activeCount.toString().padStart(2, '0')}</strong>
          <small>Currently active</small>
        </div>

        <div className="instructor-learners-stat">
          <span>Inactive Learners</span>
          <strong>
            {(learners.length - activeCount).toString().padStart(2, '0')}
          </strong>
          <small>Need attention</small>
        </div>

        <div className="instructor-learners-stat">
          <span>Average Progress</span>
          <strong>{averageProgress}%</strong>
          <small>Across all learners</small>
        </div>
      </div>

      <div className="instructor-learners-content">
        <div className="instructor-learners-section-heading">
          <div>
            <h2>All Learners</h2>
            <p>Manage and monitor learners enrolled in your courses.</p>
          </div>

          <span>{filteredLearners.length} learners found</span>
        </div>

        <div className="instructor-learners-filters">
          <div className="instructor-learners-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search by learner name or email..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          <select
            value={courseFilter}
            onChange={(event) => setCourseFilter(event.target.value)}
          >
            <option value="All">All Courses</option>
            {courses.map((course) => (
              <option key={course} value={course}>
                {course}
              </option>
            ))}
          </select>
        </div>

        <div className="instructor-learners-table-wrapper">
          {loading ? (
            <div className="instructor-learners-empty">
              <h3>Loading learners...</h3>
              <p>Please wait while we fetch your learners.</p>
            </div>
          ) : error ? (
            <div className="instructor-learners-empty">
              <h3>Unable to load learners</h3>
              <p>{error}</p>
            </div>
          ) : (
            <>
              <table className="instructor-learners-table">
                <thead>
                  <tr>
                    <th>Learner</th>
                    <th>Course</th>
                    <th>Progress</th>
                    <th>Last Active</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredLearners.map((learner) => (
                    <tr key={learner.id}>
                      <td>
                        <div className="instructor-learner-person">
                          <div className="instructor-learner-avatar">
                            {learner.initials}
                          </div>
                          <div>
                            <strong>{learner.name}</strong>
                            <span>{learner.email}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="instructor-learner-course">
                          {learner.course}
                        </span>
                      </td>

                      <td>
                        <div className="instructor-learner-progress">
                          <div className="instructor-learner-progress-info">
                            <strong>{learner.progress}%</strong>
                            <span>
                              {learner.completedLessons}/{learner.totalLessons}
                            </span>
                          </div>

                          <div className="instructor-learner-progress-track">
                            <div
                              className="instructor-learner-progress-fill"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, Number(learner.progress) || 0),
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="instructor-learner-last-active">
                          {learner.lastActive}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`instructor-learner-status ${
                            learner.status === 'Active'
                              ? 'active'
                              : 'inactive'
                          }`}
                        >
                          {learner.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="instructor-learner-view-btn"
                          onClick={() => setSelectedLearner(learner)}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredLearners.length === 0 && (
                <div className="instructor-learners-empty">
                  <h3>No learners found</h3>
                  <p>Try changing your search or filter selection.</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {selectedLearner && (
        <div
          className="instructor-learner-modal-backdrop"
          onClick={() => setSelectedLearner(null)}
        >
          <div
            className="instructor-learner-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="instructor-learner-modal-header">
              <div>
                <span className="instructor-header-label">
                  LEARNER PROFILE
                </span>
                <h2>Learner Details</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedLearner(null)}
                aria-label="Close learner details"
              >
                ×
              </button>
            </div>

            <div className="instructor-learner-modal-person">
              <div className="instructor-learner-avatar large">
                {selectedLearner.initials}
              </div>

              <div>
                <h3>{selectedLearner.name}</h3>
                <p>{selectedLearner.email}</p>
              </div>
            </div>

            <div className="instructor-learner-detail-grid">
              <div>
                <span>Enrolled Course</span>
                <strong>{selectedLearner.course}</strong>
              </div>

              <div>
                <span>Learning Progress</span>
                <strong>{selectedLearner.progress}%</strong>
              </div>

              <div>
                <span>Lessons Completed</span>
                <strong>
                  {selectedLearner.completedLessons} / {selectedLearner.totalLessons}
                </strong>
              </div>

              <div>
                <span>Assessment Score</span>
                <strong>{selectedLearner.score}%</strong>
              </div>

              <div>
                <span>Last Active</span>
                <strong>{selectedLearner.lastActive}</strong>
              </div>

              <div>
                <span>Account Status</span>
                <strong>{selectedLearner.status}</strong>
              </div>
            </div>

            <button
              type="button"
              className="instructor-learner-modal-close"
              onClick={() => setSelectedLearner(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default InstructorLearners
