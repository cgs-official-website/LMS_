
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

function OrganisationAddClass() {
  const navigate = useNavigate()

  const [className, setClassName] = useState('')
  const [classDescription, setClassDescription] = useState('')
  const [academicYear, setAcademicYear] = useState('')

  function handleSaveClass(e) {
    e.preventDefault()

    const newClass = {
      id: Date.now(),
      name: className.trim(),
      description: classDescription.trim(),
      academicYear: academicYear.trim(),
    }

    navigate('/organisation-admin/classes', {
      state: { newClass },
    })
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
    transition: 'border-color 0.2s ease',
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
    transition: 'all 0.2s ease',
  }

  return (
    <div className="org-dashboard">
      <div className="org-dashboard-heading">
        <div>
          <p className="org-login-label">ACADEMIC MANAGEMENT</p>
          <h1>Add New Class</h1>
          <p>Create and organise a new classroom.</p>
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
          ▦
        </div>

        <h2 style={{
          color: '#493347',
          fontSize: '22px',
          margin: '0 0 8px',
        }}>
          Class Information
        </h2>

        <p style={{
          color: '#806D7B',
          fontSize: '14px',
          margin: 0,
        }}>
          Provide the required details to register a new class.
        </p>

        <form onSubmit={handleSaveClass}>
          <label style={labelStyle}>Class Name *</label>
          <input
            style={inputStyle}
            type="text"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Example: Class 10 - A"
            required
          />

          <label style={labelStyle}>Description</label>
          <textarea
            style={{
              ...inputStyle,
              minHeight: '120px',
              resize: 'vertical',
            }}
            value={classDescription}
            onChange={(e) => setClassDescription(e.target.value)}
            placeholder="Enter class description"
          />

          <label style={labelStyle}>Academic Year *</label>
          <input
            style={inputStyle}
            type="text"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            placeholder="Example: 2026-2027"
            required
          />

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
              onClick={() => navigate('/organisation-admin/classes')}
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
              style={{
                ...buttonStyle,
                backgroundColor: '#493347',
                color: '#FFFFFF',
                border: '1px solid #493347',
                boxShadow: '0 4px 10px rgba(73, 51, 71, 0.15)',
              }}
            >
              Save Class →
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default OrganisationAddClass
