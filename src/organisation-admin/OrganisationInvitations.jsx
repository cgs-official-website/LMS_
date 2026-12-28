import { useState } from 'react'
function OrganisationInvitations() {
  const [selectedCategory, setSelectedCategory] = useState('Invite Students')
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [inviteName, setInviteName] = useState('')
const [inviteEmail, setInviteEmail] = useState('')
const [inviteRole, setInviteRole] = useState('Student')
const [inviteMessage, setInviteMessage] = useState('')
const [invitations, setInvitations] = useState([])
const [registrationLinks, setRegistrationLinks] = useState({
  TEACHER: null,
  STUDENT: null,
})

const [linkLoading, setLinkLoading] = useState('')
const [linkError, setLinkError] = useState('')
const [linkMessage, setLinkMessage] = useState('')
const [registrationLinkHistory, setRegistrationLinkHistory] = useState([])
const [historyLoading, setHistoryLoading] = useState(false)
async function generateRegistrationLink(role) {
  setLinkLoading(role)
  setLinkError('')
  setLinkMessage('')

  try {
    const token = localStorage.getItem('nexoraToken')

    if (!token) {
      throw new Error(
        'Please log in with an Organisation Admin account to generate links.'
      )
    }

    const response = await fetch(
      'http://localhost:5000/api/organisation-registration/links',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to generate registration link.')
    }

    setRegistrationLinks((previous) => ({
      ...previous,
      [role]: data.registrationLink,
    }))

    setLinkMessage(`${role} registration link generated successfully!`)
  } catch (error) {
    setLinkError(error.message)
  } finally {
    setLinkLoading('')
  }
}
async function fetchRegistrationLinkHistory() {
  setHistoryLoading(true)
  setLinkError('')

  try {
    const token = localStorage.getItem('nexoraToken')

    if (!token) {
      throw new Error(
        'Please log in with an Organisation Admin account to view link history.'
      )
    }

    const response = await fetch(
      'http://localhost:5000/api/organisation-registration/links',
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.message || 'Unable to load registration link history.'
      )
    }

    setRegistrationLinkHistory(data.registrationLinks || [])
  } catch (error) {
    setLinkError(error.message)
  } finally {
    setHistoryLoading(false)
  }
}
async function revokeRegistrationLink(id) {
  const confirmed = window.confirm(
    'Are you sure you want to revoke this registration link?'
  )

  if (!confirmed) return

  setLinkError('')
  setLinkMessage('')

  try {
    const token = localStorage.getItem('nexoraToken')

    if (!token) {
      throw new Error('Please log in as an Organisation Admin.')
    }

    const response = await fetch(
      `http://localhost:5000/api/organisation-registration/links/${id}/revoke`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to revoke registration link.')
    }

    setLinkMessage('Registration link revoked successfully!')

    await fetchRegistrationLinkHistory()
  } catch (error) {
    setLinkError(error.message)
  }
}
async function copyRegistrationLink(url) {
  try {
    await navigator.clipboard.writeText(url)
    setLinkMessage('Registration link copied successfully!')
    setLinkError('')
  } catch {
    setLinkError('Unable to copy the link. Please copy it manually.')
  }
}

