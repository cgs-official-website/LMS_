
import { useState } from 'react'

function OrganisationNotifications() {
  const [selectedCategory, setSelectedCategory] = useState('All Notifications')
  const [searchTerm, setSearchTerm] = useState('')
  const [dateFilter, setDateFilter] = useState('All Time')
  const [readFilter, setReadFilter] = useState('All')
  const [showArchived, setShowArchived] = useState(false)
  // Temporary Demo Notifications
const [notifications, setNotifications] = useState([
  {
    id: 1,
    receivedAt: new Date().toISOString(),
    title: 'Welcome to NEXORA',
    message: 'Your organisation workspace is ready.',
    category: 'System Notifications',
    priority: 'High',
    read: false,
    archived: false,
  },
  {
    id: 2,
    receivedAt: new Date().toISOString(),
    title: 'New Student Update',
    message: 'A new student has been added to the organisation.',
    category: 'Student Updates',
    priority: 'Medium',
    read: false,
    archived: false,
  },
  {
    id: 3,
    receivedAt: new Date().toISOString(),
    title: 'Teacher Profile Updated',
    message: 'A teacher profile has been updated.',
    category: 'Teacher Updates',
    priority: 'Low',
    read: true,
    archived: false,
  },
  {
    id: 4,
    receivedAt: new Date().toISOString(),
    title: 'Subscription Reminder',
    message: 'Please review your organisation subscription details.',
    category: 'Subscription Alerts',
    priority: 'High',
    read: false,
    archived: false,
  },
])
// Filter notifications by category and search term
const filteredNotifications = notifications.filter((notification) => {
  const matchesCategory =
    selectedCategory === 'All Notifications' ||
    notification.category === selectedCategory

    const matchesSearch =
    notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    notification.message.toLowerCase().includes(searchTerm.toLowerCase())
  
  const notificationDate = new Date(notification.receivedAt)
  const today = new Date()
  
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  )
  
  const startOfWeek = new Date(startOfToday)
  startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay())
  
  const startOfMonth = new Date(
    today.getFullYear(),
    today.getMonth(),
    1
  )
  
  const matchesDate =
    dateFilter === 'All Time' ||
    (dateFilter === 'Today' && notificationDate >= startOfToday) ||
    (dateFilter === 'This Week' && notificationDate >= startOfWeek) ||
    (dateFilter === 'This Month' && notificationDate >= startOfMonth)
    const matchesArchiveStatus = showArchived
    ? notification.archived
    : !notification.archived
    const matchesReadStatus =
    readFilter === 'All' ||
    (readFilter === 'Read' && notification.read) ||
    (readFilter === 'Unread' && !notification.read)
  
    return (
      matchesCategory &&
      matchesSearch &&
      matchesDate &&
      matchesReadStatus &&
      matchesArchiveStatus
    )
})

const unreadCount = filteredNotifications.filter(
  (notification) => !notification.read
).length

const readCount = filteredNotifications.filter(
  (notification) => notification.read
).length

const totalCount = filteredNotifications.length
    const notificationCategories = [
      {
        title: 'System Notifications',
        icon: '🔔',
        description: 'Important updates about the NEXORA platform.',
      },
      {
        title: 'Student Updates',
        icon: '🎓',
        description: 'Updates related to student activities.',
      },
      {
        title: 'Teacher Updates',
        icon: '👩‍🏫',
        description: 'Updates related to teachers and instructors.',
      },
      {
        title: 'Subscription Alerts',
        icon: '📢',
        description: 'Subscription and renewal notifications.',
      },
    ]
    const allNotificationCategories = [
      {
        title: 'All Notifications',
        icon: '📋',
        description: 'View all organisation notifications.',
      },
      ...notificationCategories,
    ]
    
  
    return (
      <div className="org-dashboard">
        <div className="org-dashboard-heading">
          <div>
            <p className="org-login-label">UPDATES</p>
            <h1>Notifications</h1>
            <p>Stay updated with your organisation's activities.</p>
          </div>
        </div>
        <div className="org-user-management-card">
  <h2>🔔 Notification Centre</h2>
  <p>
    Important organisation notifications and announcements
    will appear here.
  </p>

  <div className="org-notification-summary">
    <div>
    <strong>{unreadCount}</strong>
      <span>Unread</span>
    </div>

    <div>
    <strong>{readCount}</strong>
      <span>Read</span>
    </div>

    <div>
    <strong>{totalCount}</strong>
      <span>Total</span>
    </div>
  </div>
  <div className="org-notification-actions">
  <button
  type="button"
  onClick={() => {
    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        read: true,
      }))
    )
  }}
  disabled={!notifications.some((notification) => !notification.read)}
>
  ✓ Mark All as Read
</button>
<button
  type="button"
  onClick={() => setShowArchived((previous) => !previous)}
>
  {showArchived ? '← Back to Notifications' : '📦 View Archived'}
</button>
<span>Available when notifications are connected.</span>
</div>
<div className="org-notification-status-filter">
  <label htmlFor="notification-status">Filter by Status</label>

  <select
    id="notification-status"
    value={readFilter}
    onChange={(e) => setReadFilter(e.target.value)}
  >
    <option value="All">All Notifications</option>
    <option value="Unread">Unread Only</option>
    <option value="Read">Read Only</option>
  </select>
