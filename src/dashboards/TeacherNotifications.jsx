
import { useEffect, useState } from 'react'

const sampleNotifications = [
  {
    id: 1,
    title: 'New Assignment Submission',
    message: 'Arun Kumar submitted Component Development.',
    date: '2026-12-16',
    type: 'Assignment',
    read: false,
  },
  {
    id: 2,
    title: 'New Student Question',
    message: 'Priya Sharma posted a question in JavaScript Basics.',
    date: '2026-12-16',
    type: 'Discussion',
    read: false,
  },
  {
    id: 3,
    title: 'Course Update',
    message: 'Your React Fundamentals course is ready for review.',
    date: '2026-12-15',
    type: 'Course',
    read: true,
  },
]

// Separate demo storage for each Teacher account
function getNotificationStorageKey() {
  try {
    const user = JSON.parse(
      localStorage.getItem('nexora_user') || '{}'
    )

    return `nexora_teacher_demo_notifications_${user.id || user.email || 'default'}`
  } catch {
    return 'nexora_teacher_demo_notifications_default'
  }
}

// Load saved notifications
function loadNotifications() {
  try {
    const saved = localStorage.getItem(
      getNotificationStorageKey()
    )

    if (saved !== null) {
      const parsed = JSON.parse(saved)

      if (Array.isArray(parsed)) {
        return parsed
      }
    }
  } catch (error) {
    console.error('Unable to load notifications:', error)
  }

  return sampleNotifications
}

function TeacherNotifications() {
  const [notifications, setNotifications] = useState(loadNotifications)
  const [filter, setFilter] = useState('All')

  // Automatically save notification changes
  useEffect(() => {
    try {
      localStorage.setItem(
        getNotificationStorageKey(),
        JSON.stringify(notifications)
      )
    } catch (error) {
      console.error('Unable to save notifications:', error)
    }
  }, [notifications])

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length

  // Mark individual notification as read
  const markAsRead = (id) => {
    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === id
          ? { ...notification, read: true }
          : notification
      )
    )
  }

  // Mark all notifications as read
  const markAllAsRead = () => {
    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        read: true,
      }))
    )
  }

  // Delete notification
  const deleteNotification = (id) => {
    setNotifications((previous) =>
      previous.filter((notification) => notification.id !== id)
    )
  }

  // Filter notifications
  const filteredNotifications = notifications.filter((notification) => {
    if (filter === 'Unread') return !notification.read
    if (filter === 'Read') return notification.read
    return true
  })

  return (
    <div className="teacher-dashboard notifications-page">

      <header className="dashboard-header">
        <div>
          <span className="reports-eyebrow">
            TEACHING WORKSPACE
          </span>

          <h1>Notifications</h1>

          <p>
            Stay updated with your teaching activities and student updates.
          </p>
        </div>

        <button
          className="notification-mark-all"
          type="button"
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
        >
          Mark all as read
        </button>
      </header>

      {/* Notification Statistics */}
      <section className="dashboard-overview">

        <div className="dashboard-card">
          <span>Total Notifications</span>
          <h3>{notifications.length}</h3>
          <p>All received updates</p>
        </div>

        <div className="dashboard-card">
          <span>Unread Notifications</span>
          <h3>{unreadCount}</h3>
          <p>Require your attention</p>
        </div>

        <div className="dashboard-card">
          <span>Read Notifications</span>
          <h3>{notifications.length - unreadCount}</h3>
          <p>Already reviewed</p>
        </div>

      </section>

      {/* Recent Notifications */}
      <section className="teacher-courses-section notification-section">

        <div className="notification-heading">

          <div>
            <h2>Recent Activity</h2>
            <p>Review your latest teaching updates.</p>
          </div>

          <div className="notification-filters">

            {['All', 'Unread', 'Read'].map((item) => (
              <button
                key={item}
                type="button"
                className={filter === item ? 'active' : ''}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}

          </div>

        </div>

        <div className="notification-list">

          {filteredNotifications.length === 0 ? (
            <div className="notification-empty">
              <h3>No notifications found</h3>
              <p>
                There are no notifications in this category.
              </p>
            </div>
          ) : (
            filteredNotifications.map((notification) => (

              <article
                className={`notification-item ${
                  notification.read ? 'is-read' : 'is-unread'
                }`}
                key={notification.id}
              >

                <div className="notification-indicator">
                  {notification.type === 'Assignment'
                    ? 'A'
                    : notification.type === 'Discussion'
                      ? 'D'
                      : 'C'}
                </div>

                <div className="notification-content">

                  <div className="notification-title-row">
                    <h3>{notification.title}</h3>

                    <span
                      className={`notification-status ${
                        notification.read ? 'read' : 'unread'
                      }`}
                    >
                      {notification.read ? 'Read' : 'New'}
                    </span>
                  </div>

                  <p>{notification.message}</p>

                  <div className="notification-meta">
                    <span>{notification.type}</span>
                    <span>{notification.date}</span>
                  </div>

                </div>

                <div className="notification-actions">

                  {!notification.read && (
                    <button
                      type="button"
                      onClick={() => markAsRead(notification.id)}
                    >
                      Mark read
                    </button>
                  )}

                  <button
                    className="notification-delete"
                    type="button"
                    onClick={() => deleteNotification(notification.id)}
                  >
                    Delete
                  </button>

                </div>

              </article>

            ))
          )}

        </div>

      </section>
    </div>
  )
}

export default TeacherNotifications
