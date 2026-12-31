import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api.js'

const STATUS_LABELS = {
  IN_PROGRESS: 'In Progress',
  SUBMITTED: 'Awaiting Review',
  GRADED: 'Graded',
}

const statusOrder = { SUBMITTED: 0, GRADED: 1, IN_PROGRESS: 2 }

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
      })
    : '—'

const initials = (name) =>
  (name || '?')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

function renderAnswers(answers) {
  if (!answers || typeof answers !== 'object') return null
  const entries = Object.entries(answers)
  if (entries.length === 0) return <p>No recorded answers.</p>
  return entries.map(([key, value]) => (
    <div key={key} style={{ marginBottom: '8px' }}>
      <strong>{key}</strong>
      <p style={{ margin: '2px 0 0', whiteSpace: 'pre-wrap' }}>
        {typeof value === 'object' ? JSON.stringify(value) : String(value)}
      </p>
    </div>
  ))
}

function InstructorSubmissions() {
  const [attempts, setAttempts] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [courseFilter, setCourseFilter] = useState('All')
  const [selectedAttempt, setSelectedAttempt] = useState(null)
  const [score, setScore] = useState('')
  const [reviewError, setReviewError] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const loadAttempts = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await apiRequest('/instructor/submissions')
      const sorted = (data.attempts || []).slice().sort(
        (a, b) => (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9),
      )
      setAttempts(sorted)
    } catch (err) {
      setError(err.message || 'Unable to load submissions.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAttempts()
  }, [])

  const courses = useMemo(() => {
    const map = new Map()
    attempts.forEach((a) => {
      if (a.assessment?.course) map.set(a.assessment.course.id, a.assessment.course.title)
    })
    return [...map.entries()].map(([id, title]) => ({ id, title }))
  }, [attempts])

  const filteredAttempts = attempts.filter((item) => {
    const search = searchTerm.toLowerCase()
    const matchesSearch =
      (item.user?.name || '').toLowerCase().includes(search) ||
      (item.user?.email || '').toLowerCase().includes(search) ||
      (item.assessment?.title || '').toLowerCase().includes(search) ||
      (item.assessment?.course?.title || '').toLowerCase().includes(search)
    const matchesStatus = statusFilter === 'All' || item.status === statusFilter
    const matchesCourse =
      courseFilter === 'All' || item.assessment?.course?.id === courseFilter
    return matchesSearch && matchesStatus && matchesCourse
  })

  const awaitingReview = attempts.filter((a) => a.status === 'SUBMITTED').length
  const gradedCount = attempts.filter((a) => a.status === 'GRADED').length
  const inProgressCount = attempts.filter((a) => a.status === 'IN_PROGRESS').length
  const avgScore = gradedCount
    ? (attempts.filter((a) => a.status === 'GRADED' && a.score != null)
        .reduce((sum, a) => sum + Number(a.score), 0) /
        Math.max(attempts.filter((a) => a.status === 'GRADED' && a.score != null).length, 1)
      ).toFixed(1)
    : '—'

  function openReview(attempt) {
    setSelectedAttempt(attempt)
    setScore(attempt.score != null ? String(attempt.score) : '')
    setReviewError('')
  }

  async function saveGrade() {
    if (!selectedAttempt || saving) return

    const enteredScore = Number(score)
    if (score.trim() === '' || !Number.isFinite(enteredScore) || enteredScore < 0) {
      setReviewError('Please enter a valid non-negative score.')
      return
    }

    try {
      setSaving(true)
      setReviewError('')
      const data = await apiRequest(
        `/instructor/assessments/attempts/${selectedAttempt.id}/grade`,
        { method: 'POST', body: JSON.stringify({ score: enteredScore }) },
      )
      setAttempts((current) =>
        current
          .map((item) =>
            item.id === selectedAttempt.id ? { ...item, ...data.attempt } : item,
          )
          .sort((a, b) => (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9)),
      )
      setSelectedAttempt(null)
      setScore('')
    } catch (err) {
      setReviewError(err.message || 'Unable to save grade.')
    } finally {
      setSaving(false)
    }
  }

  // Initial grading only — re-grading of GRADED attempts lives in Grade Management.
  const canGrade = selectedAttempt && selectedAttempt.status === 'SUBMITTED'

  return (
    <div className="instructor-submissions-page">
      <div className="instructor-submissions-header">
        <div>
          <span className="instructor-eyebrow">INSTRUCTOR WORKSPACE</span>
          <h1>Submissions</h1>
          <p>
            Review learner assessment attempts, evaluate submitted work and
            assign scores.
          </p>
        </div>

        <div className="instructor-submissions-header-count">
          <span>Awaiting Review</span>
          <strong>{String(awaitingReview).padStart(2, '0')}</strong>
        </div>
      </div>

      <div className="instructor-submissions-stats">
        <div className="instructor-submissions-stat">
          <span>Total Attempts</span>
          <strong>{String(attempts.length).padStart(2, '0')}</strong>
          <small>Across your assessments</small>
        </div>

        <div className="instructor-submissions-stat">
          <span>Awaiting Review</span>
          <strong>{String(awaitingReview).padStart(2, '0')}</strong>
          <small>Submitted, not yet graded</small>
        </div>

        <div className="instructor-submissions-stat">
          <span>Graded</span>
          <strong>{String(gradedCount).padStart(2, '0')}</strong>
          <small>Evaluation completed</small>
        </div>

        <div className="instructor-submissions-stat">
          <span>Avg Score</span>
          <strong>{avgScore}</strong>
          <small>Of graded attempts</small>
        </div>
      </div>

      <div className="instructor-submissions-content">
        <div className="instructor-submissions-section-heading">
          <div>
            <h2>Assessment Submissions</h2>
            <p>Review and manage attempts submitted for your assessments.</p>
          </div>

          <span>{filteredAttempts.length} results found</span>
        </div>

        <div className="instructor-submissions-filters">
          <div className="instructor-submissions-search">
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
            <option value="SUBMITTED">Awaiting Review</option>
            <option value="GRADED">Graded</option>
            <option value="IN_PROGRESS">In Progress</option>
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
                    <th>Assessment</th>
                    <th>Submitted On</th>
                    <th>Score</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAttempts.map((attempt) => (
                    <tr key={attempt.id}>
                      <td>
                        <div className="instructor-submission-learner">
                          <div className="instructor-submission-avatar">
                            {initials(attempt.user?.name)}
                          </div>
                          <div>
                            <strong>{attempt.user?.name || 'Unknown learner'}</strong>
                            <span>{attempt.user?.email}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="instructor-submission-assignment">
                          <strong>{attempt.assessment?.title || '—'}</strong>
                          <span>{attempt.assessment?.course?.title || '—'}</span>
                        </div>
                      </td>

                      <td>
                        <span className="instructor-submission-date">
                          {attempt.submittedAt
                            ? formatDate(attempt.submittedAt)
                            : attempt.status === 'IN_PROGRESS'
                              ? 'Not submitted'
                              : '—'}
                        </span>
                      </td>

                      <td>
                        <span className="instructor-submission-marks">
                          {attempt.score != null ? attempt.score : 'Not graded'}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`instructor-submission-status ${attempt.status.toLowerCase().replaceAll('_', '-')}`}
                        >
                          {STATUS_LABELS[attempt.status] || attempt.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="instructor-submission-review-btn"
                          onClick={() => openReview(attempt)}
                        >
                          {attempt.status === 'GRADED' ? 'View' : 'Review'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredAttempts.length === 0 && (
                <div className="instructor-submissions-empty">
                  <h3>No submissions found</h3>
                  <p>
                    {attempts.length === 0
                      ? 'No assessment attempts yet — submissions appear here once learners start your assessments.'
                      : 'Try changing your search or filter selection.'}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {selectedAttempt && (
        <div
          className="instructor-submission-modal-backdrop"
          onClick={() => {
            if (!saving) setSelectedAttempt(null)
          }}
        >
          <div
            className="instructor-submission-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="instructor-submission-modal-header">
              <div>
                <span className="instructor-header-label">ATTEMPT REVIEW</span>
                <h2>{selectedAttempt.assessment?.title || 'Assessment Attempt'}</h2>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setSelectedAttempt(null)}
                aria-label="Close review"
              >
                ×
              </button>
            </div>

            <div className="instructor-submission-modal-summary">
              <div>
                <span>Learner</span>
                <strong>{selectedAttempt.user?.name || 'Unknown'}</strong>
              </div>

              <div>
                <span>Course</span>
                <strong>{selectedAttempt.assessment?.course?.title || '—'}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{STATUS_LABELS[selectedAttempt.status] || selectedAttempt.status}</strong>
              </div>

              <div>
                <span>Submitted</span>
                <strong>{formatDate(selectedAttempt.submittedAt)}</strong>
              </div>
            </div>

            <div className="instructor-submission-answer">
              <h3>Submitted Answers</h3>
              {selectedAttempt.status === 'IN_PROGRESS' ? (
                <p>This attempt is still in progress — answers are not final.</p>
              ) : (
                renderAnswers(selectedAttempt.answers)
              )}
            </div>

            {canGrade ? (
              <div className="instructor-submission-review-form">
                <label htmlFor="submission-score">
                  Score
                  {selectedAttempt.assessment?.passingScore != null &&
                    ` (passing mark: ${selectedAttempt.assessment.passingScore})`}
                </label>

                <input
                  id="submission-score"
                  type="number"
                  min="0"
                  step="0.01"
                  value={score}
                  disabled={saving}
                  onChange={(event) => {
                    setScore(event.target.value)
                    setReviewError('')
                  }}
                  placeholder="Enter score"
                />

                {reviewError && (
                  <p className="instructor-submission-error">{reviewError}</p>
                )}
              </div>
            ) : selectedAttempt.status === 'GRADED' ? (
              <p>
                Graded — score: <strong>{selectedAttempt.score ?? '—'}</strong>
                {selectedAttempt.gradedAt && ` on ${formatDate(selectedAttempt.gradedAt)}`}. Re-grading is
                available in Grade Management.
              </p>
            ) : (
              <p>This attempt cannot be graded until it is submitted.</p>
            )}

            <div className="instructor-submission-modal-actions">
              <button
                type="button"
                className="instructor-submission-cancel-btn"
                disabled={saving}
                onClick={() => setSelectedAttempt(null)}
              >
                Cancel
              </button>

              {canGrade && (
                <button
                  type="button"
                  className="instructor-submission-save-btn"
                  disabled={saving}
                  onClick={saveGrade}
                >
                  {saving ? 'Saving...' : 'Save Grade'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default InstructorSubmissions
