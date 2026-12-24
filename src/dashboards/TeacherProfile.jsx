
import { useEffect, useState } from 'react'

function getStoredObject(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}')

    return value && typeof value === 'object' && !Array.isArray(value)
      ? value
      : {}
  } catch {
    return {}
  }
}

async function readApiResponse(response) {
  const text = await response.text()

  if (!text.trim()) {
    return {}
  }

  try {
    return JSON.parse(text)
  } catch {
    throw new Error('The server returned an invalid response.')
  }
}

function TeacherProfile() {
  const [profile, setProfile] = useState(() => {
    const savedUser = getStoredObject('nexora_user')
    const savedProfile = getStoredObject('nexora_teacher_profile')

    return {
      name: savedProfile.name || savedUser.name || '',
      email: savedProfile.email || savedUser.email || '',
      designation: savedProfile.designation || 'Teacher',
      department: savedProfile.department || 'Computer Science',
      bio: savedProfile.bio || '',
    }
  })

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Load Teacher profile from backend
  useEffect(() => {
    const controller = new AbortController()

    async function loadProfile() {
      const token = localStorage.getItem('nexora_token')

      if (!token) {
        setMessage('Please log in to view your profile.')
        setLoading(false)
        return
      }

      try {
        const response = await fetch('/api/teacher/profile', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        const data = await readApiResponse(response)

        if (!response.ok) {
          throw new Error(
            data.message || 'Unable to load profile.'
          )
        }

        if (!data.profile) {
          throw new Error('Profile information was not returned by the server.')
        }

        setProfile((previous) => {
          const updatedProfile = {
            ...previous,
            name: data.profile.name || previous.name,
            email: data.profile.email || previous.email,
          }

          localStorage.setItem(
            'nexora_teacher_profile',
            JSON.stringify(updatedProfile)
          )

          return updatedProfile
        })

        const savedUser = getStoredObject('nexora_user')

        localStorage.setItem(
          'nexora_user',
          JSON.stringify({
            ...savedUser,
            name: data.profile.name || savedUser.name,
            email: data.profile.email || savedUser.email,
          })
        )

        setMessage('')
      } catch (error) {
        if (error.name !== 'AbortError') {
          setMessage(
            error.message || 'Unable to connect to the server.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadProfile()

    return () => controller.abort()
  }, [])

  // Generate Teacher initials
  const initials = profile.name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  // Handle form changes
  const handleChange = (event) => {
    const { name, value } = event.target

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }))

    setMessage('')
  }

  // Save profile information
  const handleSubmit = async (event) => {
    event.preventDefault()

    setMessage('')

    const token = localStorage.getItem('nexora_token')

    if (!token) {
      setMessage('Please log in to update your profile.')
      return
    }

    if (!profile.name.trim()) {
      setMessage('Please enter your full name.')
      return
    }

    setSaving(true)

    try {
      const response = await fetch('/api/teacher/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: profile.name.trim(),
        }),
      })

      const data = await readApiResponse(response)

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to update profile.'
        )
      }

      const updatedProfile = {
        ...profile,
        name: data.profile?.name || profile.name.trim(),
        email: data.profile?.email || profile.email,
      }

      setProfile(updatedProfile)

      // Save additional professional information locally
      localStorage.setItem(
        'nexora_teacher_profile',
        JSON.stringify(updatedProfile)
      )

      // Update locally stored account information
      const savedUser = getStoredObject('nexora_user')

      localStorage.setItem(
        'nexora_user',
        JSON.stringify({
          ...savedUser,
          name: updatedProfile.name,
          email: updatedProfile.email,
        })
      )

      setMessage(
        'Profile updated successfully! Professional details are saved for this browser.'
      )
    } catch (error) {
      setMessage(
        error.message || 'Unable to update profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="teacher-dashboard profile-page">

      {/* Profile Header */}
      <header className="dashboard-header">
        <div>
          <span className="profile-eyebrow">
            ACCOUNT SETTINGS
          </span>

          <h1>My Profile</h1>

          <p>
            Manage your personal information and professional details.
          </p>
        </div>
      </header>

      {/* Profile Overview */}
      <section className="profile-hero">

        <div className="profile-avatar">
          {initials || 'T'}
        </div>

        <div className="profile-hero-info">
          <h2>{profile.name || 'Teacher Name'}</h2>

          <p>
            {profile.designation} · {profile.department}
          </p>

          <span>{profile.email}</span>
        </div>

        <div className="profile-status">
          Teacher Account
        </div>

      </section>

      {/* Profile Form */}
      <form
        className="profile-form"
        onSubmit={handleSubmit}
      >

        {/* Personal Information */}
        <section className="profile-section">

          <div className="profile-section-heading">
            <div>
              <h2>Personal Information</h2>
              <p>Your basic account details.</p>
            </div>
          </div>

          <div className="profile-fields">

            <div className="profile-field">
              <label htmlFor="profile-name">
                Full Name
              </label>

              <input
                id="profile-name"
                name="name"
                type="text"
                value={profile.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="profile-email">
                Email Address
              </label>

              <input
                id="profile-email"
                type="email"
                value={profile.email}
                readOnly
              />

              <small>
                Email address cannot be changed here.
              </small>
            </div>

          </div>
        </section>

        {/* Professional Details */}
        <section className="profile-section">

          <div className="profile-section-heading">
            <div>
              <h2>Professional Details</h2>
              <p>Information about your teaching role.</p>
            </div>
          </div>

          <div className="profile-fields">

            <div className="profile-field">
              <label htmlFor="profile-designation">
                Designation
              </label>

              <input
                id="profile-designation"
                name="designation"
                type="text"
                value={profile.designation}
                onChange={handleChange}
                placeholder="Enter your designation"
              />
            </div>

            <div className="profile-field">
              <label htmlFor="profile-department">
                Department
              </label>

              <input
                id="profile-department"
                name="department"
                type="text"
                value={profile.department}
                onChange={handleChange}
                placeholder="Enter your department"
              />
            </div>

            <div className="profile-field profile-field-full">
              <label htmlFor="profile-bio">
                About Me
              </label>

              <textarea
                id="profile-bio"
                name="bio"
                value={profile.bio}
                onChange={handleChange}
                placeholder="Write a short introduction about your teaching experience and interests..."
                rows="4"
              />
            </div>

          </div>
        </section>

        {/* Save Profile */}
        <div className="profile-form-footer">

          {message && (
            <p
              className="profile-success"
              role="status"
              style={{
                color: message.includes('successfully')
                  ? '#43845a'
                  : '#b45e68',
              }}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            className="profile-save-btn"
            disabled={loading || saving}
          >
            {loading
              ? 'Loading...'
              : saving
                ? 'Saving...'
                : 'Save Changes'}
          </button>

        </div>

      </form>
    </div>
  )
}

export default TeacherProfile
