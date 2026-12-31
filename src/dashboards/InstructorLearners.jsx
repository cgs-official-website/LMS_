import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api.js'

function initialsOf(name) {
  return (name || '')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : '—'
}

function InstructorLearners() {
  const [learners, setLearners] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [courseFilter, setCourseFilter] = useState('All')
  const [selectedLearner, setSelectedLearner] = useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    const fetchLearners = async () => {
      try {
        setLoading(true)
        setError('')
        const data = await apiRequest('/instructor/learners')
        if (!cancelled) setLearners(data.learners || [])
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Something went wrong.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchLearners()
    return () => { cancelled = true }
  }, [])

  const courses = useMemo(() => {
    const map = new Map()
    learners.forEach((learner) => {
      if (!map.has(learner.courseId)) {
        map.set(learner.courseId, learner.course)
      }
    })
    return [...map.entries()].map(([id, title]) => ({ id, title }))
  }, [learners])

  const filteredLearners = useMemo(() => {
    return learners.filter((learner) => {
      const matchesSearch =
        (learner.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (learner.email || '').toLowerCase().includes(searchTerm.toLowerCase())

      const matchesStatus =
        statusFilter === 'All' || learner.status === statusFilter

      const matchesCourse =
        courseFilter === 'All' || learner.courseId === courseFilter

      return matchesSearch && matchesStatus && matchesCourse
    })
  }, [learners, searchTerm, statusFilter, courseFilter])

  const uniqueLearnerIds = useMemo(
    () => new Set(learners.map((learner) => learner.learnerId)),
    [learners],
  )

  const activeLearnerIds = useMemo(
    () => new Set(learners.filter((l) => l.status === 'Active').map((l) => l.learnerId)),
    [learners],
  )

  const totalLearners = uniqueLearnerIds.size
  const activeCount = activeLearnerIds.size
  const inactiveCount = totalLearners - activeCount

  return (
    <div className="instructor-learners-page">
      <div className="instructor-learners-header">
        <div>
          <span className="instructor-header-label">
            LEARNER MANAGEMENT
          </span>
          <h1>Learners</h1>
          <p>
            View learners who purchased your courses and manage your learner
            relationships.
          </p>
        </div>

        <div className="instructor-learners-header-count">
          <span>Courses</span>
          <strong>{String(courses.length).padStart(2, '0')}</strong>
        </div>
      </div>

      <div className="instructor-learners-stats">
        <div className="instructor-learners-stat">
          <span>Total Learners</span>
          <strong>{totalLearners.toString().padStart(2, '0')}</strong>
          <small>Across your courses</small>
        </div>

        <div className="instructor-learners-stat">
          <span>Active Learners</span>
          <strong>{activeCount.toString().padStart(2, '0')}</strong>
          <small>Active accounts</small>
        </div>

        <div className="instructor-learners-stat">
          <span>Inactive Learners</span>
          <strong>{inactiveCount.toString().padStart(2, '0')}</strong>
          <small>Inactive accounts</small>
        </div>

        <div className="instructor-learners-stat">
          <span>Enrollments</span>
          <strong>{learners.length.toString().padStart(2, '0')}</strong>
          <small>Course purchases</small>
        </div>
      </div>

      <div className="instructor-learners-content">
        <div className="instructor-learners-section-heading">
          <div>
            <h2>All Learners</h2>
            <p>Learners enrolled in your courses through verified purchases.</p>
          </div>

          <span>{filteredLearners.length} enrollments found</span>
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
              <option key={course.id} value={course.id}>
                {course.title}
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
                    <th>Purchased</th>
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
                            {initialsOf(learner.name)}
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
                        <span className="instructor-learner-last-active">
                          {formatDate(learner.purchasedAt)}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`instructor-learner-status ${
                            learner.status === 'Active' ? 'active' : 'inactive'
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
                  <p>
                    {learners.length === 0
                      ? 'No learners yet — once learners purchase your published courses, they will appear here.'
                      : 'Try changing your search or filter selection.'}
                  </p>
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
                {initialsOf(selectedLearner.name)}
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
                <span>Course Content Items</span>
                <strong>{selectedLearner.contentCount}</strong>
              </div>

              <div>
                <span>Purchase Date</span>
                <strong>{formatDate(selectedLearner.purchasedAt)}</strong>
              </div>

              <div>
                <span>Account Status</span>
                <strong>{selectedLearner.status}</strong>
              </div>
            </div>

            <p className="instructor-learner-last-active">
              Learning progress and assessment details become available once
              learner activity tracking is enabled.
            </p>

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
