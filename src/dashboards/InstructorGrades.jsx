import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api.js'

const STATUS_LABELS = {
  IN_PROGRESS: 'In Progress',
  SUBMITTED: 'Awaiting Review',
  GRADED: 'Graded',
}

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

function InstructorGrades() {
  const [attempts, setAttempts] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [apiError, setApiError] = useState('')
  const [notice, setNotice] = useState('')

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [courseFilter, setCourseFilter] = useState('All')
  const [assessmentFilter, setAssessmentFilter] = useState('All')
  const [selectedAttempt, setSelectedAttempt] = useState(null)
  const [score, setScore] = useState('')
  const [gradeError, setGradeError] = useState('')

  const loadAttempts = async () => {
    try {
      setLoading(true)
      setApiError('')
      const data = await apiRequest('/instructor/grades')
      setAttempts(data.attempts || [])
    } catch (error) {
      setApiError(error.message || 'Unable to fetch grades.')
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

  const assessments = useMemo(() => {
    const map = new Map()
    attempts.forEach((a) => {
      if (a.assessment) map.set(a.assessment.id, a.assessment.title)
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
    const matchesCourse = courseFilter === 'All' || item.assessment?.course?.id === courseFilter
    const matchesAssessment = assessmentFilter === 'All' || item.assessment?.id === assessmentFilter
    return matchesSearch && matchesStatus && matchesCourse && matchesAssessment
  })

  const gradedRecords = attempts.filter((a) => a.status === 'GRADED')
  const awaitingReview = attempts.filter((a) => a.status === 'SUBMITTED').length
  const inProgress = attempts.filter((a) => a.status === 'IN_PROGRESS').length

  const scoredGraded = gradedRecords.filter((a) => a.score != null)
  const averageScore = scoredGraded.length
    ? (scoredGraded.reduce((total, a) => total + Number(a.score), 0) / scoredGraded.length).toFixed(1)
    : '—'

  function openGradeDetails(item) {
    setSelectedAttempt(item)
    setScore(item.score != null ? String(item.score) : '')
    setGradeError('')
  }

  // Re-grade: only GRADED attempts are editable here. Initial grading of
  // SUBMITTED attempts happens in the Submissions module.
  async function saveGrade() {
    if (!selectedAttempt || saving) return

    const enteredScore = Number(score)
    if (score.trim() === '' || !Number.isFinite(enteredScore) || enteredScore < 0) {
      setGradeError('Please enter a valid non-negative score.')
      return
    }

    try {
      setSaving(true)
      setGradeError('')
      setApiError('')
      setNotice('')

      const data = await apiRequest(
        `/instructor/assessments/attempts/${selectedAttempt.id}/grade`,
        { method: 'POST', body: JSON.stringify({ score: enteredScore }) },
      )

      setAttempts((current) =>
        current.map((item) =>
          item.id === selectedAttempt.id ? { ...item, ...data.attempt } : item,
        ),
      )
      setSelectedAttempt(null)
      setScore('')
      setNotice('Grade updated.')
    } catch (error) {
      setGradeError(error.message || 'Unable to update grade.')
    } finally {
      setSaving(false)
    }
  }

  const canRegrade = selectedAttempt && selectedAttempt.status === 'GRADED'

  return (
    <div className="instructor-grades-page">
      <div className="instructor-grades-header">
        <div>
          <span className="instructor-eyebrow">INSTRUCTOR WORKSPACE</span>
          <h1>Grade Management</h1>
          <p>
            View assessment scores across your courses and update grades where
            permitted.
          </p>
        </div>

        <div className="instructor-grades-header-count">
          <span>Assessments Covered</span>
          <strong>{String(assessments.length).padStart(2, '0')}</strong>
        </div>
      </div>

      <div className="instructor-grades-stats">
        <div className="instructor-grades-stat">
          <span>Total Records</span>
          <strong>{String(attempts.length).padStart(2, '0')}</strong>
          <small>Across all your assessments</small>
        </div>

        <div className="instructor-grades-stat">
          <span>Graded</span>
          <strong>{String(gradedRecords.length).padStart(2, '0')}</strong>
          <small>Evaluation completed</small>
        </div>

        <div className="instructor-grades-stat">
          <span>Awaiting Review</span>
          <strong>{String(awaitingReview).padStart(2, '0')}</strong>
          <small>Submitted, not yet graded</small>
        </div>

        <div className="instructor-grades-stat">
          <span>Avg Score</span>
          <strong>{averageScore}</strong>
          <small>Of graded records</small>
        </div>
      </div>

      {loading && <p className="instructor-grades-message">Loading grades...</p>}

      {apiError && <p className="instructor-grade-error" role="alert">{apiError}</p>}
      {notice && <p className="instructor-grades-message" role="status">{notice}</p>}

      {!loading && !apiError && (
        <div className="instructor-grades-content">
          <div className="instructor-grades-section-heading">
            <div>
              <h2>Assessment Scorebook</h2>
              <p>View scores and grading status for every attempt.</p>
            </div>

            <span>{filteredAttempts.length} records found</span>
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
              <option value="GRADED">Graded</option>
              <option value="SUBMITTED">Awaiting Review</option>
              <option value="IN_PROGRESS">In Progress</option>
            </select>

            <select
              value={courseFilter}
              onChange={(event) => setCourseFilter(event.target.value)}
            >
              <option value="All">All Courses</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>{course.title}</option>
              ))}
            </select>

            <select
              value={assessmentFilter}
              onChange={(event) => setAssessmentFilter(event.target.value)}
            >
              <option value="All">All Assessments</option>
              {assessments.map((assessment) => (
                <option key={assessment.id} value={assessment.id}>{assessment.title}</option>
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
                  <th>Passing Mark</th>
                  <th>Status</th>
                  <th>Graded On</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredAttempts.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="instructor-grade-learner">
                        <div className="instructor-grade-avatar">
                          {initials(item.user?.name)}
                        </div>
                        <div>
                          <strong>{item.user?.name || 'Unknown learner'}</strong>
                          <span>{item.user?.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="instructor-grade-assessment">
                        <strong>{item.assessment?.title || '—'}</strong>
                        <span>{item.assessment?.course?.title || '—'}</span>
                      </div>
                    </td>

                    <td>
                      <span className="instructor-grade-score">
                        {item.score != null ? item.score : '--'}
                      </span>
                    </td>

                    <td>
                      <span className="instructor-grade-score">
                        {item.assessment?.passingScore != null
                          ? item.assessment.passingScore
                          : '—'}
                      </span>
                    </td>

                    <td>
                      <span className={`instructor-grade-status ${item.status.toLowerCase().replaceAll('_', '-')}`}>
                        {STATUS_LABELS[item.status] || item.status}
                      </span>
                    </td>

                    <td>
                      <span className="instructor-submission-date">
                        {formatDate(item.gradedAt)}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="instructor-grade-action-btn"
                        onClick={() => openGradeDetails(item)}
                      >
                        {item.status === 'GRADED' ? 'View / Edit' : 'View'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredAttempts.length === 0 && (
              <div className="instructor-grades-empty">
                <h3>No grade records found</h3>
                <p>
                  {attempts.length === 0
                    ? 'No assessment attempts yet — grades appear here once learners complete your assessments.'
                    : 'Try changing your search or filter selection.'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedAttempt && (
        <div
          className="instructor-grade-modal-backdrop"
          onClick={() => {
            if (!saving) setSelectedAttempt(null)
          }}
        >
          <div
            className="instructor-grade-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="instructor-grade-modal-header">
              <div>
                <span className="instructor-header-label">GRADE DETAILS</span>
                <h2>{selectedAttempt.assessment?.title || 'Assessment Attempt'}</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAttempt(null)}
                aria-label="Close grade details"
                disabled={saving}
              >
                ×
              </button>
            </div>

            <div className="instructor-grade-modal-summary">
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

            {canRegrade ? (
              <div className="instructor-grade-review-form">
                <label htmlFor="grade-score">
                  Score
                  {selectedAttempt.assessment?.passingScore != null &&
                    ` (passing mark: ${selectedAttempt.assessment.passingScore})`}
                </label>

                <input
                  id="grade-score"
                  type="number"
                  min="0"
                  step="0.01"
                  value={score}
                  onChange={(event) => {
                    setScore(event.target.value)
                    setGradeError('')
                  }}
                  placeholder="Enter score"
                />

                {gradeError && (
                  <p className="instructor-grade-error">{gradeError}</p>
                )}
              </div>
            ) : (
              <p>
                {selectedAttempt.status === 'SUBMITTED'
                  ? 'This attempt is awaiting review — grade it from the Submissions page.'
                  : selectedAttempt.status === 'IN_PROGRESS'
                    ? 'This attempt is still in progress and has no final score.'
                    : `Current score: ${selectedAttempt.score ?? '—'}`}
              </p>
            )}

            <div className="instructor-grade-modal-actions">
              <button
                type="button"
                className="instructor-grade-cancel-btn"
                onClick={() => setSelectedAttempt(null)}
                disabled={saving}
              >
                Cancel
              </button>

              {canRegrade && (
                <button
                  type="button"
                  className="instructor-grade-save-btn"
                  onClick={saveGrade}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Update Grade'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default InstructorGrades
