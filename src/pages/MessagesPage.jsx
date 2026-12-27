import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../services/api.js'

const dateTime = (value) => new Date(value).toLocaleString()

function MessagesPage() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const data = await apiRequest('/notifications/mine')
      setNotifications(data.notifications || [])
      setUnreadCount(data.unreadCount || 0)
    } catch (requestError) {
      setError(requestError.message || 'Unable to load messages')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function openConversation(item) {
    setSelected(item)
    setReply('')
    if (item.isRead) return
    try {
      await apiRequest(`/notifications/${item.id}/read`, { method: 'PATCH' })
      setNotifications((previous) => previous.map((entry) =>
        entry.id === item.id ? { ...entry, isRead: true, readAt: new Date().toISOString() } : entry
      ))
      setUnreadCount((count) => Math.max(0, count - 1))
      setSelected((previous) => previous ? { ...previous, isRead: true } : previous)
    } catch {
      // Read-state sync is best-effort; the conversation still opens.
    }
  }

  async function sendReply(event) {
    event.preventDefault()
    if (!selected || !reply.trim()) return
    try {
      setSending(true)
      await apiRequest(`/notifications/${selected.id}/replies`, {
        method: 'POST',
        body: JSON.stringify({ message: reply.trim() }),
      })
      setReply('')
      const refreshed = await apiRequest('/notifications/mine')
      setNotifications(refreshed.notifications || [])
      setUnreadCount(refreshed.unreadCount || 0)
      const updated = (refreshed.notifications || []).find((item) => item.id === selected.id)
      if (updated) setSelected(updated)
    } catch (requestError) {
      setError(requestError.message || 'Unable to send reply')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="messages-page">
      <header className="messages-header">
        <div>
          <p className="messages-eyebrow">NEXORA INBOX</p>
          <h1>Messages</h1>
          <p>Conversations with the NEXORA team. Replies are delivered instantly in-app.</p>
        </div>
        {unreadCount > 0 && <span className="messages-unread-badge">{unreadCount} unread</span>}
      </header>

      {error && <p className="messages-error" role="alert">{error}</p>}

      {loading ? (
        <p className="messages-empty">Loading messages...</p>
      ) : notifications.length === 0 ? (
        <div className="messages-empty-card">
          <h2>No messages yet</h2>
          <p>When the NEXORA team sends you a message, it will appear here.</p>
        </div>
      ) : (
        <ul className="messages-list">
          {notifications.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={`messages-card${item.isRead ? '' : ' messages-card--unread'}`}
                onClick={() => openConversation(item)}
              >
                <span className="messages-card-top">
                  <strong>{item.title}</strong>
                  <time>{dateTime(item.createdAt)}</time>
                </span>
                <span className="messages-card-preview">{item.message}</span>
                <span className="messages-card-meta">
                  <span className="messages-category">{item.category}</span>
                  {(item.replies?.length || 0) > 0 && <span>{item.replies.length} repl{item.replies.length === 1 ? 'y' : 'ies'}</span>}
                  {!item.isRead && <span className="messages-unread-dot">New</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <div className="messages-modal-overlay" role="dialog" aria-modal="true">
          <div className="messages-modal">
            <div className="messages-modal-header">
              <div>
                <p className="messages-eyebrow">{selected.category}</p>
                <h2>{selected.title}</h2>
                <p>{selected.createdBy?.name || 'NEXORA Team'} · {dateTime(selected.createdAt)}</p>
              </div>
              <button type="button" className="messages-close" onClick={() => setSelected(null)} aria-label="Close">×</button>
            </div>
            <div className="messages-thread">
              <article className="messages-bubble messages-bubble--admin">
                <p>{selected.message}</p>
                <time>{dateTime(selected.createdAt)}</time>
              </article>
              {(selected.replies || []).map((replyItem) => (
                <article key={replyItem.id} className="messages-bubble messages-bubble--user">
                  <strong>{replyItem.sender?.name || 'You'}</strong>
                  <p>{replyItem.message}</p>
                  <time>{dateTime(replyItem.createdAt)}</time>
                </article>
              ))}
            </div>
            <form className="messages-reply-form" onSubmit={sendReply}>
              <textarea
                rows={3}
                required
                maxLength={2000}
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                placeholder="Write a reply..."
              />
              <button type="submit" className="messages-send" disabled={sending || !reply.trim()}>
                {sending ? 'Sending...' : 'Send Reply'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default MessagesPage
