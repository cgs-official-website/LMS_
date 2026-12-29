
import { useEffect, useState } from 'react'
import { apiRequest } from '../../services/api.js'
import { Toast } from '../components/UI.jsx'

const roles = ['ORGANISATION_ADMIN', 'INSTRUCTOR', 'LEARNER']
const roleLabels = {
  ORGANISATION_ADMIN: 'Organisation Admin',
  INSTRUCTOR: 'Instructor',
  LEARNER: 'Learner',
}
const formatRole = (role) => roleLabels[role] || role.replaceAll('_', ' ')
const protectedRoles = ['STUDENT', 'TEACHER', 'SUPER_ADMIN']

function getUserRoles(user) {
  return (user.roles || []).map((item) => typeof item === 'string' ? item : item.role).filter(Boolean)
}

function isManagedUser(user) {
  const userRoles = getUserRoles(user)
  return userRoles.some((role) => roles.includes(role))
    && userRoles.every((role) => roles.includes(role))
    && !userRoles.some((role) => protectedRoles.includes(role))
}

function getOrganisationName(user) {
  const membershipNames = (user.memberships || [])
    .map((membership) => membership.organisation?.name)
    .filter(Boolean)

  return user.organisation?.name
    || user.organisationName
    || (typeof user.organisation === 'string' ? user.organisation : '')
    || membershipNames.join(', ')
}

function getOrganisationDisplay(user) {
  const organisationName = getOrganisationName(user)
  if (organisationName) return organisationName

  const userRoles = getUserRoles(user)
  if (userRoles.includes('ORGANISATION_ADMIN')) return 'Not assigned'
  if (userRoles.includes('INSTRUCTOR') || userRoles.includes('LEARNER')) return 'Not applicable'
  return 'Not returned by API'
}

function getAccountScope(user) {
  const organisationName = getOrganisationName(user)
  if (organisationName) return `Institutional · ${organisationName}`
  const userRoles = getUserRoles(user)
  if (userRoles.includes('ORGANISATION_ADMIN')) return 'Not assigned'
  if (userRoles.includes('INSTRUCTOR') || userRoles.includes('LEARNER')) return 'Not applicable'
  return 'Scope unavailable from user API'
}

function getUserStatus(user) {
  if (user.isActive === true) return 'Active'
  if (user.isActive === false) return 'Inactive'
  return 'Status unavailable from user API'
}

