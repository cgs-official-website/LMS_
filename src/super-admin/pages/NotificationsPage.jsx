import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { EmptyState, Modal, PageHeader, Toast } from '../components/UI.jsx'
import { NOTIFICATION_CATEGORIES } from '../data/notifications.js'
import { apiRequest } from '../../services/api.js'

const dateTime = (value) => new Date(value).toLocaleString()

export default function NotificationsPage() {
  const {
    notifications,
    notificationLoading,
    notificationError,
    notificationActionLoading,
    currentUserId,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useOutletContext()
  const [organisations, setOrganisations] = useState([])
  const [organisationsLoading, setOrganisationsLoading] = useState(true)
  const [organisationsError, setOrganisationsError] = useState('')
  const [targetType, setTargetType] = useState('ALL_ORGANISATIONS')
  const [organisationId, setOrganisationId] = useState('')
  const [targetRole, setTargetRole] = useState('ORGANISATION_ADMIN')
  const [category, setCategory] = useState(NOTIFICATION_CATEGORIES[0])
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [reply, setReply] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  async function loadOrganisations(showLoading = false) {
    if (showLoading) {
      setOrganisationsLoading(true)
      setOrganisationsError('')
    }
    try {
      const organisationData = await apiRequest('/organisations')
      const records = Array.isArray(organisationData) ? organisationData : organisationData.organisations
      if (!Array.isArray(records)) throw new Error('The organisations response was invalid.')
      setOrganisations(records)
    } catch (requestError) {
      setOrganisationsError(requestError.message || 'Unable to load organisations.')
    } finally {
      setOrganisationsLoading(false)
    }
  }

  useEffect(() => { loadOrganisations() }, [])

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return notifications.filter((item) => `${item.title} ${item.message} ${item.category} ${item.organisation?.name || ''} ${item.createdBy?.name || ''}`.toLowerCase().includes(term))
  }, [notifications, search])
  const unreadCount = notifications.filter((item) =>
    item.recipients?.some((recipient) => recipient.userId === currentUserId && !recipient.readAt)
  ).length
  const loading = notificationLoading || organisationsLoading
  const selectedNotification = notifications.find((item) => item.id === selected?.id) || selected

  async function sendAnnouncement(event) {
    event.preventDefault()
    try {
      setSaving(true)
      setError('')
      await apiRequest('/super-admin/notifications', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          category,
          targetType,
          ...(targetType === 'ORGANISATION' ? { organisationId } : {}),
          ...(targetType === 'ROLE' ? { targetRole } : {}),
        }),
      })
      setTitle('')
      setMessage('')
      setToast('Announcement saved for in-app delivery')
      await refreshNotifications()
    } catch (requestError) {
      setError(requestError.message || 'Unable to send announcement')
    } finally {
      setSaving(false)
    }
  }

  async function sendReply(event) {
    event.preventDefault()
    if (!selected || !reply.trim()) return
    try {
      setSaving(true)
      setError('')
      await apiRequest(`/notifications/${selected.id}/replies`, {
        method: 'POST',
        body: JSON.stringify({ message: reply.trim() }),
      })
      setReply('')
      setToast('Reply saved')
      const updatedNotifications = await refreshNotifications()
      if (updatedNotifications) {
        setSelected((previous) => previous ? updatedNotifications.find((item) => item.id === previous.id) || previous : null)
      }
    } catch (requestError) {
      setError(requestError.message || 'Unable to send notification reply')
    } finally {
      setSaving(false)
    }
  }

  const recipientLabel = (item) => {
    if (item.targetType === 'ORGANISATION') return item.organisation?.name || 'Selected organisation'
    if (item.targetType === 'ROLE') return item.targetRole?.replaceAll('_', ' ') || 'Selected role'
    return item.targetType?.replaceAll('_', ' ') || 'Recipient group'
  }

  return (
    <div className="sa-dashboard">
      <PageHeader eyebrow="BUSINESS & PLATFORM COMMUNICATIONS" title="Notification Centre" description="Create persistent in-app announcements and manage notification conversations." status={loading ? 'Loading' : notificationError || organisationsError || error ? 'Connection Error' : 'Live Data'} />
      {notificationError && <p className="sa-form-error" role="alert">{notificationError} <button type="button" className="sa-text-button" onClick={() => refreshNotifications()}>Try again</button></p>}
      {organisationsError && <p className="sa-form-error" role="alert">{organisationsError} <button type="button" className="sa-text-button" onClick={() => loadOrganisations(true)}>Try again</button></p>}
      {error && <p className="sa-form-error" role="alert">{error}</p>}
      <div className="sa-notifications-layout">
        <section className="sa-dashboard-section sa-notification-inbox">
          <div className="sa-notification-section-heading">
            <div><h2>Platform announcements</h2><p>{notifications.length} database records</p></div>
            {unreadCount > 0 && <button type="button" className="sa-text-button" disabled={notificationActionLoading} onClick={markAllNotificationsRead}>{notificationActionLoading ? 'Marking...' : 'Mark all read'}</button>}
          </div>
          <label className="sa-search-control"><span>Search notifications</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, message or recipient..." /></label>
          <div className="sa-notification-list">
            {visible.map((item) => {
              const recipient = item.recipients?.find((entry) => entry.userId === currentUserId)
              return (
                <article className="sa-notification-card" key={item.id}>
                  <div className="sa-notification-card-heading"><div className="sa-notification-card-title"><h3>{item.title}</h3></div><span className="sa-notification-read-state">{item.recipients?.length || 0} recipients · {recipient ? recipient.readAt ? 'Read' : 'Unread' : 'Not a recipient'}</span></div>
                  <span className="sa-notification-category">{item.category}</span>
                  <p className="sa-notification-card-message">{item.message}</p>
                  <div className="sa-notification-card-footer"><div><strong>To: {recipientLabel(item)}</strong><span>By {item.createdBy?.name || 'Super Admin'}</span></div><time>{dateTime(item.createdAt)}</time></div>
                  <div className="sa-notification-card-actions">
                    {recipient && !recipient.readAt && <button type="button" className="sa-text-button" disabled={notificationActionLoading} onClick={() => markNotificationRead(item.id)}>Mark as read</button>}
                    <button type="button" className="sa-view-button" onClick={() => { setSelected(item); setReply('') }}>View conversation ({item.replies?.length || 0})</button>
                  </div>
                </article>
              )
            })}
            {notificationLoading && <p className="sa-notification-empty">Loading notifications...</p>}
            {!notificationLoading && !notificationError && !visible.length && <EmptyState title="No notifications found" description="Persisted notifications will appear here." />}
          </div>
        </section>
        <section className="sa-dashboard-section sa-send-notification">
          <div className="sa-notification-section-heading"><div><h2>Send an announcement</h2><p>Recipients are resolved and saved by the backend.</p></div></div>
          <form className="sa-notification-form" onSubmit={sendAnnouncement}>
            <label>Recipients<select value={targetType} onChange={(event) => setTargetType(event.target.value)}><option value="ALL_ORGANISATIONS">All organisations</option><option value="ALL_USERS">All active users</option><option value="ORGANISATION">One organisation</option><option value="ROLE">Role</option></select></label>
            {targetType === 'ORGANISATION' && <label>Organisation<select required value={organisationId} onChange={(event) => setOrganisationId(event.target.value)}><option value="">Select an organisation</option>{organisations.map((organisation) => <option key={organisation.id} value={organisation.id}>{organisation.name}</option>)}</select>{organisationsLoading && <small>Loading organisations...</small>}</label>}
            {targetType === 'ROLE' && <label>Role<select value={targetRole} onChange={(event) => setTargetRole(event.target.value)}>{['ORGANISATION_ADMIN', 'LEARNER', 'INSTRUCTOR', 'STUDENT', 'TEACHER'].map((role) => <option key={role} value={role}>{role.replaceAll('_', ' ')}</option>)}</select></label>}
            <label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}>{NOTIFICATION_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Title<input required maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
            <label>Message<textarea required maxLength={2000} rows={6} value={message} onChange={(event) => setMessage(event.target.value)} /></label>
            <button type="submit" className="sa-primary-button" disabled={saving}>{saving ? 'Saving...' : 'Send Announcement'}</button>
          </form>
        </section>
      </div>
      <Modal open={Boolean(selectedNotification)} title={selectedNotification?.title || 'Notification conversation'} eyebrow="IN-APP NOTIFICATION" onClose={() => setSelected(null)} size="wide">
        {selectedNotification && <div className="sa-notification-conversation">
          <div className="sa-notification-thread">
            <article className="sa-notification-message sa-notification-message--admin"><div className="sa-notification-message-meta"><strong>{selectedNotification.createdBy?.name || 'Super Admin'}</strong><time>{dateTime(selectedNotification.createdAt)}</time></div><p>{selectedNotification.message}</p></article>
            {(selectedNotification.replies || []).map((item) => <article className="sa-notification-message" key={item.id}><div className="sa-notification-message-meta"><strong>{item.sender?.name || 'User'}</strong><time>{dateTime(item.createdAt)}</time></div><p>{item.message}</p></article>)}
          </div>
          <form className="sa-notification-form sa-notification-reply-form" onSubmit={sendReply}>
            <label>Reply<textarea required rows={4} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Reply to this notification conversation..." /></label>
            <button type="submit" className="sa-primary-button" disabled={saving || !reply.trim()}>{saving ? 'Sending...' : 'Send Reply'}</button>
          </form>
        </div>}
      </Modal>
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
