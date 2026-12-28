import { useEffect, useRef, useState } from 'react'
import { PageHeader, Toast } from '../components/UI.jsx'
import { apiRequest } from '../../services/api.js'

const emptyProfile = { name: '', email: '', phone: '', photoUrl: '' }

function getInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'SA'
}

export default function ProfilePage() {
  const [profile, setProfile] = useState(emptyProfile)
  const [draftProfile, setDraftProfile] = useState(profile)
  const [photoPreview, setPhotoPreview] = useState(profile.photoUrl)
  const [editing, setEditing] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [toast, setToast] = useState('')
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' })
  const [showPasswords, setShowPasswords] = useState({ current: false, next: false, confirm: false })
  const [passwordErrors, setPasswordErrors] = useState({})
  const [passwordMessage, setPasswordMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState('')
  const photoInputRef = useRef(null)

  useEffect(() => {
    let active = true
    apiRequest('/super-admin/profile')
      .then(({ profile: saved }) => {
        if (!active) return
        const next = { name: saved.name, email: saved.email, phone: saved.phone || '', photoUrl: saved.avatarUrl || '' }
        setProfile(next)
        setDraftProfile(next)
        setPhotoPreview(next.photoUrl)
      })
      .catch((error) => { if (active) setProfileError(error.message || 'Unable to load administrator profile') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function startEditing() {
    setDraftProfile(profile)
    setEditing(true)
  }

  function cancelEditing() {
    setDraftProfile(profile)
    setEditing(false)
  }

  async function saveProfile(event) {
    event.preventDefault()
    try {
      setSavingProfile(true)
      setProfileError('')
      const { profile: saved } = await apiRequest('/super-admin/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: draftProfile.name.trim(),
          email: draftProfile.email.trim(),
          phone: draftProfile.phone.trim() || null,
        }),
      })
      const updatedProfile = { name: saved.name, email: saved.email, phone: saved.phone || '', photoUrl: saved.avatarUrl || '' }
      setProfile(updatedProfile)
      setDraftProfile(updatedProfile)
      setEditing(false)
      setToast('Profile updated')
    } catch (error) {
      setProfileError(error.message || 'Unable to save profile')
    } finally {
      setSavingProfile(false)
    }
  }

  function handlePhotoChange(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setPhotoError('Choose an image file to preview.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Choose an image smaller than 5 MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setPhotoError('This image could not be previewed.')
        return
      }
      setPhotoPreview(reader.result)
      setPhotoError('')
      setToast('Photo preview changed on this page only. It was not uploaded.')
    }
    reader.onerror = () => setPhotoError('This image could not be previewed.')
    reader.readAsDataURL(file)
  }

  function updatePasswordField(field, value) {
    setPasswords((previous) => ({ ...previous, [field]: value }))
    setPasswordErrors((previous) => ({ ...previous, [field]: '' }))
    setPasswordMessage('')
  }

  function handlePasswordSubmit(event) {
    event.preventDefault()
    const errors = {}
    if (!passwords.current) errors.current = 'Enter your current password.'
    if (passwords.next.length < 8) errors.next = 'Use at least 8 characters for the new password.'
    if (passwords.next && passwords.next === passwords.current) {
      errors.next = 'Choose a new password different from your current password.'
    }
    if (passwords.confirm !== passwords.next) errors.confirm = 'The passwords do not match.'

    setPasswordErrors(errors)
    if (Object.keys(errors).length > 0) {
      setPasswordMessage('')
      return
    }

    apiRequest('/super-admin/profile/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword: passwords.current, newPassword: passwords.next }),
    }).then((data) => {
      setPasswordMessage(data.message || 'Password changed successfully')
      setPasswords({ current: '', next: '', confirm: '' })
    }).catch((error) => {
      setPasswordMessage(error.message || 'Unable to change password')
    })
  }

  function togglePasswordVisibility(field) {
    setShowPasswords((previous) => ({ ...previous, [field]: !previous[field] }))
  }

  return (
    <div className="sa-dashboard sa-preview-page">
      <PageHeader
        eyebrow="ACCOUNT"
        title="My Profile"
        description="Review your administrator details and account security."
        status={loading ? 'Loading' : profileError ? 'Connection Error' : 'Super Admin'}
      />

      {profileError && <p className="sa-form-error" role="alert">{profileError}</p>}
      <div className="sa-preview-notice sa-profile-preview-notice">Profile details and password changes are saved by the Super Admin account API. Image file upload is not configured; selecting a file changes only its local preview.</div>

      <section className="sa-dashboard-section sa-profile-overview" aria-label="Profile overview">
        <div className="sa-profile-identity">
          <div className="sa-profile-photo-wrap">
            {photoPreview
              ? <img className="sa-profile-avatar-image" src={photoPreview} alt={`${profile.name} profile preview`} onError={() => setPhotoPreview('')} />
              :               <div className="sa-profile-avatar" aria-hidden="true">{getInitials(profile.name || 'Super Admin')}</div>}
            <button type="button" className="sa-modal-cancel" onClick={() => photoInputRef.current?.click()}>
              Change Photo
            </button>
            <input
              ref={photoInputRef}
              className="sa-profile-photo-input"
              type="file"
              accept="image/*"
              aria-label="Choose a profile photo"
              onChange={handlePhotoChange}
            />
            <small>Preview only · not uploaded</small>
          </div>
          <div className="sa-profile-identity-details">
            <p className="sa-eyebrow">SUPER ADMIN ACCOUNT</p>
            <h2>{profile.name}</h2>
            <p>{profile.email}</p>
            <div className="sa-profile-role">
              <span className="sa-status-badge sa-status-badge--active">SUPER ADMIN</span>
              <span>Platform Administrator</span>
            </div>
          </div>
        </div>
        <button type="button" className="sa-primary-button" onClick={startEditing}>
          Edit Profile
        </button>
        {photoError && <p className="sa-form-error sa-profile-photo-error" role="alert">{photoError}</p>}
      </section>

      <section className="sa-profile-grid">
        <article className="sa-dashboard-section sa-profile-card">
          <div className="sa-profile-section-heading">
            <div>
              <p className="sa-eyebrow">PERSONAL DETAILS</p>
              <h2>Personal Information</h2>
              <p>Manage the name and contact details shown on this profile.</p>
            </div>
            {!editing && (
              <button type="button" className="sa-text-button" onClick={startEditing}>
                Edit details
              </button>
            )}
          </div>

          {editing ? (
            <>
              <form className="sa-profile-edit-form" onSubmit={saveProfile}>
                <label>
                  Full Name
                  <input
                    type="text"
                    value={draftProfile.name}
                    onChange={(event) => setDraftProfile((previous) => ({ ...previous, name: event.target.value }))}
                    autoComplete="name"
                    maxLength={100}
                    required
                  />
                </label>
                <label>
                  Email Address
                  <input
                    type="email"
                    value={draftProfile.email}
                    onChange={(event) => setDraftProfile((previous) => ({ ...previous, email: event.target.value }))}
                    autoComplete="email"
                    maxLength={254}
                    required
                  />
                </label>
                <label>
                  Phone Number <span className="sa-profile-optional">(optional)</span>
                  <input
                    type="tel"
                    value={draftProfile.phone}
                    onChange={(event) => setDraftProfile((previous) => ({ ...previous, phone: event.target.value }))}
                    autoComplete="tel"
                    maxLength={30}
                    placeholder="Add a phone number"
                  />
                </label>
                <div className="sa-profile-form-actions">
                  <button type="button" className="sa-modal-cancel" onClick={cancelEditing}>Cancel</button>
                  <button type="submit" className="sa-primary-button" disabled={savingProfile}>{savingProfile ? 'Saving...' : 'Save Changes'}</button>
                </div>
              </form>
            </>
          ) : (
            <dl className="sa-profile-details">
              <div><dt>Full Name</dt><dd>{profile.name}</dd></div>
              <div><dt>Email Address</dt><dd>{profile.email}</dd></div>
              <div><dt>Phone Number</dt><dd>{profile.phone || 'Not provided'}</dd></div>
            </dl>
          )}
        </article>

        <article className="sa-dashboard-section sa-password-card">
          <div className="sa-profile-section-heading">
            <div>
              <p className="sa-eyebrow">ACCOUNT SECURITY</p>
              <h2>Change Password</h2>
              <p>Enter your current password and choose a new one.</p>
            </div>
          </div>
          <form className="sa-profile-password-form" onSubmit={handlePasswordSubmit} noValidate>
            {[
              { key: 'current', label: 'Current Password', autoComplete: 'current-password' },
              { key: 'next', label: 'New Password', autoComplete: 'new-password' },
              { key: 'confirm', label: 'Confirm New Password', autoComplete: 'new-password' },
            ].map((field) => (
              <label className="sa-profile-password-field" key={field.key}>
                {field.label}
                <span className="sa-password-input-wrap">
                  <input
                    type={showPasswords[field.key] ? 'text' : 'password'}
                    value={passwords[field.key]}
                    onChange={(event) => updatePasswordField(field.key, event.target.value)}
                    autoComplete={field.autoComplete}
                    required
                    aria-invalid={Boolean(passwordErrors[field.key])}
                    aria-describedby={passwordErrors[field.key] ? `${field.key}-password-error` : undefined}
                  />
                  <button
                    type="button"
                    className="sa-text-button"
                    aria-label={`${showPasswords[field.key] ? 'Hide' : 'Show'} ${field.label.toLowerCase()}`}
                    aria-pressed={showPasswords[field.key]}
                    onClick={() => togglePasswordVisibility(field.key)}
                  >
                    {showPasswords[field.key] ? 'Hide' : 'Show'}
                  </button>
                </span>
                {passwordErrors[field.key] && (
                  <small className="sa-profile-field-error" id={`${field.key}-password-error`} role="alert">
                    {passwordErrors[field.key]}
                  </small>
                )}
              </label>
            ))}
            {passwordMessage && <p className="sa-profile-password-message" role="alert">{passwordMessage}</p>}
            <button type="submit" className="sa-primary-button">Update Password</button>
          </form>
        </article>
      </section>

      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
