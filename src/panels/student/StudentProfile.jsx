
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './StudentProfile.css'

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  education: '',
  skills: '',
  interests: '',
}

function StudentProfile() {
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/student/profile')
      const data = response.data.profile

      setProfile(data)
      setForm({
        name: data.name || '',
        email: data.email || '',
        phone: data.phone || '',
        education: data.education || '',
        skills: data.skills || '',
        interests: data.interests || '',
      })
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load student profile.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const startEditing = () => {
    setForm({
      name: profile.name || '',
      email: profile.email || '',
      phone: profile.phone || '',
      education: profile.education || '',
      skills: profile.skills || '',
      interests: profile.interests || '',
    })

    setEditing(true)
    setMessage('')
    setError('')
  }

  const handleCancel = () => {
    setForm({
      name: profile.name || '',
      email: profile.email || '',
      phone: profile.phone || '',
      education: profile.education || '',
      skills: profile.skills || '',
      interests: profile.interests || '',
    })

    setEditing(false)
    setError('')
  }

  const handleSave = async (e) => {
    e.preventDefault()

    if (!form.name.trim() || !form.email.trim()) {
      setError('Name and email are required.')
      return
    }

    try {
      setSaving(true)
      setError('')
      setMessage('')

      const response = await api.put('/student/profile', {
        name: form.name,
        email: form.email,
        phone: form.phone,
        education: form.education,
        skills: form.skills,
        interests: form.interests,
      })

      const updatedUser = response.data.user

      setProfile((previous) => ({
        ...previous,
        ...updatedUser,
      }))

      setForm({
        name: updatedUser.name || '',
        email: updatedUser.email || '',
        phone: updatedUser.phone || '',
        education: updatedUser.education || '',
        skills: updatedUser.skills || '',
        interests: updatedUser.interests || '',
      })

      setEditing(false)
      setMessage('Profile updated successfully!')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to update student profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="student-profile-loading">
        Loading profile...
      </div>
    )
  }

  if (error && !profile) {
    return (
      <div className="student-profile-page">
        <div className="student-profile-alert error">{error}</div>
        <button onClick={fetchProfile} className="student-profile-retry">
          Try Again
        </button>
      </div>
    )
  }

  if (!profile) return null

  const fields = [
    {
      label: 'Full Name',
      name: 'name',
      placeholder: 'Enter your full name',
      type: 'text',
    },
    {
      label: 'Email Address',
      name: 'email',
      placeholder: 'Enter your email address',
      type: 'email',
    },
    {
      label: 'Phone Number',
      name: 'phone',
      placeholder: 'Enter your phone number',
      type: 'tel',
    },
  ]

  return (
    <div className="student-profile-page">
      <div className="student-profile-header">
        <div>
          <h1>My Profile</h1>
          <p>View and manage your personal and academic information.</p>
        </div>

        {!editing && (
          <button
            type="button"
            className="student-edit-btn"
            onClick={startEditing}
          >
            Edit Profile
          </button>
        )}
      </div>

      {message && (
        <div className="student-profile-alert success">{message}</div>
      )}

      {error && (
        <div className="student-profile-alert error">{error}</div>
      )}

      <div className="student-profile-card">
        <div className="student-profile-avatar">
          {form.name?.charAt(0)?.toUpperCase() || 'S'}
        </div>

        <div className="student-profile-basic">
          <h2>{form.name || profile.name}</h2>
          <p>{form.email || profile.email}</p>
          <span>Student Account</span>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <section className="student-profile-section">
          <div className="student-section-heading">
            <h2>Personal Information</h2>
            <p>Manage your personal account details</p>
          </div>

          <div className="student-profile-grid">
            {fields.map((field) => (
              <div className="student-profile-field" key={field.name}>
                <label htmlFor={field.name}>{field.label}</label>
                <input
                  id={field.name}
                  type={field.type}
                  name={field.name}
                  value={editing ? form[field.name] : profile[field.name] || ''}
                  onChange={handleChange}
                  placeholder={field.placeholder}
                  disabled={!editing}
                  maxLength={field.name === 'phone' ? 15 : 100}
                  required={field.name !== 'phone'}
                />
              </div>
            ))}
          </div>
        </section>

        <section className="student-profile-section">
          <div className="student-section-heading">
            <h2>Academic Information</h2>
            <p>Institution-provided academic details</p>
          </div>

          <div className="student-profile-grid">
            <div className="student-profile-field">
              <label>Student ID / Roll Number</label>
              <input value={profile.rollNumber || 'Not assigned'} disabled />
            </div>

            <div className="student-profile-field">
              <label>Institution</label>
              <input value={profile.institutionName || ''} disabled />
            </div>

            <div className="student-profile-field">
              <label>Class</label>
              <input
                value={
                  profile.section
                    ? `${profile.className} - ${profile.section}`
                    : profile.className || 'Not assigned'
                }
                disabled
              />
            </div>

            <div className="student-profile-field">
              <label>Admission Year</label>
              <input
                value={profile.admissionYear || 'Not available'}
                disabled
              />
            </div>
          </div>
        </section>

        <section className="student-profile-section">
          <div className="student-section-heading">
            <h2>Education & Personal Development</h2>
            <p>Add information about your education, skills and interests.</p>
          </div>

          <div className="student-profile-grid">
            <div className="student-profile-field">
              <label htmlFor="education">Education</label>
              <textarea
                id="education"
                name="education"
                value={form.education}
                onChange={handleChange}
                placeholder="Enter your education details"
                disabled={!editing}
                rows={3}
              />
            </div>

            <div className="student-profile-field">
              <label htmlFor="skills">Skills</label>
              <textarea
                id="skills"
                name="skills"
                value={form.skills}
                onChange={handleChange}
                placeholder="Example: JavaScript, React, Python"
                disabled={!editing}
                rows={3}
              />
            </div>

            <div className="student-profile-field">
              <label htmlFor="interests">Interests</label>
              <textarea
                id="interests"
                name="interests"
                value={form.interests}
                onChange={handleChange}
                placeholder="Example: Web Development, AI, Designing"
                disabled={!editing}
                rows={3}
              />
            </div>
          </div>
        </section>

        {editing && (
          <div className="student-profile-actions">
            <button
              type="button"
              className="student-cancel-btn"
              onClick={handleCancel}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="student-save-btn"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default StudentProfile
