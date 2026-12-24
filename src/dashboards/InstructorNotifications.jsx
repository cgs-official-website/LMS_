
import { useEffect, useMemo, useState } from 'react'

const notificationTypes = [
  'Assignment',
  'Learner Activity',
  'Discussion',
  'Course Update',
  'System',
]

async function notificationRequest(path, method = 'GET', body = null) {
  const token = localStorage.getItem('nexora_token')

  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  }

  if (body) {
    options.body = JSON.stringify(body)
  }

  const response = await fetch(`/api/instructor/notifications${path}`, options)
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong.')
  }

  return data
}

function InstructorNotifications() {
  const [notifications, setNotifications] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')

  // Fetch notifications from backend
  useEffect(() => {
    let isMounted = true

    async function fetchNotifications() {
      try {
        setLoading(true)
        setError('')

        const data = await notificationRequest('/')

        if (isMounted) {
          setNotifications(data.notifications || [])
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unable to load notifications.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchNotifications()

    return () => {
      isMounted = false
    }
  }, [])

  const unreadCount = notifications.filter(
    (item) => !item.read,
  ).length

  const readCount = notifications.filter(
    (item) => item.read,
  ).length

  const activeTypes = useMemo(
    () => new Set(notifications.map((item) => item.type)).size,
    [notifications],
  )

  const filteredNotifications = notifications.filter((item) => {
    const search = searchTerm.toLowerCase()

    const matchesSearch =
      item.title.toLowerCase().includes(search) ||
      item.message.toLowerCase().includes(search) ||
      item.course.toLowerCase().includes(search)

    const matchesType =
      typeFilter === 'All' || item.type === typeFilter

    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Unread' && !item.read) ||
      (statusFilter === 'Read' && item.read)

    return matchesSearch && matchesType && matchesStatus
  })

  // Mark all notifications as read
  async function markAllAsRead() {
    try {
      setActionLoading(true)
      setError('')

      const data = await notificationRequest(
        '/mark-all-read',
        'PUT',
      )

      setNotifications(data.notifications || [])
    } catch (err) {
      setError(err.message || 'Unable to update notifications.')
    } finally {
      setActionLoading(false)
    }
  }

  // Toggle one notification's read status
  async function toggleReadStatus(id) {
    const item = notifications.find(
      (notification) => notification.id === id,
    )

    if (!item) return

    try {
      setActionLoading(true)
      setError('')

      const data = await notificationRequest(
        `/${id}/read`,
        'PUT',
        { read: !item.read },
      )

      if (data.notification) {
        setNotifications((current) =>
          current.map((notification) =>
            notification.id === id
              ? data.notification
              : notification,
          ),
        )
      }
    } catch (err) {
      setError(err.message || 'Unable to update notification.')
    } finally {
      setActionLoading(false)
    }
  }

  // Delete one notification
  async function deleteNotification(id) {
    try {
      setActionLoading(true)
      setError('')

      const data = await notificationRequest(
        `/${id}`,
        'DELETE',
      )

      setNotifications(data.notifications || [])
    } catch (err) {
      setError(err.message || 'Unable to delete notification.')
    } finally {
      setActionLoading(false)
    }
  }

  // Clear all read notifications
  async function clearReadNotifications() {
    try {
      setActionLoading(true)
      setError('')

      const data = await notificationRequest(
        '/clear-read',
        'DELETE',
      )

      setNotifications(data.notifications || [])
    } catch (err) {
      setError(err.message || 'Unable to clear notifications.')
    } finally {
      setActionLoading(false)
    }
  }

  function getNotificationSymbol(type) {
    const symbols = {
      Assignment: 'A',
      'Learner Activity': 'L',
      Discussion: 'D',
      'Course Update': 'C',
      System: 'S',
    }

    return symbols[type] || 'N'
  }

  return (
    <div className="instructor-notifications-page">
      <div className="instructor-notifications-header">
        <div>
          <span className="instructor-header-label">
            UPDATES & COMMUNICATION
          </span>
          <h1>Notifications</h1>
          <p>
            Stay informed about course updates, learner activities,
            submissions and important announcements.
          </p>
        </div>

        <div className="instructor-notifications-header-count">
          <span>Notification Types</span>
          <strong>{String(activeTypes).padStart(2, '0')}</strong>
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
          <strong>{String(readCount).padStart(2, '0')}</strong>
          <small>Already viewed</small>
        </div>

        <div className="instructor-notifications-stat">
          <span>Notification Categories</span>
          <strong>{String(activeTypes).padStart(2, '0')}</strong>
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
          <p className="instructor-notifications-error" role="alert">
            {error}
          </p>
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

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="All">All Categories</option>
            {notificationTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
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

          <button
            type="button"
            className="instructor-notifications-clear"
            onClick={clearReadNotifications}
            disabled={readCount === 0 || actionLoading}
          >
            Clear Read Notifications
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
                  className={`instructor-notification-item ${
                    item.read ? 'read' : 'unread'
                  }`}
                >
                  <div className="instructor-notification-symbol">
                    {getNotificationSymbol(item.type)}
                  </div>

                  <div className="instructor-notification-main">
                    <div className="instructor-notification-title-row">
                      <h3>{item.title}</h3>

                      {!item.read && (
                        <span className="instructor-notification-new">
                          NEW
                        </span>
                      )}
                    </div>

                    <p>{item.message}</p>

                    <div className="instructor-notification-meta">
                      <span className="instructor-notification-category">
                        {item.type}
                      </span>
                      <span>{item.course}</span>
                      <span>
                        {item.date} · {item.time}
                      </span>
                    </div>
                  </div>

                  <div className="instructor-notification-item-actions">
                    <button
                      type="button"
                      className="instructor-notification-read-btn"
                      onClick={() => toggleReadStatus(item.id)}
                      disabled={actionLoading}
                    >
                      {item.read ? 'Mark Unread' : 'Mark Read'}
                    </button>

                    <button
                      type="button"
                      className="instructor-notification-delete-btn"
                      onClick={() => deleteNotification(item.id)}
                      disabled={actionLoading}
                      aria-label={`Delete ${item.title}`}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}

              {filteredNotifications.length === 0 && (
                <div className="instructor-notifications-empty">
                  <h3>No notifications found</h3>
                  <p>
                    Try changing your search or filter selection.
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
