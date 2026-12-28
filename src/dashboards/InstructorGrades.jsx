
import { useEffect, useMemo, useState } from 'react'

function getPercentage(marks, maxMarks) {
  if (marks === '' || !maxMarks) return 0
  return Math.round((Number(marks) / maxMarks) * 100)
}

function getGradeLetter(percentage) {
  if (percentage >= 90) return 'A+'
  if (percentage >= 80) return 'A'
  if (percentage >= 70) return 'B'
  if (percentage >= 60) return 'C'
  if (percentage >= 50) return 'D'
  return 'F'
}

function formatGradeDate(dateString) {
  if (!dateString) return 'Not set'

  const [year, month, day] = dateString.split('-')

  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
  ).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function InstructorGrades() {
  const [grades, setGrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [apiError, setApiError] = useState('')

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [courseFilter, setCourseFilter] = useState('All')
  const [selectedGrade, setSelectedGrade] = useState(null)
  const [marks, setMarks] = useState('')
  const [feedback, setFeedback] = useState('')
  const [gradeError, setGradeError] = useState('')

  // Fetch grades from backend
  useEffect(() => {
    async function fetchGrades() {
      try {
        setLoading(true)
        setApiError('')

        const token = localStorage.getItem('nexora_token')

        if (!token) {
          throw new Error('Please log in again.')
        }

        const response = await fetch('/api/instructor/grades', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to fetch grades.')
        }

        setGrades(data.grades || [])
      } catch (error) {
        setApiError(error.message)
      } finally {
        setLoading(false)
      }
    }

    fetchGrades()
  }, [])

  const courses = useMemo(
    () => [...new Set(grades.map((item) => item.course))],
    [grades],
  )

  const filteredGrades = grades.filter((item) => {
    const search = searchTerm.toLowerCase()

    const matchesSearch =
      item.learner.toLowerCase().includes(search) ||
      item.assessment.toLowerCase().includes(search) ||
      item.course.toLowerCase().includes(search)

    const matchesStatus =
      statusFilter === 'All' || item.status === statusFilter

    const matchesCourse =
      courseFilter === 'All' || item.course === courseFilter

    return matchesSearch && matchesStatus && matchesCourse
  })

  const gradedRecords = grades.filter(
    (item) => item.status === 'Graded',
  )

  const pendingCount = grades.filter(
    (item) => item.status === 'Pending',
  ).length

  const averageScore = gradedRecords.length
    ? Math.round(
        gradedRecords.reduce(
          (total, item) =>
            total + getPercentage(item.marks, item.maxMarks),
          0,
        ) / gradedRecords.length,
      )
    : 0

  function openGradeDetails(item) {
    setSelectedGrade(item)
    setMarks(item.marks === '' ? '' : String(item.marks))
    setFeedback(item.feedback || '')
    setGradeError('')
  }

  // Save grade to backend
  async function saveGrade() {
    const enteredMarks = Number(marks)

    if (marks.trim() === '' || !Number.isFinite(enteredMarks)) {
      setGradeError('Please enter valid marks.')
      return
    }

    if (
      enteredMarks < 0 ||
      enteredMarks > selectedGrade.maxMarks
    ) {
      setGradeError(
        `Marks must be between 0 and ${selectedGrade.maxMarks}.`,
      )
      return
    }

    try {
      setSaving(true)
      setGradeError('')

      const token = localStorage.getItem('nexora_token')

      const response = await fetch(
        `/api/instructor/grades/${selectedGrade.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            marks: enteredMarks,
            feedback: feedback.trim(),
          }),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update grade.')
      }

      setGrades((current) =>
        current.map((item) =>
          item.id === selectedGrade.id ? data.grade : item,
        ),
      )

      setSelectedGrade(null)
    } catch (error) {
      setGradeError(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="instructor-grades-page">
      <div className="instructor-grades-header">
        <div>
          <span className="instructor-header-label">
            ACADEMIC PERFORMANCE
          </span>
          <h1>INSTRUCTOR GRADES TEST</h1>
          <p>
            Evaluate learner performance, manage assessment scores and
            provide meaningful academic feedback.
          </p>
        </div>

        <div className="instructor-grades-header-count">
          <span>Courses Covered</span>
          <strong>{String(courses.length).padStart(2, '0')}</strong>
        </div>
      </div>

      <div className="instructor-grades-stats">
        <div className="instructor-grades-stat">
          <span>Total Grade Records</span>
          <strong>{String(grades.length).padStart(2, '0')}</strong>
          <small>Across all courses</small>
        </div>

        <div className="instructor-grades-stat">
          <span>Graded</span>
          <strong>{String(gradedRecords.length).padStart(2, '0')}</strong>
          <small>Evaluation completed</small>
        </div>

        <div className="instructor-grades-stat">
          <span>Pending Grades</span>
          <strong>{String(pendingCount).padStart(2, '0')}</strong>
          <small>Awaiting evaluation</small>
        </div>

        <div className="instructor-grades-stat">
          <span>Average Score</span>
          <strong>{averageScore}%</strong>
          <small>Of graded records</small>
        </div>
      </div>

      {loading && (
        <p className="instructor-grades-message">
          Loading grades...
        </p>
      )}

      {apiError && (
        <p className="instructor-grade-error">
          {apiError}
        </p>
      )}

      {!loading && !apiError && (
        <div className="instructor-grades-content">
          <div className="instructor-grades-section-heading">
            <div>
              <h2>Learner Grades</h2>
              <p>
                View assessment results and manage learner grades.
              </p>
            </div>

            <span>{filteredGrades.length} records found</span>
          </div>

          <div className="instructor-grades-filters">
            <div className="instructor-grades-search">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search learner, assessment or course..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Graded">Graded</option>
              <option value="Pending">Pending</option>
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

          <div className="instructor-grades-table-wrapper">
            <table className="instructor-grades-table">
              <thead>
                <tr>
                  <th>Learner</th>
                  <th>Assessment</th>
                  <th>Score</th>
                  <th>Percentage</th>
                  <th>Grade</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredGrades.map((item) => {
                  const percentage = getPercentage(
                    item.marks,
                    item.maxMarks,
                  )

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="instructor-grade-learner">
                          <div className="instructor-grade-avatar">
                            {item.initials}
                          </div>
                          <div>
                            <strong>{item.learner}</strong>
                            <span>{item.email}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="instructor-grade-assessment">
                          <strong>{item.assessment}</strong>
                          <span>{item.course}</span>
                        </div>
                      </td>

                      <td>
                        <span className="instructor-grade-score">
                          {item.marks === ''
                            ? `-- / ${item.maxMarks}`
                            : `${item.marks} / ${item.maxMarks}`}
                        </span>
                      </td>

                      <td>
                        <div className="instructor-grade-progress">
                          <strong>
                            {item.status === 'Graded'
                              ? `${percentage}%`
                              : '--'}
                          </strong>
                          <div className="instructor-grade-progress-track">
                            <div
                              className="instructor-grade-progress-fill"
                              style={{
                                width:
                                  item.status === 'Graded'
                                    ? `${percentage}%`
                                    : '0%',
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="instructor-grade-letter">
                          {item.status === 'Graded'
                            ? getGradeLetter(percentage)
                            : '--'}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`instructor-grade-status ${
                            item.status.toLowerCase()
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="instructor-grade-action-btn"
                          onClick={() => openGradeDetails(item)}
                        >
                          {item.status === 'Graded'
                            ? 'View / Edit'
                            : 'Add Grade'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {filteredGrades.length === 0 && (
              <div className="instructor-grades-empty">
                <h3>No grade records found</h3>
                <p>
                  Try changing your search or filter selection.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedGrade && (
        <div
          className="instructor-grade-modal-backdrop"
          onClick={() => {
            if (!saving) setSelectedGrade(null)
          }}
        >
          <div
            className="instructor-grade-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="instructor-grade-modal-header">
              <div>
                <span className="instructor-header-label">
                  GRADE EVALUATION
                </span>
                <h2>Grade Details</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedGrade(null)}
                aria-label="Close grade details"
                disabled={saving}
              >
                ×
              </button>
            </div>

            <div className="instructor-grade-modal-summary">
              <div>
                <span>Learner</span>
                <strong>{selectedGrade.learner}</strong>
              </div>

              <div>
                <span>Assessment</span>
                <strong>{selectedGrade.assessment}</strong>
              </div>

              <div>
                <span>Course</span>
                <strong>{selectedGrade.course}</strong>
              </div>

              <div>
                <span>Assessment Date</span>
                <strong>{formatGradeDate(selectedGrade.date)}</strong>
              </div>
            </div>

            <div className="instructor-grade-review-form">
              <label htmlFor="grade-marks">
                Marks (Maximum: {selectedGrade.maxMarks})
              </label>

              <input
                id="grade-marks"
                type="number"
                min="0"
                max={selectedGrade.maxMarks}
                value={marks}
                onChange={(event) => {
                  setMarks(event.target.value)
                  setGradeError('')
                }}
                placeholder="Enter learner marks"
              />

              <label htmlFor="grade-feedback">
                Instructor Feedback
              </label>

              <textarea
                id="grade-feedback"
                rows="4"
                value={feedback}
                onChange={(event) => setFeedback(event.target.value)}
                placeholder="Write feedback for the learner..."
              />

              {gradeError && (
                <p className="instructor-grade-error">
                  {gradeError}
                </p>
              )}
            </div>

            <div className="instructor-grade-modal-actions">
              <button
                type="button"
                className="instructor-grade-cancel-btn"
                onClick={() => setSelectedGrade(null)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="button"
                className="instructor-grade-save-btn"
                onClick={saveGrade}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Grade'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default InstructorGrades