function shareOnWhatsApp(role, url) {
  const message = `Join our organisation on NEXORA as a ${role.toLowerCase()}. Register using this link: ${url}`

  window.open(
    `https://wa.me/?text=${encodeURIComponent(message)}`,
    '_blank'
  )
}
    const invitationCategories = [
      {
        title: 'Invite Students',
        icon: '🎓',
        description: 'Invite students to join your organisation.',
      },
      {
        title: 'Invite Teachers',
        icon: '👩‍🏫',
        description: 'Invite teachers and faculty members.',
      },
      {
        title: 'Invite Instructors',
        icon: '📚',
        description: 'Invite instructors to your learning workspace.',
      },
      {
        title: 'Invite Employees',
        icon: '👥',
        description: 'Invite organisation employees.',
      },
    ]
    const filteredInvitations = invitations.filter((invitation) => {
      const matchesSearch =
        invitation.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invitation.email.toLowerCase().includes(searchTerm.toLowerCase())
    
      const matchesStatus =
        statusFilter === 'All' || invitation.status === statusFilter
    
      return matchesSearch && matchesStatus
    })
  
    return (
      <div className="org-dashboard">
        <div className="org-dashboard-section">
  <h2>Reusable Registration Links</h2>
  <p>
    Generate one registration link and share it with your teachers
    or students through WhatsApp.
  </p>

  <div className="org-invitation-summary">
    {['TEACHER', 'STUDENT'].map((role) => (
      <div className="org-invitation-summary-card org-registration-link-card" key={role}>
        <h3>{role === 'TEACHER' ? '👩‍🏫 Teacher Link' : '🎓 Student Link'}</h3>

        <p>
          {role === 'TEACHER'
            ? 'Share with your teachers and faculty.'
            : 'Share with your students.'}
        </p>

        <button
          type="button"
          onClick={() => generateRegistrationLink(role)}
          disabled={linkLoading === role}
        >
          {linkLoading === role ? 'Generating...' : 'Generate Link'}
        </button>

        {registrationLinks[role] && (
          <>
            <input
              type="text"
              readOnly
              value={registrationLinks[role].url}
            />

            <p>
              Expires: {new Date(
                registrationLinks[role].expiresAt
              ).toLocaleString()}
            </p>

            <button
              type="button"
              onClick={() =>
                copyRegistrationLink(registrationLinks[role].url)
              }
            >
              Copy Link
            </button>

            <button
              type="button"
              onClick={() =>
                shareOnWhatsApp(role, registrationLinks[role].url)
              }
            >
              Share on WhatsApp
            </button>
          </>
        )}
      </div>
    ))}
  </div>

  {linkError && <p role="alert">{linkError}</p>}
  {linkMessage && <p role="status">{linkMessage}</p>}
</div>
<div className="org-dashboard-section">
  <h2>Registration Link History</h2>

  <p>
    Track generated Teacher and Student registration links,
    their expiry dates and current status.
  </p>

  <button
  type="button"
  className="org-registration-history-button"
  onClick={fetchRegistrationLinkHistory}
  disabled={historyLoading}
>
  {historyLoading ? 'Loading History...' : 'View Registration History'}
</button>

  {registrationLinkHistory.length === 0 && !historyLoading && (
    <p className="org-invitation-empty">
      No registration link history loaded yet.
    </p>
  )}

  <div className="org-invitation-history-list">
    {registrationLinkHistory.map((link) => {
      const status = link.status

      return (
        <div
          className="org-invitation-history-item"
          key={link.id}
        >
          <div>
            <h3>
              {link.role === 'TEACHER'
                ? '👩‍🏫 Teacher Registration Link'
                : '🎓 Student Registration Link'}
            </h3>

            <p>
              Created: {new Date(link.createdAt).toLocaleString()}
            </p>

            <p>
              Expires: {new Date(link.expiresAt).toLocaleString()}
            </p>
          </div>

          <div>
            <span>{status}</span>

            {status === 'ACTIVE' && (
              <button
                type="button"
                onClick={() => revokeRegistrationLink(link.id)}
              >
                Revoke Link
              </button>
            )}
          </div>
        </div>
      )
    })}
  </div>
</div>
        <div className="org-dashboard-heading">
          <div>
            <p className="org-login-label">MEMBER ACCESS</p>
            <h1>Invitation Management</h1>
            <p>Invite and manage organisation members.</p>
          </div>
        </div>
  
        <div className="org-user-management-card">
          <h2>Invite Members</h2>
          <p>
            Choose a member category to prepare invitations.
          </p>
        </div>
  
        <div className="org-user-category-grid">
          {invitationCategories.map((category) => (
            <div
            className={`org-user-category ${
              selectedCategory === category.title ? 'org-invitation-card-active' : ''
            }`}
            key={category.title}
            onClick={() => {
              setSelectedCategory(category.title)
              setInviteRole(
                category.title === 'Invite Students' ? 'Student' :
                category.title === 'Invite Teachers' ? 'Teacher' :
                category.title === 'Invite Instructors' ? 'Instructor' : 'Employee'
              )
            }}
            role="button"
            tabIndex={0}
          >
              <span>{category.icon}</span>
              <h3>{category.title}</h3>
              <p>{category.description}</p>
            </div>
          ))}
        </div>
        <div className="org-invitation-form-card">
  <h2>{selectedCategory}</h2>
  <p>Enter the member details to prepare an invitation.</p>

  <div className="org-invitation-form">
    <div className="org-invitation-field">
      <label>Full Name</label>
      <input
        type="text"
        placeholder="Enter full name"
        value={inviteName}
        onChange={(e) => setInviteName(e.target.value)}
      />
    </div>

    <div className="org-invitation-field">
      <label>Email Address</label>
      <input
        type="email"
        placeholder="Enter email address"
        value={inviteEmail}
        onChange={(e) => setInviteEmail(e.target.value)}
      />
    </div>

    <div className="org-invitation-field">
      <label>Member Role</label>
      <select
        value={inviteRole}
        onChange={(e) => setInviteRole(e.target.value)}
      >
        <option value="Student">Student</option>
        <option value="Teacher">Teacher</option>
        <option value="Instructor">Instructor</option>
        <option value="Employee">Employee</option>
      </select>
    </div>

    <div className="org-invitation-field">
      <label>Personal Message (Optional)</label>
      <textarea
        placeholder="Write a short invitation message"
        value={inviteMessage}
        onChange={(e) => setInviteMessage(e.target.value)}
      />
    </div>
  </div>
</div>
<div className="org-invitation-submit-area">
  <button
    type="button"
    onClick={() => {
      if (!inviteName.trim() || !inviteEmail.trim()) {
        alert('Please enter the member name and email address.')
        return
      }

      setInvitations([
        ...invitations,
        {
          id: Date.now(),
          name: inviteName,
          email: inviteEmail,
          role: inviteRole,
          message: inviteMessage,
          status: 'Pending',
          date: new Date().toLocaleDateString(),
        },
      ])

      setInviteName('')
      setInviteEmail('')
      setInviteMessage('')
    }}
  >
    Send Invitation
  </button>
</div>
<div className="org-invitation-summary">
  <div className="org-invitation-summary-card">
    <span>Total Invitations</span>
    <strong>{invitations.length}</strong>
  </div>

  <div className="org-invitation-summary-card">
    <span>Pending Invitations</span>
    <strong>
      {invitations.filter((item) => item.status === 'Pending').length}
    </strong>
  </div>

  <div className="org-invitation-summary-card">
    <span>Accepted Invitations</span>
    <strong>
      {invitations.filter((item) => item.status === 'Accepted').length}
    </strong>
  </div>
</div>
  
        <div className="org-dashboard-section">
          <h2>Invitation History</h2>
          <div className="org-invitation-filters">
  <input
    type="text"
    placeholder="Search by name or email..."
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
  />

  <select
    value={statusFilter}
    onChange={(e) => setStatusFilter(e.target.value)}
  >
    <option value="All">All Statuses</option>
    <option value="Pending">Pending</option>
    <option value="Accepted">Accepted</option>
    <option value="Expired">Expired</option>
    <option value="Cancelled">Cancelled</option>
  </select>
</div>
{invitations.length === 0 ? (
  <p className="org-invitation-empty">
    No invitations have been created yet.
  </p>
) : (
  <div className="org-invitation-history-list">
    {filteredInvitations.length === 0 ? (
      <p className="org-invitation-empty">
        No invitations match your search or selected filter.
      </p>
    ) : (
      filteredInvitations.map((invitation) => (
        <div className="org-invitation-history-item" key={invitation.id}>
          <div>
            <h3>{invitation.name}</h3>
            <p>{invitation.email}</p>
            <span>{invitation.role}</span>
          </div>

          <div>
            <span>{invitation.status}</span>
            <p>{invitation.date}</p>

            {invitation.status === 'Pending' && (
              <button
                type="button"
                onClick={() => {
                  setInvitations((previous) =>
                    previous.map((item) =>
                      item.id === invitation.id
                        ? { ...item, status: 'Cancelled' }
                        : item
                    )
                  )
                }}
              >
                Cancel Invitation
              </button>
            )}

            {invitation.status === 'Pending' && (
              <button
                type="button"
                onClick={() => {
                  setInvitations((previous) =>
                    previous.map((item) =>
                      item.id === invitation.id
                        ? {
                            ...item,
                            resendCount: (item.resendCount || 0) + 1,
                          }
                        : item
                    )
                  )
                  alert('Invitation resend recorded successfully!')
                }}
              >
                Resend Invitation
              </button>
            )}

            {invitation.status === 'Pending' && (
              <button
                type="button"
                onClick={() => {
                  setInvitations((previous) =>
                    previous.map((item) =>
                      item.id === invitation.id
                        ? { ...item, status: 'Accepted' }
                        : item
                    )
                  )
                }}
              >
                Mark as Accepted
              </button>
            )}
          </div>
        </div>
      ))
    )}
  </div>
)}
        </div>
      </div>
    )
  }
  
  export default OrganisationInvitations