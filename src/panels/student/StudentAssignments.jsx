
import { useEffect, useMemo, useState } from 'react'
import api from '../../services/api'
import './StudentAssignments.css'

function StudentAssignments() {
  const [assignments, setAssignments] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [answers, setAnswers] = useState({})
  const [submittingId, setSubmittingId] = useState('')
  const [submitMessage, setSubmitMessage] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAssignments()
  }, [])

  const fetchAssignments = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/student/assignments')
      const data = response.data.assignments || []

      setAssignments(data)

      setAnswers((previous) => {
        const updated = { ...previous }

        data.forEach((assignment) => {
          if (updated[assignment.id] === undefined) {
            updated[assignment.id] =
              assignment.submission?.content || ''
          }
        })

        return updated
      })
    } catch (err) {
      console.error('Assignments error:', err)
      setError(
        err.response?.data?.message ||
        'Unable to load assignments.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (assignment) => {
    const content = answers[assignment.id]?.trim()

    if (!content) {
      setSubmitMessage((previous) => ({
        ...previous,
        [assignment.id]: 'Please enter your answer.'
      }))
      return
    }

    try {
      setSubmittingId(assignment.id)
      setSubmitMessage((previous) => ({
        ...previous,
        [assignment.id]: ''
      }))

      await api.post(
        `/student/assignments/${assignment.id}/submit`,
        { content }
      )

      setSubmitMessage((previous) => ({
        ...previous,
        [assignment.id]: 'Assignment submitted successfully!'
      }))

      await fetchAssignments()
    } catch (err) {
      setSubmitMessage((previous) => ({
        ...previous,
        [assignment.id]:
          err.response?.data?.message ||
          'Unable to submit assignment.'
      }))
    } finally {
      setSubmittingId('')
    }
  }

  const filteredAssignments = useMemo(() => {
    return assignments.filter((assignment) => {
      const searchText = search.toLowerCase()

      const matchesSearch =
        assignment.title?.toLowerCase().includes(searchText) ||
        assignment.subject?.name?.toLowerCase().includes(searchText)

      const matchesStatus =
        statusFilter === 'ALL' ||
        assignment.studentStatus === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [assignments, search, statusFilter])

  const formatDate = (date) => {
    if (!date) return 'No due date'

    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const getStatusClass = (status) => {
    return status.toLowerCase().replaceAll('_', '-')
  }

  if (loading) {
    return (
      <div className="student-assignments-loading">
        Loading assignments...
      </div>
    )
  }

  return (
    <div className="student-assignments-page">

      <div className="student-assignments-header">
        <div>
          <h1>Assignments</h1>
          <p>View your academic assignments and submission status.</p>
        </div>

        <button onClick={fetchAssignments} className="assignment-refresh-btn">
          Refresh
        </button>
      </div>

      <div className="assignment-summary">
        <div className="assignment-summary-card">
          <span>Total Assignments</span>
          <h2>{assignments.length}</h2>
        </div>

        <div className="assignment-summary-card">
          <span>Pending</span>
          <h2>
            {assignments.filter(a => a.studentStatus === 'PENDING').length}
          </h2>
        </div>

        <div className="assignment-summary-card">
          <span>Submitted</span>
          <h2>
            {assignments.filter(a =>
              ['SUBMITTED', 'LATE', 'GRADED'].includes(a.studentStatus)
            ).length}
          </h2>
        </div>

        <div className="assignment-summary-card">
          <span>Overdue</span>
          <h2>
            {assignments.filter(a => a.studentStatus === 'OVERDUE').length}
          </h2>
        </div>
      </div>

      <div className="assignment-filters">
        <input
          type="text"
          placeholder="Search by assignment or subject..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="OVERDUE">Overdue</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="LATE">Late</option>
          <option value="GRADED">Graded</option>
          <option value="RESUBMIT_REQUIRED">Resubmission Required</option>
        </select>
      </div>

      {error && (
        <div className="assignment-error">
          {error}
        </div>
      )}

      {!error && filteredAssignments.length === 0 && (
        <div className="assignment-empty">
          <h3>No assignments available</h3>
          <p>
            {assignments.length === 0
              ? 'Your teachers have not published any assignments yet.'
              : 'No assignments match your search or filter.'}
          </p>
        </div>
      )}

      <div className="assignment-list">
        {filteredAssignments.map((assignment) => {
          const canSubmit =
            ['PENDING', 'RESUBMIT_REQUIRED'].includes(
              assignment.studentStatus
            )

          return (
            <div className="assignment-card" key={assignment.id}>

              <div className="assignment-card-top">
                <span className="assignment-subject">
                  {assignment.subject?.name || 'General'}
                </span>

                <span className={`assignment-status ${getStatusClass(assignment.studentStatus)}`}>
                  {assignment.studentStatus.replaceAll('_', ' ')}
                </span>
              </div>

              <h3>{assignment.title}</h3>

              <p className="assignment-description">
                {assignment.description}
              </p>

              {assignment.instructions && (
                <p className="assignment-instructions">
                  <strong>Instructions:</strong> {assignment.instructions}
                </p>
              )}

              <div className="assignment-details">
                <span>
                  <strong>Due:</strong> {formatDate(assignment.dueDate)}
                </span>

                <span>
                  <strong>Marks:</strong> {assignment.totalMarks}
                </span>

                <span>
                  <strong>Teacher:</strong> {assignment.teacherName}
                </span>
              </div>

              {assignment.submission && (
                <div className="assignment-submission-info">
                  <p>
                    Submitted: {formatDate(assignment.submission.submittedAt)}
                  </p>

                  {assignment.submission.marks !== null && (
                    <p>
                      Marks: {assignment.submission.marks} / {assignment.totalMarks}
                    </p>
                  )}

                  {assignment.submission.feedback && (
                    <p>
                      Feedback: {assignment.submission.feedback}
                    </p>
                  )}
                </div>
              )}

              {canSubmit && (
                <div className="assignment-submit-area">
                  <label>
                    Your Answer
                  </label>

                  <textarea
                    rows="5"
                    maxLength={10000}
                    placeholder="Write your assignment answer here..."
                    value={answers[assignment.id] || ''}
                    onChange={(e) =>
                      setAnswers((previous) => ({
                        ...previous,
                        [assignment.id]: e.target.value
                      }))
                    }
                  />

                  <div className="assignment-submit-footer">
                    <span>
                      {(answers[assignment.id] || '').length}/10000
                    </span>

                    <button
                      onClick={() => handleSubmit(assignment)}
                      disabled={submittingId === assignment.id}
                      className="assignment-submit-btn"
                    >
                      {submittingId === assignment.id
                        ? 'Submitting...'
                        : assignment.studentStatus === 'RESUBMIT_REQUIRED'
                          ? 'Resubmit Assignment'
                          : 'Submit Assignment'}
                    </button>
                  </div>

                  {submitMessage[assignment.id] && (
                    <p className="assignment-submit-message">
                      {submitMessage[assignment.id]}
                    </p>
                  )}
                </div>
              )}

              {!canSubmit && assignment.studentStatus === 'GRADED' && (
                <p className="assignment-graded-message">
                  Your assignment has been evaluated.
                </p>
              )}

            </div>
          )
        })}
      </div>

    </div>
  )
}

export default StudentAssignments
