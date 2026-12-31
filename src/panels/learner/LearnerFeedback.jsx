
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerFeedback.css'

function LearnerFeedback() {
  const [feedbacks, setFeedbacks] = useState([])
  const [category, setCategory] = useState('GENERAL')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const token = localStorage.getItem('nexoraToken')

  const config = {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }

  const fetchFeedbacks = async () => {
    try {
      setLoading(true)
      const response = await api.get('/learner-feedback', config)
      setFeedbacks(response.data)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load feedback.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFeedbacks()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!subject.trim() || !message.trim()) {
      setError('Please fill in all required fields.')
      return
    }

    try {
      setSubmitting(true)
      setError('')
      setSuccess('')

      await api.post(
        '/learner-feedback',
        {
          category,
          subject: subject.trim(),
          message: message.trim()
        },
        config
      )

      setSubject('')
      setMessage('')
      setCategory('GENERAL')
      setSuccess('Your feedback has been submitted successfully.')

      await fetchFeedbacks()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit feedback.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="learner-feedback-page">
      <div className="feedback-header">
        <h1>Feedback & Suggestions</h1>
        <p>Share your experience and help us improve NEXORA.</p>
      </div>

      <div className="feedback-form-card">
        <h2>Submit Your Feedback</h2>

        <form onSubmit={handleSubmit}>
          <label>Feedback Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="GENERAL">General Feedback</option>
            <option value="TECHNICAL">Technical Issue</option>
            <option value="SUGGESTION">Feature Suggestion</option>
            <option value="COMPLAINT">Complaint</option>
          </select>

          <label>Subject</label>
          <input
            type="text"
            placeholder="Enter feedback subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />

          <label>Message</label>
          <textarea
            rows="5"
            placeholder="Describe your feedback..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
          />

          <button type="submit" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </form>
      </div>

      {error && <p className="feedback-error">{error}</p>}
      {success && <p className="feedback-success">{success}</p>}

      <div className="feedback-history">
        <h2>My Submitted Feedback</h2>

        {loading ? (
          <p>Loading feedback...</p>
        ) : feedbacks.length === 0 ? (
          <div className="feedback-empty">
            <h3>No feedback submitted yet</h3>
            <p>Your submitted feedback will appear here.</p>
          </div>
        ) : (
          feedbacks.map((item) => (
            <div className="feedback-item" key={item.id}>
              <div className="feedback-item-top">
                <h3>{item.subject}</h3>
                <span className={`feedback-status ${item.status.toLowerCase()}`}>
                  {item.status.replace('_', ' ')}
                </span>
              </div>

              <p className="feedback-category">
                {item.category.replace('_', ' ')}
              </p>

              <p>{item.message}</p>

              <small>
                Submitted: {new Date(item.createdAt).toLocaleDateString()}
              </small>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default LearnerFeedback
