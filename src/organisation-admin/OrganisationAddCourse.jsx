
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

function OrganisationAddCourse() {
  const navigate = useNavigate()

  const [courseName, setCourseName] = useState('')
  const [courseDescription, setCourseDescription] = useState('')
  const [courseCategory, setCourseCategory] = useState('')
  const [courseDuration, setCourseDuration] = useState('')
  const [certificateEnabled, setCertificateEnabled] = useState(false)
const [passingScore, setPassingScore] = useState('')
  const [saving, setSaving] = useState(false)
const [error, setError] = useState('')


async function handleSaveCourse(e) {
  e.preventDefault()

  setSaving(true)
  setError('')

  const token = localStorage.getItem('nexoraToken')

  if (!token) {
    setError('Organisation Admin login is required to save a course.')
    setSaving(false)
    return
  }

  try {
    const response = await fetch(
      'http://localhost:5000/api/organisation-courses',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: courseName.trim(),
          description: courseDescription.trim(),
          category: courseCategory.trim(),
          durationWeeks: Number(courseDuration),
          certificateEnabled,
          passingScore: certificateEnabled ? Number(passingScore) : null,
        }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to save the course.')
    }

    navigate('/organisation-admin/courses', {
      state: { courseCreated: true },
    })
  } catch (err) {
    setError(err.message || 'Something went wrong.')
  } finally {
    setSaving(false)
  }
}

  const inputStyle = {
    width: '100%',
    padding: '14px 16px',
    marginTop: '9px',
    border: '1px solid #D9C8BD',
    borderRadius: '10px',
    fontSize: '14px',
    outline: 'none',
    backgroundColor: '#FFFCFA',
    color: '#302333',
    boxSizing: 'border-box',
  }

  const labelStyle = {
    display: 'block',
    marginTop: '22px',
    marginBottom: '4px',
    color: '#493347',
    fontWeight: '600',
    fontSize: '14px',
  }

  const buttonStyle = {
    padding: '12px 24px',
    borderRadius: '9px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
  }

  return (
    <div className="org-dashboard">
      <div className="org-dashboard-heading">
        <div>
          <p className="org-login-label">ACADEMIC MANAGEMENT</p>
          <h1>Add New Course</h1>
          <p>Create and organise a new learning course.</p>
        </div>
      </div>

      <div style={{
        maxWidth: '720px',
        margin: '30px auto',
        background: 'linear-gradient(145deg, #FFFFFF, #FFFAF6)',
        padding: '35px',
        borderRadius: '18px',
        border: '1px solid #E5D8D0',
        boxShadow: '0 12px 35px rgba(73, 51, 71, 0.09)',
      }}>
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '12px',
          backgroundColor: '#F1E7ED',
          color: '#493347',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '23px',
          marginBottom: '18px',
        }}>
          ▣
        </div>

        <h2 style={{ color: '#493347', fontSize: '22px', margin: '0 0 8px' }}>
          Course Information
        </h2>

        <p style={{ color: '#806D7B', fontSize: '14px' }}>
          Provide the details below to register a new learning course.
        </p>

        <form onSubmit={handleSaveCourse}>
        {error && (
  <div
    style={{
      marginTop: '16px',
      padding: '12px 15px',
      borderRadius: '9px',
      backgroundColor: '#FCE8E6',
      color: '#A12B2B',
      fontSize: '13px',
      border: '1px solid #F2C5C2',
    }}
  >
    {error}
  </div>
)}
          <label style={labelStyle}>Course Name *</label>
          <input
            style={inputStyle}
            value={courseName}
            onChange={(e) => setCourseName(e.target.value)}
            placeholder="Example: Full Stack Web Development"
            required
          />

<label style={labelStyle}>Course Description *</label>
          <textarea
            style={{ ...inputStyle, minHeight: '120px', resize: 'vertical' }}
            value={courseDescription}
            onChange={(e) => setCourseDescription(e.target.value)}
            placeholder="Describe the course and its learning objectives"
            required
          />

          <label style={labelStyle}>Course Category *</label>
          <input
            style={inputStyle}
            value={courseCategory}
            onChange={(e) => setCourseCategory(e.target.value)}
            placeholder="Example: Technology"
            required
          />

<label style={labelStyle}>Course Duration (Weeks) *</label>
<input
  type="number"
  min="1"
  step="1"
  style={inputStyle}
  value={courseDuration}
  onChange={(e) => setCourseDuration(e.target.value)}
  placeholder="Example: 8 Weeks"
  required
/>
<div
  style={{
    marginTop: '25px',
    padding: '20px',
    border: '1px solid #D9C8BD',
    borderRadius: '12px',
    backgroundColor: '#FFFCFA',
  }}
>
  <h3 style={{ color: '#493347', margin: '0 0 14px' }}>
    Certificate Settings
  </h3>

  <label
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      color: '#493347',
      fontWeight: '600',
      cursor: 'pointer',
    }}
  >
    <input
      type="checkbox"
      checked={certificateEnabled}
      onChange={(e) => {
        setCertificateEnabled(e.target.checked)
        if (!e.target.checked) setPassingScore('')
      }}
    />
    Enable Course Certificate
  </label>

  {certificateEnabled && (
    <>
      <label style={labelStyle}>
        Passing Score (%) *
      </label>

      <input
        type="number"
        min="0"
        max="100"
        step="1"
        style={inputStyle}
        value={passingScore}
        onChange={(e) => setPassingScore(e.target.value)}
        placeholder="Example: 50"
        required
      />
    </>
  )}
</div>

          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            marginTop: '32px',
            paddingTop: '22px',
            borderTop: '1px solid #EFE5DF',
          }}>
            <button
              type="button"
              onClick={() => navigate('/organisation-admin/courses')}
              style={{
                ...buttonStyle,
                backgroundColor: '#F1E9E4',
                color: '#493347',
                border: '1px solid #D9C8BD',
              }}
            >
              Cancel
            </button>

            <button
  type="submit"
  disabled={saving}
  style={{
    ...buttonStyle,
    backgroundColor: saving ? '#806D7B' : '#493347',
    color: '#FFFFFF',
    border: '1px solid #493347',
    boxShadow: '0 4px 10px rgba(73, 51, 71, 0.15)',
    opacity: saving ? 0.7 : 1,
    cursor: saving ? 'not-allowed' : 'pointer',
  }}
>
  {saving ? 'Saving...' : 'Save Course →'}
</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default OrganisationAddCourse
