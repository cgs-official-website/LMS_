
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './StudentNotifications.css'

function StudentNotifications() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/student/notifications')
      setNotifications(response.data.notifications || [])
      setUnreadCount(response.data.unreadCount || 0)
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  const markAsRead = async (notificationId) => {
    try {
      await api.patch(`/student/notifications/${notificationId}/read`)

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      )

      setUnreadCount((previous) => Math.max(0, previous - 1))
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update notification.')
    }
  }

  const filteredNotifications = notifications.filter((notification) => {
    if (filter === 'UNREAD') return !notification.isRead
    if (filter === 'READ') return notification.isRead
    return true
  })

  if (loading) {
    return <div className="student-notifications-page">Loading notifications...</div>
  }

  return (
    <div className="student-notifications-page">
      <div className="notifications-header">
        <div>
          <h1>Notifications</h1>
          <p>Stay updated with your academic activities.</p>
        </div>
        <div className="unread-count">
          {unreadCount} Unread
        </div>
      </div>

      {error && <p className="notification-error">{error}</p>}

      <div className="notification-filters">
        {['ALL', 'UNREAD', 'READ'].map((item) => (
          <button
            key={item}
            className={filter === item ? 'active' : ''}
            onClick={() => setFilter(item)}
          >
            {item === 'ALL' ? 'All' : item === 'UNREAD' ? 'Unread' : 'Read'}
          </button>
        ))}
      </div>

      <div className="student-notification-list">
        {filteredNotifications.length === 0 ? (
          <div className="notifications-empty">
            <h3>No notifications found</h3>
            <p>New academic updates will appear here.</p>
          </div>
        ) : (
          filteredNotifications.map((notification) => (
            <div
              className={`student-notification-card ${notification.isRead ? 'read' : 'unread'}`}
              key={notification.id}
            >
              <div className="notification-card-content">
                <div className="notification-title-row">
                  <h3>{notification.title}</h3>
                  {!notification.isRead && <span className="unread-dot" />}
                </div>

                <p>{notification.message}</p>

                <div className="notification-meta">
                  <span>{notification.type.replaceAll('_', ' ')}</span>
                  <span>
                    {new Date(notification.createdAt).toLocaleString()}
                  </span>
                </div>

                <div className="notification-actions">
                  {!notification.isRead && (
                    <button onClick={() => markAsRead(notification.id)}>
                      Mark as read
                    </button>
                  )}

                  {notification.actionUrl && (
                    <a href={notification.actionUrl}>
                      View details
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default StudentNotifications
