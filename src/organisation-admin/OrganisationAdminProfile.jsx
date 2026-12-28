import { useState } from 'react'
function OrganisationAdminProfile() {
    const user = JSON.parse(localStorage.getItem('nexoraUser') || 'null')
    const [isEditing, setIsEditing] = useState(false)

const [profileData, setProfileData] = useState({
  name: user?.name || '',
  email: user?.email || '',
  phone: user?.phone || '',
  designation: user?.designation || 'Organisation Administrator',
})
const [profileSaved, setProfileSaved] = useState(false)

const handleProfileSave = (e) => {
  e.preventDefault()

  const updatedUser = {
    ...user,
    ...profileData,
  }

  localStorage.setItem('nexoraUser', JSON.stringify(updatedUser))
  setProfileSaved(true)
  setIsEditing(false)
}
  
    return (
      <div className="org-dashboard">
        <div className="org-dashboard-heading">
          <div>
            <p className="org-login-label">ACCOUNT SETTINGS</p>
            <h1>My Profile</h1>
            <p>View your Organisation Admin account information.</p>
          </div>
        </div>
        <div className="org-profile-overview">
  <div className="org-profile-avatar">
    {(profileData.name || 'A').charAt(0).toUpperCase()}
  </div>

  <div className="org-profile-overview-info">
    <h2>{profileData.name || 'Organisation Admin'}</h2>
    <p>{profileData.designation}</p>
    <span>Organisation Administrator</span>
    <p>{profileData.email || 'Email not available'}</p>
  </div>

  <button
    type="button"
    className="org-profile-edit-btn"
    onClick={() => {
      setIsEditing(true)
      setProfileSaved(false)
    }}
  >
    ✏️ Edit Profile
  </button>
</div>
{profileSaved && (
  <div className="org-profile-success-message">
    <span>✓</span>
    Profile information updated successfully!
  </div>
)}
  
<div className="org-dashboard-section org-profile-details">
  <h2>Personal Information</h2>

  {isEditing ? (
    <form onSubmit={handleProfileSave}>
      <div className="org-profile-form-grid">
        <div>
          <label>Full Name</label>
          <input
            type="text"
            value={profileData.name}
            onChange={(e) =>
              setProfileData({ ...profileData, name: e.target.value })
            }
            required
          />
        </div>

        <div>
          <label>Email Address</label>
          <input
            type="email"
            value={profileData.email}
            onChange={(e) =>
              setProfileData({ ...profileData, email: e.target.value })
            }
            required
          />
        </div>

        <div>
          <label>Phone Number</label>
          <input
            type="tel"
            value={profileData.phone}
            onChange={(e) =>
              setProfileData({ ...profileData, phone: e.target.value })
            }
          />
        </div>

        <div>
          <label>Designation</label>
          <input
            type="text"
            value={profileData.designation}
            onChange={(e) =>
              setProfileData({ ...profileData, designation: e.target.value })
            }
          />
        </div>
      </div>

      <div className="org-profile-form-actions">
        <button type="submit">Save Changes</button>

        <button
          type="button"
          onClick={() => {
            setIsEditing(false)
            setProfileData({
              name: user?.name || '',
              email: user?.email || '',
              phone: user?.phone || '',
              designation: user?.designation || 'Organisation Administrator',
            })
          }}
        >
          Cancel
        </button>
      </div>
    </form>
  ) : (
    <>
      <p><strong>Name:</strong> {profileData.name || 'Not available'}</p>
      <p><strong>Email:</strong> {profileData.email || 'Not available'}</p>
      <p><strong>Phone:</strong> {profileData.phone || 'Not provided'}</p>
      <p><strong>Designation:</strong> {profileData.designation}</p>
      <p><strong>Role:</strong> Organisation Admin</p>
    </>
  )}
</div>
  
        <div className="org-dashboard-section">
          <h2>Account Information</h2>
          <p>Your account is managed through the NEXORA authentication system.</p>
          <p>
  Account details are displayed from the signed-in session.
</p>
        </div>
        <div className="org-dashboard-section org-profile-status">
  <h2>Account Status</h2>

  <div className="org-profile-status-content">
    <div>
      <span className="org-profile-status-dot"></span>
      <strong>Signed In</strong>
    </div>

    <p>Your Organisation Admin session is currently active.</p>
    <span className="org-profile-status-role">
      ORGANISATION ADMIN
    </span>
  </div>
</div>
      </div>
    )
  }
  
  export default OrganisationAdminProfile
  