</div>
<div className="org-notification-date-filter">
  <label htmlFor="notification-date">Filter by Date</label>

  <select
    id="notification-date"
    value={dateFilter}
    onChange={(e) => setDateFilter(e.target.value)}
  >
    <option value="All Time">All Time</option>
    <option value="Today">Today</option>
    <option value="This Week">This Week</option>
    <option value="This Month">This Month</option>
  </select>
</div>

<div className="org-notification-search">
  <input
    type="text"
    placeholder="🔍 Search notifications by title or message..."
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
  />

  {searchTerm && (
    <button
      type="button"
      onClick={() => setSearchTerm('')}
    >
      ✕ Clear Search
    </button>
  )}
</div>

<div className="org-notification-list">
{filteredNotifications.length === 0 ? (
    <div className="org-notification-empty">
      <span>📭</span>
      <h3>No Notifications Yet</h3>
      <p>New organisation updates will appear here.</p>
    </div>
  ) : (
    filteredNotifications.map((notification) => (
      <div
        className={`org-notification-item ${
          notification.read ? 'org-notification-read' : 'org-notification-unread'
        }`}
        key={notification.id}
      >
        <div>
          <h3>{notification.title}</h3>
          <p>{notification.message}</p>
          <span>{notification.category}</span>
          <small className="org-notification-time">
  Received: {new Date(notification.receivedAt).toLocaleString()}
</small>
          {!notification.read && (
  <button
    type="button"
    onClick={() => {
      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notification.id
            ? { ...item, read: true }
            : item
        )
      )
    }}
  >
    Mark as Read
  </button>
)}
<button
  type="button"
  onClick={() => {
    setNotifications((previous) =>
      previous.map((item) =>
        item.id === notification.id
          ? { ...item, archived: !item.archived }
          : item
      )
    )
  }}
>
  {notification.archived ? '↩ Unarchive' : '📦 Archive'}
</button>
        </div>

        <div>
        <span
  className={`org-priority-${notification.priority.toLowerCase()}`}
>
  {notification.priority} Priority
</span>
          <span>{notification.read ? 'Read' : 'Unread'}</span>
        </div>
      </div>
    ))
  )}
</div>
</div>
  
        <div className="org-notification-priority">
  <h2>Notification Priority Guide</h2>

  <div className="org-priority-list">
    <span className="org-priority-high">High Priority</span>
    <span className="org-priority-medium">Medium Priority</span>
    <span className="org-priority-low">Low Priority</span>
  </div>

  <p>
    Priority labels will be assigned to notifications received from the system.
  </p>
</div>
  
<div className="org-user-category-grid org-notification-category-grid">
{allNotificationCategories.map((category) => (
    <div
      className={`org-user-category ${
        selectedCategory === category.title
          ? 'org-notification-card-active'
          : ''
      }`}
      key={category.title}
      onClick={() => setSelectedCategory(category.title)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          setSelectedCategory(category.title)
        }
      }}
    >
      <span>{category.icon}</span>
      <h3>{category.title}</h3>
      <p>{category.description}</p>
    </div>
  ))}
</div>
{selectedCategory && (
  <div className="org-notification-selected-panel">
    <div>
      <h2>{selectedCategory}</h2>
      <span>NOTIFICATION STATUS</span>
    </div>

    <div className="org-notification-list">
      {filteredNotifications.length === 0 ? (
        <div className="org-notification-selected-empty">
          <span>📭</span>
          <h3>No Notifications Available</h3>
          <p>
            No notifications are available in this category.
          </p>
        </div>
      ) : (
        filteredNotifications.map((notification) => (
          <div
            className={`org-notification-item ${
              notification.read
                ? 'org-notification-read'
                : 'org-notification-unread'
            }`}
            key={notification.id}
          >
            <div>
              <h3>{notification.title}</h3>
              <p>{notification.message}</p>
              <span>{notification.category}</span>
              <small className="org-notification-time">
  Received: {new Date(notification.receivedAt).toLocaleString()}
</small>

{!notification.read && (
                <button
                  type="button"
                  onClick={() => {
                    setNotifications((previous) =>
                      previous.map((item) =>
                        item.id === notification.id
                          ? { ...item, read: true }
                          : item
                      )
                    )
                  }}
                >
                  Mark as Read
                </button>
              )}

<button
  type="button"
  onClick={() => {
    setNotifications((previous) =>
      previous.map((item) =>
        item.id === notification.id
          ? { ...item, archived: !item.archived }
          : item
      )
    )
  }}
>
  {notification.archived ? '↩ Unarchive' : '📦 Archive'}
</button>
            </div>

            <div>
            <span
  className={`org-priority-${notification.priority.toLowerCase()}`}
>
  {notification.priority} Priority
</span>
              <span>{notification.read ? 'Read' : 'Unread'}</span>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
)}
      </div>
    )
  }
  
  export default OrganisationNotifications
  