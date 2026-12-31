
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerProfile.css'

function LearnerProfile() {
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    education: '',
    skills: '',
    interests: '',
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await api.get('/users/profile')
        const user = response.data.user

        setProfile({
          name: user.name || '',
          email: user.email || '',
          phone: user.phone || '',
          education: user.education || '',
          skills: user.skills || '',
          interests: user.interests || '',
        })
      } catch (err) {
        setError(
          err.response?.data?.message || 'Unable to load profile.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [])

  function handleChange(event) {
    const { name, value } = event.target

    setProfile((current) => ({
      ...current,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')

    try {
      const response = await api.put('/users/profile', {
        phone: profile.phone,
        education: profile.education,
        skills: profile.skills,
        interests: profile.interests,
      })

      const user = response.data.user

      setProfile((current) => ({
        ...current,
        ...user,
      }))

      setMessage('Profile updated successfully.')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to update profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="profile-loading">Loading profile...</div>
  }

  return (
    <div className="learner-profile">
      <div className="profile-heading">
        <span>ACCOUNT SETTINGS</span>
        <h1>My Profile</h1>
        <p>Manage your personal information and learning details.</p>
      </div>

      <form className="profile-card" onSubmit={handleSubmit}>
        <div className="profile-avatar">
          {profile.name
            ? profile.name.charAt(0).toUpperCase()
            : 'L'}
        </div>

        <h2>{profile.name || 'Learner'}</h2>
        <p>{profile.email}</p>

        {message && (
          <div className="profile-success">{message}</div>
        )}

        {error && (
          <div className="profile-error">{error}</div>
        )}

        <div className="profile-fields">
          <label>
            Full name
            <input value={profile.name} disabled />
          </label>

          <label>
            Email address
            <input value={profile.email} disabled />
          </label>

          <label>
            Contact number
            <input
              name="phone"
              value={profile.phone}
              onChange={handleChange}
              placeholder="Enter contact number"
            />
          </label>

          <label>
            Education
            <input
              name="education"
              value={profile.education}
              onChange={handleChange}
              placeholder="Enter your education"
            />
          </label>

          <label>
            Skills
            <textarea
              name="skills"
              value={profile.skills}
              onChange={handleChange}
              placeholder="Enter your skills"
            />
          </label>

          <label>
            Learning interests
            <textarea
              name="interests"
              value={profile.interests}
              onChange={handleChange}
              placeholder="What would you like to learn?"
            />
          </label>
        </div>

        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  )
}

export default LearnerProfile
