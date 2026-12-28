import { useEffect, useMemo, useState } from 'react'
import { Modal, PageHeader, StatusBadge, Toast } from '../components/UI.jsx'
import { apiRequest } from '../../services/api.js'

const formatDate = (value) => new Date(value).toLocaleString()

export default function SupportPage() {
  const [tickets, setTickets] = useState([])
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [details, setDetails] = useState(null)
  const [response, setResponse] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  async function loadTickets() {
    try {
      setLoading(true)
      setError('')
      const data = await apiRequest('/super-admin/support/tickets')
      setTickets(data.tickets || [])
    } catch (requestError) {
      setError(requestError.message || 'Unable to load support tickets')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadTickets() }, [])

  const visible = useMemo(() => tickets
    .filter((ticket) => filter === 'All' || ticket.status === filter)
    .filter((ticket) => `${ticket.ticketNumber} ${ticket.organisation?.name || ''} ${ticket.requester?.name || ''} ${ticket.subject} ${ticket.category}`.toLowerCase().includes(search.trim().toLowerCase())),
  [tickets, filter, search])

  async function saveResponse(status) {
    if (!details) return
    try {
      setSaving(true)
      setError('')
      await apiRequest(`/super-admin/support/tickets/${details.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          ...(response.trim() ? { reply: response.trim() } : {}),
          ...(status === 'RESOLVED' ? { note: response.trim() } : {}),
        }),
      })
      setResponse('')
      setDetails(null)
      setToast(`Ticket ${details.ticketNumber} ${status.toLowerCase().replaceAll('_', ' ')}`)
      await loadTickets()
    } catch (requestError) {
      setError(requestError.message || 'Unable to update support ticket')
    } finally {
      setSaving(false)
    }
  }

  const count = (status) => tickets.filter((ticket) => ticket.status === status).length

  return (
    <div className="sa-dashboard">
      <PageHeader eyebrow="CUSTOMER OPERATIONS" title="Support Management" description="Review support tickets, reply to requesters and track resolution history." status={loading ? 'Loading' : error ? 'Connection Error' : 'Live Data'} />
      {error && <p className="sa-form-error" role="alert">{error}</p>}
      <section className="sa-support-summary">
        {[['Open', count('OPEN')], ['In Progress', count('IN_PROGRESS')], ['Resolved', count('RESOLVED')]].map(([label, total]) => (
          <article key={label}><span>{label}</span><strong>{total}</strong></article>
        ))}
      </section>
      <section className="sa-dashboard-section sa-data-section">
        <div className="sa-table-toolbar">
          <div><h2>Support tickets</h2><p>{tickets.length} records · replies and status changes are audited</p></div>
          <label className="sa-search-control"><span>Search</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ticket, requester or organisation..." /></label>
        </div>
        <div className="sa-support-filters">
          {['All', 'OPEN', 'IN_PROGRESS', 'RESOLVED'].map((status) => <button type="button" key={status} className={filter === status ? 'sa-tab sa-tab--active' : 'sa-tab'} onClick={() => setFilter(status)}>{status.replaceAll('_', ' ')}</button>)}
        </div>
        {loading ? <p>Loading support tickets...</p> : (
          <div className="sa-table-wrapper">
            <table className="sa-table">
              <thead><tr><th>Ticket</th><th>Requester / Organisation</th><th>Submitted</th><th>Subject</th><th>Priority</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {visible.map((ticket) => (
                  <tr key={ticket.id}>
                    <td><strong>{ticket.ticketNumber}</strong></td>
                    <td>{ticket.requester?.name || ticket.organisation?.name || ticket.visitorName || ticket.visitorEmail || 'Unknown requester'}</td>
                    <td>{formatDate(ticket.createdAt)}</td>
                    <td>{ticket.subject}</td>
                    <td><StatusBadge value={ticket.priority} /></td>
                    <td><StatusBadge value={ticket.status.replaceAll('_', ' ')} /></td>
                    <td><button type="button" className="sa-view-button" onClick={() => { setDetails(ticket); setResponse('') }}>View / Reply</button></td>
                  </tr>
                ))}
                {!visible.length && <tr><td colSpan="7">No support tickets found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <Modal open={Boolean(details)} title={details?.ticketNumber || 'Support ticket'} eyebrow="SUPPORT CONVERSATION" onClose={() => setDetails(null)} size="wide">
        {details && <div className="sa-support-details">
          <div className="sa-support-meta">
            <div><span>Requester</span><strong>{details.requester?.name || details.organisation?.name || details.visitorName || details.visitorEmail || 'Unknown'}</strong></div>
            {details.visitorEmail && <div><span>Visitor email</span><strong>{details.visitorEmail}</strong></div>}
            <div><span>Submitted</span><strong>{formatDate(details.createdAt)}</strong></div>
            <div><span>Priority</span><StatusBadge value={details.priority} /></div>
            <div><span>Status</span><StatusBadge value={details.status.replaceAll('_', ' ')} /></div>
          </div>
          <section className="sa-support-query"><p className="sa-eyebrow">{details.category}</p><h3>{details.subject}</h3><p>{details.description}</p></section>
          {details.replies?.map((reply) => (
            <article className="sa-notification-message" key={reply.id}>
              <div className="sa-notification-message-meta">
                <strong>{reply.sender?.name || 'Support team'}</strong>
                <time>{formatDate(reply.createdAt)}</time>
                {reply.emailStatus && (
                  <StatusBadge value={reply.emailStatus === 'SENT' ? 'Email sent' : reply.emailStatus === 'FAILED' ? 'Email failed' : 'Email skipped'} />
                )}
              </div>
              <p>{reply.message}</p>
              {reply.emailStatus === 'FAILED' && reply.emailError && <p className="sa-form-error">Email delivery failed: {reply.emailError}</p>}
            </article>
          ))}
          <label className="sa-support-response">Reply / resolution note<textarea value={response} onChange={(event) => setResponse(event.target.value)} placeholder="Write a response for the requester..." /></label>
          <div className="sa-org-modal-actions">
            <button type="button" className="sa-modal-cancel" onClick={() => setDetails(null)}>Close</button>
            {details.status !== 'RESOLVED' && <button type="button" className="sa-modal-cancel" disabled={saving} onClick={() => saveResponse('IN_PROGRESS')}>{saving ? 'Saving...' : 'Mark In Progress'}</button>}
            {details.status !== 'RESOLVED' && <button type="button" className="sa-primary-button" disabled={saving || !response.trim()} onClick={() => saveResponse('RESOLVED')}>{saving ? 'Saving...' : 'Resolve Ticket'}</button>}
          </div>
        </div>}
      </Modal>
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
