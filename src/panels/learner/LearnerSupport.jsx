
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerSupport.css'

function LearnerSupport() {
  const [tickets, setTickets] = useState([])
  const [category, setCategory] = useState('TECHNICAL')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const fetchTickets = async () => {
    try {
      setLoading(true)
      const response = await api.get('/learner-support')
      setTickets(response.data)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load support tickets.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTickets()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!subject.trim() || !description.trim()) {
      setError('Please fill in all required fields.')
      return
    }

    try {
      setSubmitting(true)

      await api.post('/learner-support', {
        category,
        subject: subject.trim(),
        description: description.trim()
      })

      setSuccess('Your support ticket has been submitted successfully!')
      setSubject('')
      setDescription('')
      setCategory('TECHNICAL')

      await fetchTickets()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit support ticket.')
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusClass = (status) => {
    switch (status) {
      case 'OPEN':
        return 'open'
      case 'IN_PROGRESS':
        return 'in-progress'
      case 'RESOLVED':
        return 'resolved'
      default:
        return ''
    }
  }

  const formatStatus = (status) => {
    return status?.replaceAll('_', ' ')
  }

  return (
    <div className="learner-support">

      <div className="support-header">
        <div>
          <h1>Help & Support</h1>
          <p>Need assistance? Submit a ticket and track your requests.</p>
        </div>
      </div>

      <div className="support-form-card">
        <h2>Submit a Support Request</h2>
        <p className="support-subtitle">
          Tell us what you need help with. Our support team will review your request.
        </p>

        {error && <div className="support-error">{error}</div>}
        {success && <div className="support-success">{success}</div>}

        <form onSubmit={handleSubmit}>

          <div className="support-form-group">
            <label>Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              <option value="TECHNICAL">Technical Issue</option>
              <option value="COURSE">Course Related</option>
              <option value="PAYMENT">Payment Issue</option>
              <option value="ACCOUNT">Account Related</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div className="support-form-group">
            <label>Subject *</label>
            <input
              type="text"
              placeholder="Enter your issue subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={150}
              required
            />
          </div>

          <div className="support-form-group">
            <label>Description *</label>
            <textarea
              placeholder="Explain your issue in detail..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              required
            />
          </div>

          <button
            type="submit"
            className="support-submit-btn"
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </button>

        </form>
      </div>

      <div className="support-tickets-section">
        <div className="support-section-heading">
          <div>
            <h2>My Support Tickets</h2>
            <p>Track the status of your submitted requests.</p>
          </div>

          <button
            className="support-refresh-btn"
            onClick={fetchTickets}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="support-empty">Loading tickets...</p>
        ) : tickets.length === 0 ? (
          <div className="support-empty-card">
            <h3>No Support Tickets Yet</h3>
            <p>Your submitted support requests will appear here.</p>
          </div>
        ) : (
          <div className="support-ticket-list">
            {tickets.map((ticket) => (
              <div className="support-ticket-card" key={ticket.id}>

                <div className="ticket-top">
                  <div>
                    <span className="ticket-category">
                      {ticket.category}
                    </span>
                    <h3>{ticket.subject}</h3>
                  </div>

                  <span className={`ticket-status ${getStatusClass(ticket.status)}`}>
                    {formatStatus(ticket.status)}
                  </span>
                </div>

                <p className="ticket-description">
                  {ticket.description}
                </p>

                <div className="ticket-date">
                  Submitted: {new Date(ticket.createdAt).toLocaleString()}
                </div>

                <div className="ticket-reply">
                  <strong>Admin Response</strong>
                  <p>
                    {ticket.adminReply || 'No response yet. Please check again later.'}
                  </p>
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  )
}

export default LearnerSupport
