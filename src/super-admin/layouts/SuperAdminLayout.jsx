
import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { apiRequest } from '../../services/api.js'
import '../styles/super-admin.css'

const menuItems = [
  { label: 'Dashboard', icon: '⌂', path: '/super-admin' },
  { label: 'Organisation Management', icon: '▦', path: '/super-admin/organisations' },
  { label: 'Org Applications', icon: '✎', path: '/super-admin/organisation-applications' },
  { label: 'User Management', icon: '♙', path: '/super-admin/users' },
  { label: 'Course Management', icon: '◆', path: '/super-admin/courses' },
  { label: 'Subscription Plans', icon: '▱', path: '/super-admin/plans' },
  { label: 'Subscriptions', icon: '◫', path: '/super-admin/subscriptions' },
  { label: 'Payment Management', icon: '₹', path: '/super-admin/payments' },
  { label: 'Instructor Management', icon: '▣', path: '/super-admin/instructors' },
  { label: 'Content Management', icon: '▤', path: '/super-admin/content' },
  { label: 'Assessment Management', icon: '✓', path: '/super-admin/assessments' },
  { label: 'Roles & Permissions', icon: '⚿', path: '/super-admin/roles-permissions' },
  { label: 'Reports & Analytics', icon: '▥', path: '/super-admin/analytics' },
  { label: 'Support Management', icon: '?', path: '/super-admin/support' },
  { label: 'Notifications', icon: '♧', path: '/super-admin/notifications' },
  { label: 'Email Templates', icon: '✉', path: '/super-admin/email-templates' },
  { label: 'Platform Settings', icon: '⚙', path: '/super-admin/settings' },
]

function getCurrentUserId() {
  const storedUser = localStorage.getItem('nexora_user')
  if (!storedUser) return ''

  try {
    const user = JSON.parse(storedUser)
    return typeof user?.id === 'string' ? user.id : ''
  } catch (error) {
    console.error('Unable to read the signed-in user for notification state.', error)
    return ''
  }
}

function getRecipient(notification, userId) {
  return notification.recipients?.find((recipient) => recipient.userId === userId)
}

function SuperAdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [notificationLoading, setNotificationLoading] = useState(true)
  const [notificationError, setNotificationError] = useState('')
  const [notificationActionLoading, setNotificationActionLoading] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [currentUserId] = useState(getCurrentUserId)
  const navigate = useNavigate()
  const notificationRef = useRef(null)

  async function refreshNotifications(showLoading = true) {
    if (showLoading) {
      setNotificationLoading(true)
      setNotificationError('')
    }
    try {
      const data = await apiRequest('/super-admin/notifications')
      if (!Array.isArray(data.notifications)) {
        throw new Error('The notifications response was invalid.')
      }
      setNotifications(data.notifications)
      return data.notifications
    } catch (error) {
      setNotificationError(error.message || 'Unable to load notifications.')
      return null
    } finally {
      setNotificationLoading(false)
    }
  }

  useEffect(() => { refreshNotifications(false) }, [])

  useEffect(() => {
    if (!notificationOpen) return undefined

    function handlePointerDown(event) {
      if (!notificationRef.current?.contains(event.target)) setNotificationOpen(false)
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') setNotificationOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [notificationOpen])

  function handleLogout() {
    localStorage.removeItem('nexora_token')
    localStorage.removeItem('nexora_user')
    navigate('/login')
  }

  const recentNotifications = [...notifications]
    .sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt))
  const unreadCount = notifications.filter((notification) => {
    const recipient = getRecipient(notification, currentUserId)
    return recipient && !recipient.readAt
  }).length

  async function markNotificationRead(notificationId) {
    const notification = notifications.find((item) => item.id === notificationId)
    const recipient = notification && getRecipient(notification, currentUserId)
    if (!recipient || recipient.readAt) return

    setNotificationActionLoading(true)
    setNotificationError('')
    try {
      await apiRequest(`/notifications/${notificationId}/read`, { method: 'PATCH' })
      await refreshNotifications()
    } catch (error) {
      setNotificationError(error.message || 'Unable to mark notification as read.')
    } finally {
      setNotificationActionLoading(false)
    }
  }

  async function markAllNotificationsRead() {
    const unreadNotifications = notifications.filter((notification) => {
      const recipient = getRecipient(notification, currentUserId)
      return recipient && !recipient.readAt
    })
    if (!unreadNotifications.length) return

    setNotificationActionLoading(true)
    setNotificationError('')
    try {
      const results = await Promise.allSettled(unreadNotifications.map((notification) =>
        apiRequest(`/notifications/${notification.id}/read`, { method: 'PATCH' })
      ))
      const failures = results.filter((result) => result.status === 'rejected')
      await refreshNotifications()
      if (failures.length) {
        setNotificationError(`${failures.length} notification${failures.length === 1 ? '' : 's'} could not be marked as read.`)
      }
    } finally {
      setNotificationActionLoading(false)
    }
  }
  return (
    <div className="sa-layout">
      <aside className={`sa-sidebar ${sidebarOpen ? 'sa-sidebar--open' : ''}`}>
        <div className="sa-brand">
          <strong>NEXORA</strong>
          <span>SUPER ADMIN PANEL</span>
        </div>

        <nav className="sa-navigation">
          <p className="sa-menu-label">PLATFORM MANAGEMENT</p>

          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/super-admin'}
              className={({ isActive }) =>
                `sa-nav-link ${isActive ? 'sa-nav-link--active' : ''}`
              }
              onClick={() => setSidebarOpen(false)}
            >
              <span className="sa-nav-icon" aria-hidden="true">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sa-sidebar-footer">
          <button type="button" className="sa-sidebar-logout" onClick={handleLogout}>
            <span aria-hidden="true">↪</span>
            Logout
          </button>
          <small>Intelligent Learning Ecosystem</small>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="sa-overlay"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="sa-main">
        <header className="sa-topbar">
          <button
            className="sa-menu-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle navigation"
          >
            ☰
          </button>

          <div className="sa-topbar-title">
            <span>Platform Administration</span>
            <strong>NEXORA Control Center</strong>
          </div>

          <div className="sa-topbar-actions">
            <div className="sa-notification-control" ref={notificationRef}>
              <button
                type="button"
                className="sa-notification-trigger"
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notificationOpen}
                aria-haspopup="true"
                onClick={() => {
                  const opening = !notificationOpen
                  setNotificationOpen(opening)
                  if (opening && !notificationLoading) refreshNotifications()
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                  <path d="M10 21h4" />
                </svg>
                {unreadCount > 0 && <span className="sa-notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
              </button>
              {notificationOpen && (
                <section className="sa-notification-dropdown" aria-label="Recent notifications">
                  <div className="sa-notification-dropdown-heading">
                    <div>
                      <strong>Notifications</strong>
                      <span>{unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}</span>
                    </div>
                    {unreadCount > 0 && (
                      <button type="button" className="sa-text-button" disabled={notificationActionLoading} onClick={markAllNotificationsRead}>
                        {notificationActionLoading ? 'Marking...' : 'Mark all read'}
                      </button>
                    )}
                  </div>
                  <div className="sa-notification-dropdown-list">
                    {notificationLoading && <p className="sa-notification-empty">Loading notifications...</p>}
                    {!notificationLoading && notificationError && (
                      <div className="sa-notification-empty" role="alert">
                        <p>{notificationError}</p>
                        <button type="button" className="sa-text-button" onClick={refreshNotifications}>Try again</button>
                      </div>
                    )}
                    {!notificationLoading && !notificationError && recentNotifications.slice(0, 4).map((notification) => {
                      const recipient = getRecipient(notification, currentUserId)
                      const unread = Boolean(recipient && !recipient.readAt)
                      return (
                      <article
                        key={notification.id}
                        className={`sa-notification-preview ${unread ? 'sa-notification-preview--unread' : ''}`}
                      >
                        <div className="sa-notification-preview-title">
                          <strong>{notification.title}</strong>
                          {unread && <span className="sa-unread-indicator" aria-label="Unread" />}
                        </div>
                        <p>{notification.message}</p>
                        <div className="sa-notification-preview-meta">
                          <span>{notification.organisation?.name || notification.targetType?.replaceAll('_', ' ') || 'Platform'}</span>
                          <time dateTime={notification.createdAt}>{new Date(notification.createdAt).toLocaleString()}</time>
                        </div>
                        {unread && (
                          <button
                            type="button"
                            className="sa-text-button sa-notification-mark-read"
                            disabled={notificationActionLoading}
                            onClick={() => markNotificationRead(notification.id)}
                          >
                            Mark as read
                          </button>
                        )}
                      </article>
                      )
                    })}
                    {!notificationLoading && !notificationError && !recentNotifications.length && <p className="sa-notification-empty">No notifications yet.</p>}
                  </div>
                  <NavLink
                    className="sa-notification-view-all"
                    to="/super-admin/notifications"
                    onClick={() => {
                      setNotificationOpen(false)
                      if (!notificationLoading) refreshNotifications()
                    }}
                  >
                    View all notifications
                  </NavLink>
                </section>
              )}
            </div>
            <NavLink to="/super-admin/profile" className="sa-admin-profile sa-admin-profile--link">
              <div className="sa-avatar">SA</div>
              <div>
                <strong>Super Admin</strong>
                <small>Platform Administrator</small>
              </div>
            </NavLink>
          </div>
        </header>

        <main className="sa-content">
          <Outlet context={{
            notifications,
            notificationLoading,
            notificationError,
            notificationActionLoading,
            currentUserId,
            refreshNotifications,
            markNotificationRead,
            markAllNotificationsRead,
          }} />
        </main>
      </div>
    </div>
  )
}

export default SuperAdminLayout
