import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api.js'

function formatDateTime(value) {
  if (!value) return ''
  const date = new Date(value)
  return `${date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} · ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
}

function InstructorNotifications() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [expandedId, setExpandedId] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadNotifications = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await apiRequest('/notifications/mine')
      setNotifications(data.notifications || [])
      setUnreadCount(data.unreadCount || 0)
    } catch (err) {
      setError(err.message || 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  const categories = useMemo(
    () => [...new Set(notifications.map((item) => item.category).filter(Boolean))],
    [notifications],
  )

  const filteredNotifications = notifications.filter((item) => {
    const search = searchTerm.toLowerCase()
    const matchesSearch =
      (item.title || '').toLowerCase().includes(search) ||
      (item.message || '').toLowerCase().includes(search)
    const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter
    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Unread' && !item.isRead) ||
      (statusFilter === 'Read' && item.isRead)
    return matchesSearch && matchesCategory && matchesStatus
  })

  const markRead = async (id) => {
    try {
      setActionLoading(true)
      setError('')
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' })
      setNotifications((current) =>
        current.map((item) =>
          item.id === id ? { ...item, isRead: true, readAt: new Date().toISOString() } : item,
        ),
      )
      setUnreadCount((count) => Math.max(0, count - 1))
    } catch (err) {
      setError(err.message || 'Unable to update notification.')
    } finally {
      setActionLoading(false)
    }
  }

  const markAllAsRead = async () => {
    const unread = notifications.filter((item) => !item.isRead)
    if (unread.length === 0) return
    try {
      setActionLoading(true)
      setError('')
      await Promise.all(
        unread.map((item) =>
          apiRequest(`/notifications/${item.id}/read`, { method: 'PATCH' }),
        ),
      )
      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true, readAt: item.readAt || new Date().toISOString() })),
      )
      setUnreadCount(0)
      setNotice('All notifications marked as read.')
    } catch (err) {
      setError(err.message || 'Unable to update notifications.')
      loadNotifications()
    } finally {
      setActionLoading(false)
    }
  }

  const toggleExpand = (item) => {
    if (expandedId === item.id) {
      setExpandedId(null)
      return
    }
    setExpandedId(item.id)
    setReplyText('')
    if (!item.isRead) markRead(item.id)
  }

  const sendReply = async (item) => {
    const message = replyText.trim()
    if (!message) return
    try {
      setActionLoading(true)
      setError('')
      setNotice('')
      const data = await apiRequest(`/notifications/${item.id}/replies`, {
        method: 'POST',
        body: JSON.stringify({ message }),
      })
      const me = JSON.parse(localStorage.getItem('nexora_user') || '{}')
      const reply = { ...data.reply, sender: { name: me.name || 'You' } }
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === item.id
            ? { ...notification, replies: [...(notification.replies || []), reply] }
            : notification,
        ),
      )
      setReplyText('')
      setNotice('Reply sent.')
    } catch (err) {
      setError(err.message || 'Unable to send reply.')
    } finally {
      setActionLoading(false)
    }
  }

  const getNotificationSymbol = (category) => {
    const symbols = {
      SYSTEM: 'S',
      COURSE: 'C',
      PAYMENT: '₹',
      SUPPORT: '!',
      GENERAL: 'N',
    }
    return symbols[(category || '').toUpperCase()] || (category ? category[0].toUpperCase() : 'N')
  }

  return (
    <div className="instructor-notifications-page">
      <div className="instructor-notifications-header">
        <div>
          <span className="instructor-eyebrow">INSTRUCTOR WORKSPACE</span>
          <h1>Notifications</h1>
          <p>
            Stay informed about course updates, learner activities,
            submissions and important announcements.
          </p>
        </div>

        <div className="instructor-notifications-header-count">
          <span>Unread</span>
          <strong>{String(unreadCount).padStart(2, '0')}</strong>
        </div>
      </div>

      <div className="instructor-notifications-stats">
        <div className="instructor-notifications-stat">
          <span>Total Notifications</span>
          <strong>{String(notifications.length).padStart(2, '0')}</strong>
          <small>All received updates</small>
        </div>

        <div className="instructor-notifications-stat">
          <span>Unread</span>
          <strong>{String(unreadCount).padStart(2, '0')}</strong>
          <small>Need your attention</small>
        </div>

        <div className="instructor-notifications-stat">
          <span>Read</span>
          <strong>{String(notifications.length - unreadCount).padStart(2, '0')}</strong>
          <small>Already viewed</small>
        </div>

        <div className="instructor-notifications-stat">
          <span>Categories</span>
          <strong>{String(categories.length).padStart(2, '0')}</strong>
          <small>Different update types</small>
        </div>
      </div>

      <div className="instructor-notifications-content">
        <div className="instructor-notifications-section-heading">
          <div>
            <h2>All Notifications</h2>
            <p>Review and manage your recent notifications.</p>
          </div>

          <span>{filteredNotifications.length} notifications found</span>
        </div>

        {error && (
          <p className="instructor-notifications-error" role="alert">{error}</p>
        )}
        {notice && (
          <p className="instructor-notifications-error" role="status" style={{ color: '#527b5c' }}>{notice}</p>
        )}

        <div className="instructor-notifications-toolbar">
          <div className="instructor-notifications-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search notifications..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="All">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>

          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="All">All Notifications</option>
            <option value="Unread">Unread</option>
            <option value="Read">Read</option>
          </select>
        </div>

        <div className="instructor-notifications-actions">
          <button
            type="button"
            className="instructor-notifications-mark-all"
            onClick={markAllAsRead}
            disabled={unreadCount === 0 || actionLoading}
          >
            Mark All as Read
          </button>
        </div>

        <div className="instructor-notifications-list">
          {loading ? (
            <div className="instructor-notifications-empty">
              <p>Loading notifications...</p>
            </div>
          ) : (
            <>
              {filteredNotifications.map((item) => (
                <div
                  key={item.id}
                  className={`instructor-notification-item ${item.isRead ? 'read' : 'unread'}`}
                >
                  <div
                    className="instructor-notification-symbol"
                    style={{ cursor: 'pointer' }}
                    onClick={() => toggleExpand(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && toggleExpand(item)}
                  >
                    {getNotificationSymbol(item.category)}
                  </div>

                  <div className="instructor-notification-main">
                    <div className="instructor-notification-title-row">
                      <h3>{item.title}</h3>
                      {!item.isRead && <span className="instructor-notification-new">NEW</span>}
                    </div>

                    <p>{item.message}</p>

                    <div className="instructor-notification-meta">
                      {item.category && (
                        <span className="instructor-notification-category">{item.category}</span>
                      )}
                      {item.createdBy?.name && <span>From {item.createdBy.name}</span>}
                      <span>{formatDateTime(item.createdAt)}</span>
                    </div>

                    {expandedId === item.id && (
                      <div style={{ marginTop: '12px' }}>
                        {(item.replies || []).length > 0 && (
                          <div style={{ marginBottom: '10px' }}>
                            {item.replies.map((reply) => (
                              <div key={reply.id} style={{ padding: '6px 0', borderTop: '1px solid #e8ded4', fontSize: '0.9em' }}>
                                <strong>{reply.sender?.name || 'User'}</strong>
                                <span style={{ color: '#6d5a68' }}> · {formatDateTime(reply.createdAt)}</span>
                                <p style={{ margin: '2px 0 0' }}>{reply.message}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div style={{ display: 'flex', gap: '8px' }}>
                          <input
                            type="text"
                            placeholder="Write a reply..."
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            style={{ flex: 1 }}
                          />
                          <button
                            type="button"
                            className="instructor-notifications-mark-all"
                            onClick={() => sendReply(item)}
                            disabled={actionLoading || !replyText.trim()}
                          >
                            Reply
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="instructor-notification-item-actions">
                    <button
                      type="button"
                      className="instructor-notification-read-btn"
                      onClick={() => markRead(item.id)}
                      disabled={actionLoading || item.isRead}
                    >
                      {item.isRead ? 'Read' : 'Mark Read'}
                    </button>

                    <button
                      type="button"
                      className="instructor-notification-read-btn"
                      onClick={() => toggleExpand(item)}
                    >
                      {expandedId === item.id ? 'Close' : 'View / Reply'}
                    </button>
                  </div>
                </div>
              ))}

              {filteredNotifications.length === 0 && (
                <div className="instructor-notifications-empty">
                  <h3>No notifications found</h3>
                  <p>
                    {notifications.length === 0
                      ? 'You have no notifications yet.'
                      : 'Try changing your search or filter selection.'}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default InstructorNotifications
