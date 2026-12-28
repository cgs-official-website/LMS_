
import { useEffect, useState } from 'react'

function InstructorProfile() {
  const savedUser = JSON.parse(
    localStorage.getItem('nexora_user') || '{}'
  )

  const [profile, setProfile] = useState({
    name: savedUser.name || '',
    email: savedUser.email || '',
    designation: 'Instructor',
    department: 'Computer Science',
    bio: '',
  })

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('nexora_token')

        const response = await fetch('/api/instructor/profile', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load profile')
        }

        setProfile({
          name: data.profile.name || savedUser.name || '',
          email: data.profile.email || savedUser.email || '',
          designation: data.profile.designation || 'Instructor',
          department: data.profile.department || 'Computer Science',
          bio: data.profile.bio || '',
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

      const token = localStorage.getItem('nexora_token')

      const response = await fetch('/api/instructor/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profile),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update profile')
      }

      setProfile(data.profile)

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
          <p>{profile.designation} · {profile.department}</p>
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
                name="designation"
                type="text"
                value={profile.designation}
                onChange={handleChange}
                placeholder="Enter your designation"
              />
            </div>

            <div className="profile-field">
              <label htmlFor="instructor-profile-department">
                Department
              </label>
              <input
                id="instructor-profile-department"
                name="department"
                type="text"
                value={profile.department}
                onChange={handleChange}
                placeholder="Enter your department"
              />
            </div>

            <div className="profile-field profile-field-full">
              <label htmlFor="instructor-profile-bio">About Me</label>
              <textarea
                id="instructor-profile-bio"
                name="bio"
                value={profile.bio}
                onChange={handleChange}
                placeholder="Write a short introduction about your teaching experience and interests..."
                rows="4"
              />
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
