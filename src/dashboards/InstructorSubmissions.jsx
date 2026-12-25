
import { useEffect, useMemo, useState } from 'react'

function formatSubmissionDate(dateString) {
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

function InstructorSubmissions() {
  const [submissions, setSubmissions] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [courseFilter, setCourseFilter] = useState('All')
  const [selectedSubmission, setSelectedSubmission] = useState(null)
  const [marks, setMarks] = useState('')
  const [feedback, setFeedback] = useState('')
  const [reviewError, setReviewError] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Fetch submissions from backend
  useEffect(() => {
    const fetchSubmissions = async () => {
      try {
        setLoading(true)
        setError('')

        const token = localStorage.getItem('nexora_token')

        if (!token) {
          throw new Error('Please log in again to continue.')
        }

        const response = await fetch('/api/instructor/submissions', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(
            data.message || 'Unable to fetch submissions.',
          )
        }

        setSubmissions(data.submissions || [])
      } catch (err) {
        setError(err.message || 'Something went wrong.')
      } finally {
        setLoading(false)
      }
    }

    fetchSubmissions()
  }, [])

  const courses = useMemo(
    () => [...new Set(submissions.map((item) => item.course))],
    [submissions],
  )

  const filteredSubmissions = submissions.filter((item) => {
    const search = searchTerm.toLowerCase()

    const matchesSearch =
      item.learner.toLowerCase().includes(search) ||
      item.assignment.toLowerCase().includes(search) ||
      item.course.toLowerCase().includes(search)

    const matchesStatus =
      statusFilter === 'All' || item.status === statusFilter

    const matchesCourse =
      courseFilter === 'All' || item.course === courseFilter

    return matchesSearch && matchesStatus && matchesCourse
  })

  const pendingCount = submissions.filter(
    (item) =>
      item.status === 'Pending Review' || item.status === 'Late',
  ).length

  const reviewedSubmissions = submissions.filter(
    (item) => item.status === 'Reviewed',
  )

  const averageScore = reviewedSubmissions.length
    ? Math.round(
        reviewedSubmissions.reduce(
          (total, item) =>
            total +
            (Number(item.marks) / item.maxMarks) * 100,
          0,
        ) / reviewedSubmissions.length,
      )
    : 0

  const courseLessonCounts = {
    'Full Stack Web Development': 20,
    'JavaScript Masterclass': 25,
    'Database Management': 20,
    'Frontend Development': 15,
  }

  const totalLessons = courses.reduce(
    (total, course) =>
      total + (courseLessonCounts[course] || 0),
    0,
  )

  function openReview(submission) {
    setSelectedSubmission(submission)
    setMarks(
      submission.marks === '' ? '' : String(submission.marks),
    )
    setFeedback(submission.feedback || '')
    setReviewError('')
  }

  // Save review to backend
  async function saveReview() {
    if (!selectedSubmission || saving) return

    const enteredMarks = Number(marks)

    if (marks.trim() === '' || !Number.isFinite(enteredMarks)) {
      setReviewError('Please enter valid marks.')
      return
    }

    if (
      enteredMarks < 0 ||
      enteredMarks > selectedSubmission.maxMarks
    ) {
      setReviewError(
        `Marks must be between 0 and ${selectedSubmission.maxMarks}.`,
      )
      return
    }

    try {
      setSaving(true)
      setReviewError('')

      const token = localStorage.getItem('nexora_token')

      if (!token) {
        throw new Error('Please log in again to continue.')
      }

      const response = await fetch(
        `/api/instructor/submissions/${selectedSubmission.id}/review`,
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
        throw new Error(
          data.message || 'Unable to save review.',
        )
      }

      const updatedSubmission = data.submission

      setSubmissions((current) =>
        current.map((item) =>
          item.id === updatedSubmission.id
            ? updatedSubmission
            : item,
        ),
      )

      setSelectedSubmission(null)
      setMarks('')
      setFeedback('')
      setReviewError('')
    } catch (err) {
      setReviewError(
        err.message || 'Unable to save review.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="instructor-submissions-page">
      <div className="instructor-submissions-header">
        <div>
          <span className="instructor-header-label">
            LEARNER WORK MANAGEMENT
          </span>
          <h1>Submissions</h1>
          <p>
            Review learner assignments, evaluate submitted work and provide
            constructive feedback.
          </p>
        </div>

        <div className="instructor-submissions-header-count">
          <span>Total Lessons</span>
          <strong>{String(totalLessons).padStart(2, '0')}</strong>
        </div>
      </div>

      <div className="instructor-submissions-stats">
        <div className="instructor-submissions-stat">
          <span>Total Submissions</span>
          <strong>
            {String(submissions.length).padStart(2, '0')}
          </strong>
          <small>Received from learners</small>
        </div>

        <div className="instructor-submissions-stat">
          <span>Pending Review</span>
          <strong>
            {String(pendingCount).padStart(2, '0')}
          </strong>
          <small>Awaiting evaluation</small>
        </div>

        <div className="instructor-submissions-stat">
          <span>Reviewed</span>
          <strong>
            {String(reviewedSubmissions.length).padStart(2, '0')}
          </strong>
          <small>Evaluation completed</small>
        </div>

        <div className="instructor-submissions-stat">
          <span>Average Score</span>
          <strong>{averageScore}%</strong>
          <small>Of reviewed submissions</small>
        </div>
      </div>

      <div className="instructor-submissions-content">
        <div className="instructor-submissions-section-heading">
          <div>
            <h2>Assignment Submissions</h2>
            <p>
              Review and manage the work submitted by your learners.
            </p>
          </div>

          <span>{filteredSubmissions.length} results found</span>
        </div>

        <div className="instructor-submissions-filters">
          <div className="instructor-submissions-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search learner, assignment or course..."
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
          >
            <option value="All">All Status</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Reviewed">Reviewed</option>
            <option value="Late">Late</option>
          </select>

          <select
            value={courseFilter}
            onChange={(event) =>
              setCourseFilter(event.target.value)
            }
          >
            <option value="All">All Courses</option>
            {courses.map((course) => (
              <option key={course} value={course}>
                {course}
              </option>
            ))}
          </select>
        </div>

        <div className="instructor-submissions-table-wrapper">
          {loading ? (
            <div className="instructor-submissions-empty">
              <h3>Loading submissions...</h3>
              <p>Please wait while we fetch your submissions.</p>
            </div>
          ) : error ? (
            <div className="instructor-submissions-empty">
              <h3>Unable to load submissions</h3>
              <p>{error}</p>
            </div>
          ) : (
            <>
              <table className="instructor-submissions-table">
                <thead>
                  <tr>
                    <th>Learner</th>
                    <th>Assignment</th>
                    <th>Submitted On</th>
                    <th>Marks</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredSubmissions.map((submission) => (
                    <tr key={submission.id}>
                      <td>
                        <div className="instructor-submission-learner">
                          <div className="instructor-submission-avatar">
                            {submission.initials}
                          </div>
                          <div>
                            <strong>{submission.learner}</strong>
                            <span>{submission.email}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="instructor-submission-assignment">
                          <strong>{submission.assignment}</strong>
                          <span>{submission.course}</span>
                        </div>
                      </td>

                      <td>
                        <span className="instructor-submission-date">
                          {formatSubmissionDate(
                            submission.submittedAt,
                          )}
                        </span>
                      </td>

                      <td>
                        <span className="instructor-submission-marks">
                          {submission.marks === ''
                            ? 'Not graded'
                            : `${submission.marks}/${submission.maxMarks}`}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`instructor-submission-status ${submission.status
                            .toLowerCase()
                            .replaceAll(' ', '-')}`}
                        >
                          {submission.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="instructor-submission-review-btn"
                          onClick={() => openReview(submission)}
                        >
                          {submission.status === 'Reviewed'
                            ? 'View Review'
                            : 'Review'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredSubmissions.length === 0 && (
                <div className="instructor-submissions-empty">
                  <h3>No submissions found</h3>
                  <p>
                    Try changing your search or filter selection.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {selectedSubmission && (
        <div
          className="instructor-submission-modal-backdrop"
          onClick={() => {
            if (!saving) setSelectedSubmission(null)
          }}
        >
          <div
            className="instructor-submission-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="instructor-submission-modal-header">
              <div>
                <span className="instructor-header-label">
                  SUBMISSION EVALUATION
                </span>
                <h2>Review Submission</h2>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setSelectedSubmission(null)}
                aria-label="Close review"
              >
                ×
              </button>
            </div>

            <div className="instructor-submission-modal-summary">
              <div>
                <span>Learner</span>
                <strong>{selectedSubmission.learner}</strong>
              </div>

              <div>
                <span>Assignment</span>
                <strong>{selectedSubmission.assignment}</strong>
              </div>

              <div>
                <span>Submitted On</span>
                <strong>
                  {formatSubmissionDate(
                    selectedSubmission.submittedAt,
                  )}
                </strong>
              </div>

              <div>
                <span>Submitted File</span>
                <strong>{selectedSubmission.fileName}</strong>
              </div>
            </div>

            <div className="instructor-submission-answer">
              <h3>Submission Overview</h3>
              <p>{selectedSubmission.answer}</p>
            </div>

            <div className="instructor-submission-review-form">
              <label htmlFor="submission-marks">
                Marks (Maximum: {selectedSubmission.maxMarks})
              </label>

              <input
                id="submission-marks"
                type="number"
                min="0"
                max={selectedSubmission.maxMarks}
                value={marks}
                disabled={saving}
                onChange={(event) => {
                  setMarks(event.target.value)
                  setReviewError('')
                }}
                placeholder="Enter marks"
              />

              <label htmlFor="submission-feedback">
                Feedback
              </label>

              <textarea
                id="submission-feedback"
                rows="4"
                value={feedback}
                disabled={saving}
                onChange={(event) =>
                  setFeedback(event.target.value)
                }
                placeholder="Write feedback for the learner..."
              />

              {reviewError && (
                <p className="instructor-submission-error">
                  {reviewError}
                </p>
              )}
            </div>

            <div className="instructor-submission-modal-actions">
              <button
                type="button"
                className="instructor-submission-cancel-btn"
                disabled={saving}
                onClick={() => setSelectedSubmission(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="instructor-submission-save-btn"
                disabled={saving}
                onClick={saveReview}
              >
                {saving ? 'Saving...' : 'Save Review'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default InstructorSubmissions
