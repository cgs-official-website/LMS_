
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerNotifications.css'

function LearnerNotifications() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('ALL')

  const token = localStorage.getItem('token')

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/learner-notifications', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      setNotifications(response.data.notifications || [])
      setUnreadCount(response.data.unreadCount || 0)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load notifications.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  const markAsRead = async (notificationId) => {
    try {
      await api.patch(
        `/learner-notifications/${notificationId}/read`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      setNotifications(previous =>
        previous.map(notification =>
          notification.id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      )

      setUnreadCount(previous => Math.max(0, previous - 1))
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to mark notification as read.'
      )
    }
  }

  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'UNREAD') return !notification.isRead
    if (filter === 'READ') return notification.isRead
    return true
  })

  if (loading) {
    return (
      <div className="notifications-loading">
        Loading notifications...
      </div>
    )
  }

  return (
    <div className="learner-notifications">

      <div className="notifications-header">
        <div>
          <h2>Notifications</h2>
          <p>Stay updated with your learning activities.</p>
        </div>

        <span className="unread-count">
          {unreadCount} Unread
        </span>
      </div>

      {error && (
        <div className="notifications-error">{error}</div>
      )}

      <div className="notification-filters">
        <button
          className={filter === 'ALL' ? 'active' : ''}
          onClick={() => setFilter('ALL')}
        >
          All
        </button>

        <button
          className={filter === 'UNREAD' ? 'active' : ''}
          onClick={() => setFilter('UNREAD')}
        >
          Unread
        </button>

        <button
          className={filter === 'READ' ? 'active' : ''}
          onClick={() => setFilter('READ')}
        >
          Read
        </button>
      </div>

      {filteredNotifications.length === 0 ? (
        <div className="notifications-empty">
          <h3>No Notifications</h3>
          <p>
            Your course updates and announcements will appear here.
          </p>
        </div>
      ) : (
        <div className="notifications-list">

          {filteredNotifications.map(notification => (
            <div
              className={`notification-card ${
                notification.isRead ? 'read' : 'unread'
              }`}
              key={notification.id}
            >

              <div className="notification-content">
                <div className="notification-title-row">
                  <h3>{notification.title}</h3>

                  {!notification.isRead && (
                    <span className="notification-dot" />
                  )}
                </div>

                <p>{notification.message}</p>

                <span className="notification-date">
                  {notification.createdAt
                    ? new Date(notification.createdAt).toLocaleString()
                    : ''}
                </span>
              </div>

              {!notification.isRead && (
                <button
                  className="mark-read-btn"
                  onClick={() => markAsRead(notification.id)}
                >
                  Mark as Read
                </button>
              )}

            </div>
          ))}

        </div>
      )}

    </div>
  )
}

export default LearnerNotifications