function UsersPage() {
  const [users, setUsers] = useState([])
  const [organisations, setOrganisations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [organisationFilter, setOrganisationFilter] = useState('All')
  const [selectedUser, setSelectedUser] = useState(null)
  const [deleteUser, setDeleteUser] = useState(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [form, setForm] = useState({ name: '', email: '' })
  const [showCreateAdmin, setShowCreateAdmin] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [roleToAssign, setRoleToAssign] = useState('LEARNER')
  const [adminForm, setAdminForm] = useState({ name: '', email: '', password: '', role: 'LEARNER', organisationId: '' })
  const [toast, setToast] = useState('')
  const [messageUser, setMessageUser] = useState(null)
  const [commData, setCommData] = useState(null)
  const [commLoading, setCommLoading] = useState(false)
  const [commError, setCommError] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newBody, setNewBody] = useState('')
  const [openThreadId, setOpenThreadId] = useState(null)
  const [threadReply, setThreadReply] = useState('')

  async function loadUsers() {
    try {
      setLoading(true)
      setError('')
      const data = await apiRequest('/users')
      setUsers(data.users || [])
    } catch (err) {
      setError(err.message || 'Unable to load users')
    } finally {
      setLoading(false)
    }
  }

  async function loadOrganisations() {
    try {
      const data = await apiRequest('/organisations')
      setOrganisations(data.organisations || [])
    } catch (err) {
      setError((previous) => previous || `Unable to load organisations for user filters: ${err.message || 'request failed'}`)
    }
  }

  useEffect(() => {
    loadUsers()
    loadOrganisations()
  }, [])

  function openUser(user) {
    setSelectedUser(user)
    setForm({ name: user.name, email: user.email })
    const assignedRoles = getUserRoles(user)
    setRoleToAssign(roles.find((role) => role !== 'ORGANISATION_ADMIN' && !assignedRoles.includes(role)) || 'LEARNER')
    setEditing(false)
  }

  async function handleUpdate(event) {
    event.preventDefault()
    if (!selectedUser || !isManagedUser(selectedUser)) return

    try {
      setSaving(true)
      setError('')

      const { user: updatedUser } = await apiRequest(`/users/${selectedUser.id}`, {
        method: 'PUT',
        body: JSON.stringify(form),
      })
      setSelectedUser((previous) => previous ? { ...previous, ...updatedUser } : previous)
      setUsers((previous) => previous.map((user) => user.id === selectedUser.id ? { ...user, ...updatedUser } : user))

      setEditing(false)
    } catch (err) {
      setError(err.message || 'Unable to update user')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteUser || !isManagedUser(deleteUser)) {
      setDeleteUser(null)
      return
    }

    try {
      setDeleting(true)
      setError('')

      await apiRequest(`/users/${deleteUser.id}`, {
        method: 'DELETE',
      })

      setDeleteUser(null)
      setSelectedUser(null)
      await loadUsers()
    } catch (err) {
      setError(err.message || 'Unable to delete user')
    } finally {
      setDeleting(false)
    }
  }

  function createAdmin(event) {
    event.preventDefault()
    submitNewUser()
  }

  async function submitNewUser() {
    const passwordValid = adminForm.password.length >= 8
    if (!adminForm.name.trim() || !adminForm.email.trim() || !adminForm.password || !adminForm.role) {
      setError('Name, email, password and role are required.')
      return
    }

    if (!passwordValid) {
      setError('Password must be at least 8 characters.')
      return
    }

    if (adminForm.role === 'ORGANISATION_ADMIN' && !adminForm.organisationId) {
      setError('Select an organisation for the Organisation Admin.')
      return
    }

    setError('')
    setToast('')

    try {
      setSaving(true)
      const requestBody = {
        name: adminForm.name.trim(),
        email: adminForm.email.trim(),
        password: adminForm.password,
        role: adminForm.role,
      }

      if (adminForm.role === 'ORGANISATION_ADMIN') {
        requestBody.organisationId = adminForm.organisationId
      }

      await apiRequest('/users', {
        method: 'POST',
        body: JSON.stringify(requestBody),
      })
      setToast(`${formatRole(adminForm.role)} user created successfully.`)
      setShowCreateAdmin(false)
      setAdminForm({ name: '', email: '', password: '', role: 'LEARNER', organisationId: '' })
      setShowPassword(false)
      await loadUsers()
    } catch (err) {
      setError(err.message || `Unable to create ${formatRole(adminForm.role).toLowerCase()} user.`)
    } finally {
      setSaving(false)
    }
  }

  const managedUsers = users.filter(isManagedUser)

  const filteredUsers = managedUsers.filter((user) => {
    const userRoles = getUserRoles(user)
    const organisationName = getOrganisationName(user)
    const searchText = `${user.name} ${user.email} ${userRoles.join(' ')} ${organisationName}`.toLowerCase()
    return searchText.includes(search.trim().toLowerCase())
      && (roleFilter === 'All' || userRoles.includes(roleFilter))
      && (organisationFilter === 'All'
        || (organisationFilter === 'No organisation data' && !organisationName)
        || organisationName === organisationFilter)
  })

  async function openMessages(user) {
    setMessageUser(user)
    setCommData(null)
    setCommError('')
    setOpenThreadId(null)
    setNewTitle('')
    setNewBody('')
    setCommLoading(true)
    try {
      const data = await apiRequest(`/super-admin/users/${user.id}/communication`)
      setCommData(data)
    } catch (err) {
      setCommError(err.message || 'Unable to load communication history')
    } finally {
      setCommLoading(false)
    }
  }

  async function refreshCommunication() {
    if (!messageUser) return
    try {
      const data = await apiRequest(`/super-admin/users/${messageUser.id}/communication`)
      setCommData(data)
    } catch (err) {
      setCommError(err.message || 'Unable to refresh communication history')
    }
  }

  async function sendUserMessage(event) {
    event.preventDefault()
    if (!messageUser || !newTitle.trim() || !newBody.trim()) return
    try {
      setSaving(true)
      setCommError('')
      await apiRequest('/super-admin/notifications', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle.trim(),
          message: newBody.trim(),
          category: 'SUPPORT',
          targetType: 'USER',
          userId: messageUser.id,
        }),
      })
      setNewTitle('')
      setNewBody('')
      setToast(`Message sent to ${messageUser.name}.`)
      await refreshCommunication()
    } catch (err) {
      setCommError(err.message || 'Unable to send message')
    } finally {
      setSaving(false)
    }
  }

  async function sendThreadReply(event, notificationId) {
    event.preventDefault()
    if (!threadReply.trim()) return
    try {
      setSaving(true)
      setCommError('')
      await apiRequest(`/notifications/${notificationId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ message: threadReply.trim() }),
      })
      setThreadReply('')
      setToast('Reply sent.')
      await refreshCommunication()
    } catch (err) {
      setCommError(err.message || 'Unable to send reply')
    } finally {
      setSaving(false)
    }
  }

  const awaitingAdminReply = (notification) => {
    const replies = notification.replies || []
    if (!replies.length) return false
    return replies[replies.length - 1].sender?.id === messageUser?.id
  }

  async function assignRole() {
    if (!selectedUser || !isManagedUser(selectedUser) || !roleToAssign) return
    if (roleToAssign === 'ORGANISATION_ADMIN') {
      setError('Organisation Admin role assignment is pending because the API cannot assign an organisation membership.')
      return
    }

    try {
      setSaving(true)
      setError('')
      await apiRequest('/roles/assign', {
        method: 'POST',
        body: JSON.stringify({ userId: selectedUser.id, role: roleToAssign }),
      })
      const updatedRoles = getUserRoles(selectedUser).includes(roleToAssign)
        ? selectedUser.roles
        : [...(selectedUser.roles || []), { role: roleToAssign }]
      const updatedUser = { ...selectedUser, roles: updatedRoles }
      setSelectedUser(updatedUser)
      setUsers((previous) => previous.map((user) => user.id === updatedUser.id ? updatedUser : user))
    } catch (err) {
      setError(err.message || 'Unable to assign role')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="sa-dashboard">
      <Toast message={toast} onClose={() => setToast('')} />
      <div className="sa-page-heading">
        <div>
          <p className="sa-eyebrow">PLATFORM MANAGEMENT</p>
          <h1>User Management</h1>
          <p>Manage Organisation Admins, independent Instructors and Individual Learners. Organisation records remain in Organisation Management.</p>
        </div>
        <div className="sa-page-heading-actions">
          <span className="sa-status">{managedUsers.length} Managed Users</span>
          <button type="button" className="sa-primary-button" onClick={() => setShowCreateAdmin(true)}>+ Create User</button>
        </div>
      </div>

      <section className="sa-dashboard-section">
        <div className="sa-table-heading">
          <h2>All Platform Users</h2>
          <div className="sa-toolbar-controls">
            <label className="sa-search-control">
              <span>Search</span>
              <input
                type="search"
                placeholder="Search name, email or organisation..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <label className="sa-filter-control">
              <span>Role</span>
              <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
                <option>All</option>
                {roles.map((role) => <option key={role} value={role}>{formatRole(role)}</option>)}
              </select>
            </label>
            <label className="sa-filter-control">
              <span>Organisation</span>
              <select value={organisationFilter} onChange={(event) => setOrganisationFilter(event.target.value)}>
                <option>All</option>
                {organisations.map((organisation) => <option key={organisation.id} value={organisation.name}>{organisation.name}</option>)}
                <option>No organisation data</option>
              </select>
            </label>
          </div>
        </div>

        {error && <p role="alert">{error}</p>}
        <p className="sa-demo-note">Organisation memberships are shown when assigned. Account activation/deactivation is pending backend support. Student, Teacher and Super Admin records are excluded from this module and are not modified.</p>

        {loading ? (
          <p>Loading users...</p>
        ) : (
          <div className="sa-table-wrapper">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Account Scope</th>
                  <th>Organisation</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td><strong>{user.name}</strong></td>
                    <td>{user.email}</td>
                    <td>
                      {getUserRoles(user).map(formatRole).join(', ') || 'No role assigned'}
                    </td>
                    <td>{getAccountScope(user)}</td>
                    <td>{getOrganisationDisplay(user)}</td>
                    <td>
                      <span className={`sa-org-status sa-org-status--${user.isActive === true ? 'active' : user.isActive === false ? 'inactive' : 'pending'}`}>
                        {getUserStatus(user)}
                      </span>
                    </td>
                    <td>
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Not returned'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="sa-view-button"
                        onClick={() => openUser(user)}
                      >
                        View
                      </button>{' '}
                      <button
                        type="button"
                        className="sa-view-button"
                        onClick={() => openMessages(user)}
                      >
                        Message
                      </button>{' '}
                      <button
                        type="button"
                        className="sa-view-button"
                        onClick={() => setDeleteUser(user)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan="8">No users found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showCreateAdmin && (
        <div className="sa-modal-overlay">
          <div className="sa-org-modal" role="dialog" aria-modal="true" aria-labelledby="create-admin-title">
            <div className="sa-org-modal-header">
              <div>
                <p className="sa-eyebrow">USER ACCOUNT</p>
                <h2 id="create-admin-title">Create User</h2>
                <p>{adminForm.role === 'ORGANISATION_ADMIN'
                  ? 'Creates an Organisation Admin account and attaches it to the selected organisation.'
                  : adminForm.role === 'INSTRUCTOR'
                    ? 'Creates an independent Instructor account.'
                    : 'Creates an Individual Learner account.'}</p>
              </div>
              <button type="button" className="sa-modal-close" onClick={() => setShowCreateAdmin(false)} aria-label="Close">×</button>
            </div>
            {error && <p className="sa-form-error" role="alert">{error}</p>}
            <form className="sa-org-form" onSubmit={createAdmin}>
              <label>
                Full Name *
                <input
                  value={adminForm.name}
                  onChange={(event) => setAdminForm((previous) => ({ ...previous, name: event.target.value }))}
                  required
                  placeholder="Enter full name"
                />
              </label>
              <label>
                Email Address *
                <input
                  type="email"
                  value={adminForm.email}
                  onChange={(event) => setAdminForm((previous) => ({ ...previous, email: event.target.value }))}
                  required
                  placeholder="user@example.com"
                />
              </label>
              <label>
                Password *
                <div className="sa-password-control">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={adminForm.password}
                    onChange={(event) => setAdminForm((previous) => ({ ...previous, password: event.target.value }))}
                    required
                    minLength={8}
                    placeholder="Minimum 8 characters"
                  />
                  <button type="button" onClick={() => setShowPassword((visible) => !visible)}>
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </label>
              <label>
                Role *
                <select
                  value={adminForm.role}
                  onChange={(event) => {
                    setError('')
                    setAdminForm((previous) => ({
                      ...previous,
                      role: event.target.value,
                      organisationId: event.target.value === 'ORGANISATION_ADMIN' ? previous.organisationId : '',
                    }))
                  }}
                >
                  {roles.map((role) => <option key={role} value={role}>{formatRole(role)}</option>)}
                </select>
              </label>
              {adminForm.role === 'ORGANISATION_ADMIN' && (
                <label>
                  Organisation *
                  <select
                    value={adminForm.organisationId}
                    onChange={(event) => setAdminForm((previous) => ({ ...previous, organisationId: event.target.value }))}
                    required
                  >
                    <option value="" disabled>
                      {organisations.length ? 'Select an organisation' : 'No organisations available'}
                    </option>
                    {organisations.map((organisation) => (
                      <option key={organisation.id} value={organisation.id}>{organisation.name}</option>
                    ))}
                  </select>
                </label>
              )}
              <div className="sa-org-modal-actions">
                <button type="button" className="sa-modal-cancel" onClick={() => setShowCreateAdmin(false)}>Cancel</button>
                <button type="submit" className="sa-primary-button" disabled={saving}>
                  {saving ? 'Creating...' : `Create ${formatRole(adminForm.role)}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View and Edit User Modal */}
      {selectedUser && (
        <div className="sa-modal-overlay">
          <div
            className="sa-org-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-modal-title"
          >
            <div className="sa-org-modal-header">
              <div>
                <p className="sa-eyebrow">USER MANAGEMENT</p>
                <h2 id="user-modal-title">
                  {editing ? 'Edit User' : 'User Details'}
                </h2>
                <p>Manage platform user information.</p>
              </div>

              <button
                type="button"
                className="sa-modal-close"
                onClick={() => {
                  setSelectedUser(null)
                  setEditing(false)
                }}
                disabled={saving}
              >
                ×
              </button>
            </div>

            {error && <p className="sa-form-error" role="alert">{error}</p>}

            {editing ? (
              <form className="sa-org-form" onSubmit={handleUpdate}>
                <label>
                  Full Name
                  <input
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                    required
                  />
                </label>

                <label>
                  Email Address
                  <input
                    type="email"
                    value={form.email}
                    onChange={(event) =>
                      setForm({ ...form, email: event.target.value })
                    }
                    required
                  />
                </label>

                <div className="sa-org-modal-actions">
                  <button
                    type="button"
                    className="sa-modal-cancel"
                    onClick={() => {
                      setForm({
                        name: selectedUser.name,
                        email: selectedUser.email,
                      })
                      setEditing(false)
                    }}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    className="sa-primary-button"
                    type="submit"
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="sa-org-form">
                <div>
                  <strong>Name</strong>
                  <p>{selectedUser.name}</p>
                </div>

                <div>
                  <strong>Email</strong>
                  <p>{selectedUser.email}</p>
                </div>

                <div>
                  <strong>Roles</strong>
                  <p>
                    {getUserRoles(selectedUser).map(formatRole).join(', ') || 'No role assigned'}
                  </p>
                </div>

                <div>
                  <strong>Status</strong>
                  <p>{getUserStatus(selectedUser)}</p>
                </div>
                <div>
                  <strong>Organisation</strong>
                  <p>{getOrganisationDisplay(selectedUser)}</p>
                </div>
                <div>
                  <strong>Account scope</strong>
                  <p>{getAccountScope(selectedUser)}</p>
                </div>
                <div className="sa-user-role-assignment">
                  <strong>Assign an existing role</strong>
                  <div className="sa-user-role-controls">
                    <select value={roleToAssign} onChange={(event) => setRoleToAssign(event.target.value)} aria-label="Role to assign">
                      {roles.map((role) => <option key={role} value={role} disabled={role === 'ORGANISATION_ADMIN'}>
                        {formatRole(role)}{role === 'ORGANISATION_ADMIN' ? ' · organisation assignment pending' : ''}
                      </option>)}
                    </select>
                    <button
                      type="button"
                      className="sa-modal-cancel"
                      onClick={assignRole}
                      disabled={saving || roleToAssign === 'ORGANISATION_ADMIN' || getUserRoles(selectedUser).includes(roleToAssign)}
                    >
                      {saving ? 'Assigning...' : 'Assign Role'}
                    </button>
                  </div>
                  <small>The existing API assigns global roles. Organisation-scoped Admin assignment is pending membership API support.</small>
                </div>

                <div className="sa-org-modal-actions">
                  <button
                    type="button"
                    className="sa-modal-cancel"
                    onClick={() => setSelectedUser(null)}
                  >
                    Close
                  </button>

                  <button
                    type="button"
                    className="sa-primary-button"
                    onClick={() => setEditing(true)}
                  >
                    Edit User
                  </button>
                  <button type="button" className="sa-modal-cancel" disabled title="The backend has no activation/deactivation endpoint">
                    Activation Pending
                  </button>
                </div>
                <small className="sa-form-field-full">Account activation/deactivation is pending backend support. The status shown above is read-only.</small>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {deleteUser && (
        <div className="sa-modal-overlay">
          <div
            className="sa-org-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
          >
            <div className="sa-org-modal-header">
              <div>
                <p className="sa-eyebrow">USER MANAGEMENT</p>
                <h2 id="delete-modal-title">Delete User?</h2>
                <p>
                  Are you sure you want to delete{' '}
                  <strong>{deleteUser.name}</strong>?
                </p>
                <p>This action cannot be undone.</p>
              </div>
            </div>
            {error && <p className="sa-form-error" role="alert">{error}</p>}

            <div className="sa-org-modal-actions">
              <button
                type="button"
                className="sa-modal-cancel"
                onClick={() => setDeleteUser(null)}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                type="button"
                className="sa-primary-button"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Direct message + conversation history modal */}
      {messageUser && (
        <div className="sa-modal-overlay">
          <div className="sa-org-modal sa-message-modal" role="dialog" aria-modal="true" aria-labelledby="message-modal-title">
            <div className="sa-org-modal-header">
              <div>
                <p className="sa-eyebrow">DIRECT MESSAGE</p>
                <h2 id="message-modal-title">{messageUser.name}</h2>
                <p>{messageUser.email} · {getUserRoles(messageUser).map(formatRole).join(', ') || 'No role'} · {getOrganisationDisplay(messageUser)}</p>
              </div>
              <button type="button" className="sa-modal-close" onClick={() => setMessageUser(null)} aria-label="Close">×</button>
            </div>

            {commError && <p className="sa-form-error" role="alert">{commError}</p>}
            {commLoading && <p>Loading conversation history...</p>}

            {!commLoading && commData && (
              <>
                <form className="sa-org-form" onSubmit={sendUserMessage}>
                  <label>
                    New message title
                    <input
                      value={newTitle}
                      onChange={(event) => setNewTitle(event.target.value)}
                      required
                      maxLength={100}
                      placeholder="e.g. Update about your enrolment"
                    />
                  </label>
                  <label>
                    Message
                    <textarea
                      rows={3}
                      value={newBody}
                      onChange={(event) => setNewBody(event.target.value)}
                      required
                      maxLength={2000}
                      placeholder="Write a message to this user..."
                    />
                  </label>
                  <div className="sa-org-modal-actions">
                    <button type="submit" className="sa-primary-button" disabled={saving || !newTitle.trim() || !newBody.trim()}>
                      {saving ? 'Sending...' : 'Send Message'}
                    </button>
                  </div>
                </form>

                <h3 className="sa-message-history-heading">Conversation history</h3>
                {(commData.notifications || []).length === 0 && <p>No previous messages with this user.</p>}
                <div className="sa-message-threads">
                  {(commData.notifications || []).map((notification) => {
                    const open = openThreadId === notification.id
                    return (
                      <article key={notification.id} className="sa-message-thread">
                        <button
                          type="button"
                          className="sa-message-thread-toggle"
                          onClick={() => { setOpenThreadId(open ? null : notification.id); setThreadReply('') }}
                        >
                          <strong>{notification.title}</strong>
                          <span>
                            {awaitingAdminReply(notification) && <em className="sa-message-awaiting">Awaiting your reply</em>}
                            {(notification.replies?.length || 0)} repl{(notification.replies?.length || 0) === 1 ? 'y' : 'ies'} ·{' '}
                            {new Date(notification.createdAt).toLocaleDateString()}
                          </span>
                        </button>
                        {open && (
                          <div className="sa-message-thread-body">
                            <p className="sa-message-thread-original">{notification.message}</p>
                            {(notification.replies || []).map((replyItem) => (
                              <p key={replyItem.id} className="sa-message-thread-reply">
                                <strong>{replyItem.sender?.name || 'User'}:</strong> {replyItem.message}
                                <time>{new Date(replyItem.createdAt).toLocaleString()}</time>
                              </p>
                            ))}
                            <form className="sa-message-reply-form" onSubmit={(event) => sendThreadReply(event, notification.id)}>
                              <input
                                value={open ? threadReply : ''}
                                onChange={(event) => setThreadReply(event.target.value)}
                                required
                                maxLength={2000}
                                placeholder="Reply to this conversation..."
                              />
                              <button type="submit" className="sa-primary-button" disabled={saving || !threadReply.trim()}>
                                {saving ? 'Sending...' : 'Reply'}
                              </button>
                            </form>
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default UsersPage
