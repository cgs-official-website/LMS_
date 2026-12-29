
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerAssignments.css'

function LearnerAssignments() {
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedAssignment, setSelectedAssignment] = useState(null)
  const [content, setContent] = useState('')
  const [fileUrl, setFileUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')

  const token = localStorage.getItem('token')

  const fetchAssignments = async () => {
    try {
      setLoading(true)
      const response = await api.get('/learner-assignments', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      setAssignments(response.data.assignments || [])
      setError('')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load assignments.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAssignments()
  }, [])

  const openAssignment = (assignment) => {
    setSelectedAssignment(assignment)

    const submission = assignment.submissions?.[0]

    setContent(submission?.content || '')
    setFileUrl(submission?.fileUrl || '')
    setMessage('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!content.trim() && !fileUrl.trim()) {
      setMessage('Please enter an answer or file URL.')
      return
    }

    try {
      setSubmitting(true)
      setMessage('')

      const response = await api.post(
        `/learner-assignments/${selectedAssignment.id}/submit`,
        {
          content,
          fileUrl
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      setMessage(response.data.message)

      await fetchAssignments()

      setSelectedAssignment(null)
      setContent('')
      setFileUrl('')
    } catch (err) {
      setMessage(
        err.response?.data?.message || 'Submission failed.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="assignments-loading">Loading assignments...</div>
  }

  return (
    <div className="learner-assignments">

      <div className="assignments-header">
        <div>
          <h2>My Assignments</h2>
          <p>View and submit your course assignments.</p>
        </div>

        <div className="assignment-count">
          {assignments.length} Assignments
        </div>
      </div>

      {error && <div className="assignment-error">{error}</div>}

      {assignments.length === 0 ? (
        <div className="assignments-empty">
          <h3>No Assignments Available</h3>
          <p>Assignments from your enrolled courses will appear here.</p>
        </div>
      ) : (
        <div className="assignment-list">
          {assignments.map(assignment => {
            const submission = assignment.submissions?.[0]

            return (
              <div className="assignment-card" key={assignment.id}>
                <div className="assignment-card-top">
                  <span className="assignment-course">
                    {assignment.course?.title || 'Course'}
                  </span>

                  <span className={`assignment-status ${
                    submission ? 'submitted' : 'pending'
                  }`}>
                    {submission ? 'Submitted' : 'Not Submitted'}
                  </span>
                </div>

                <h3>{assignment.title}</h3>

                <p>{assignment.description || 'No description provided.'}</p>

                <div className="assignment-meta">
                  <span>
                    Due: {assignment.dueDate
                      ? new Date(assignment.dueDate).toLocaleDateString()
                      : 'No due date'}
                  </span>

                  <span>
                    Total Marks: {assignment.totalMarks}
                  </span>
                </div>

                {submission && (
                  <div className="submission-details">
                    <strong>Submission Status: {submission.status}</strong>

                    {submission.marks !== null &&
                      submission.marks !== undefined && (
                        <p>Marks: {submission.marks}</p>
                      )}

                    {submission.feedback && (
                      <p>Feedback: {submission.feedback}</p>
                    )}
                  </div>
                )}

                <button
                  className="assignment-open-btn"
                  onClick={() => openAssignment(assignment)}
                >
                  {submission ? 'View / Resubmit' : 'Open Assignment'}
                </button>
              </div>
            )
          })}
        </div>
      )}

      {selectedAssignment && (
        <div className="assignment-modal-overlay">
          <div className="assignment-modal">
            <button
              className="assignment-close-btn"
              onClick={() => setSelectedAssignment(null)}
            >
              ×
            </button>

            <h2>{selectedAssignment.title}</h2>

            <p>{selectedAssignment.instructions ||
              selectedAssignment.description ||
              'No instructions available.'}</p>

            <div className="assignment-due">
              Due Date: {selectedAssignment.dueDate
                ? new Date(selectedAssignment.dueDate).toLocaleString()
                : 'Not specified'}
            </div>

            <form onSubmit={handleSubmit}>
              <label>Your Answer</label>

              <textarea
                rows="6"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your answer here..."
              />

              <label>File URL (optional)</label>

              <input
                type="url"
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                placeholder="Paste your uploaded file URL"
              />

              {message && (
                <p className="assignment-form-message">{message}</p>
              )}

              <button
                type="submit"
                className="assignment-submit-btn"
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Submit Assignment'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}

export default LearnerAssignments
