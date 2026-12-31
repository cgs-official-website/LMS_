import { useEffect, useState } from 'react'
import { apiRequest } from '../services/api.js'

function InstructorProfile() {
  const savedUser = JSON.parse(
    localStorage.getItem('nexora_user') || '{}'
  )

  const [profile, setProfile] = useState({
    name: savedUser.name || '',
    email: savedUser.email || '',
    phone: '',
    avatarUrl: '',
    areaOfExpertise: '',
    yearsExperience: null,
    qualifications: '',
  })

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await apiRequest('/instructor/profile')
        const p = data.profile || {}
        setProfile({
          name: p.name || savedUser.name || '',
          email: p.email || savedUser.email || '',
          phone: p.phone || '',
          avatarUrl: p.avatarUrl || '',
          areaOfExpertise: p.areaOfExpertise || '',
          yearsExperience: p.yearsExperience ?? null,
          qualifications: p.qualifications || '',
        })
      } catch (err) {
        setError(err.message || 'Unable to load profile')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [])

  const initials = profile.name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const handleChange = (event) => {
    const { name, value } = event.target

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }))

    setMessage('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setMessage('')
      setError('')

      const data = await apiRequest('/instructor/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          avatarUrl: profile.avatarUrl || null,
        }),
      })

      const p = data.profile || {}
      setProfile((previous) => ({
        ...previous,
        name: p.name ?? previous.name,
        email: p.email ?? previous.email,
        phone: p.phone ?? '',
        avatarUrl: p.avatarUrl ?? '',
      }))

      setMessage('Your profile has been updated successfully!')
    } catch (err) {
      setError(err.message || 'Unable to update profile')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="teacher-dashboard profile-page">
        <p>Loading instructor profile...</p>
      </div>
    )
  }

  return (
    <div className="teacher-dashboard profile-page">
      <header className="dashboard-header">
        <div>
          <span className="profile-eyebrow">ACCOUNT SETTINGS</span>
          <h1>My Profile</h1>
          <p>Manage your personal information and professional details.</p>
        </div>
      </header>

      <section className="profile-hero">
        <div className="profile-avatar">
          {initials || 'I'}
        </div>

        <div className="profile-hero-info">
          <h2>{profile.name || 'Instructor Name'}</h2>
          <p>
            Instructor{profile.areaOfExpertise ? ` · ${profile.areaOfExpertise}` : ''}
            {profile.yearsExperience != null ? ` · ${profile.yearsExperience} yrs experience` : ''}
          </p>
          <span>{profile.email}</span>
        </div>

        <div className="profile-status">Instructor Account</div>
      </section>

      <form className="profile-form" onSubmit={handleSubmit}>
        <section className="profile-section">
          <div className="profile-section-heading">
            <div>
              <h2>Personal Information</h2>
              <p>Your basic account details.</p>
            </div>
          </div>

          <div className="profile-fields">
            <div className="profile-field">
              <label htmlFor="instructor-profile-name">Full Name</label>
              <input
                id="instructor-profile-name"
                name="name"
                type="text"
                value={profile.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="instructor-profile-email">
                Email Address
              </label>
              <input
                id="instructor-profile-email"
                type="email"
                value={profile.email}
                readOnly
              />
              <small>Email address cannot be changed here.</small>
            </div>

            <div className="profile-field">
              <label htmlFor="instructor-profile-phone">Phone Number</label>
              <input
                id="instructor-profile-phone"
                name="phone"
                type="tel"
                value={profile.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
              />
            </div>

            <div className="profile-field">
              <label htmlFor="instructor-profile-avatar">Avatar URL</label>
              <input
                id="instructor-profile-avatar"
                name="avatarUrl"
                type="url"
                value={profile.avatarUrl}
                onChange={handleChange}
                placeholder="https://..."
              />
              <small>Optional — must be an HTTPS image link.</small>
            </div>
          </div>
        </section>

        <section className="profile-section">
          <div className="profile-section-heading">
            <div>
              <h2>Professional Details</h2>
              <p>Information about your instructor role.</p>
            </div>
          </div>

          <div className="profile-fields">
            <div className="profile-field">
              <label htmlFor="instructor-profile-designation">
                Designation
              </label>
              <input
                id="instructor-profile-designation"
                type="text"
                value="Instructor"
                disabled
              />
            </div>

            <div className="profile-field">
              <label htmlFor="instructor-profile-department">
                Department
              </label>
              <input
                id="instructor-profile-department"
                type="text"
                value={profile.areaOfExpertise || '—'}
                disabled
              />
              <small>From your approved instructor application.</small>
            </div>

            <div className="profile-field profile-field-full">
              <label htmlFor="instructor-profile-bio">About Me</label>
              <textarea
                id="instructor-profile-bio"
                value={profile.qualifications || ''}
                disabled
                rows="4"
                placeholder="No bio on file yet."
              />
              <small>
                Extended profile fields (bio, social links) will be editable
                once the instructor profile schema is extended.
              </small>
            </div>
          </div>
        </section>

        <div className="profile-form-footer">
          {message && (
            <p className="profile-success">{message}</p>
          )}

          {error && (
            <p className="profile-success">{error}</p>
          )}

          <button
            type="submit"
            className="profile-save-btn"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default InstructorProfile
