
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

function OrganisationAddBatch() {
  const navigate = useNavigate()

  const [batchName, setBatchName] = useState('')
  const [batchDescription, setBatchDescription] = useState('')
  const [academicYear, setAcademicYear] = useState('')

  function handleSaveBatch(e) {
    e.preventDefault()

    const newBatch = {
      id: Date.now(),
      name: batchName.trim(),
      description: batchDescription.trim(),
      academicYear: academicYear.trim(),
    }

    navigate('/organisation-admin/batches', {
      state: { newBatch },
    })
  }

  const inputStyle = {
    width: '100%',
    padding: '13px 15px',
    marginTop: '8px',
    border: '1px solid #D9C8BD',
    borderRadius: '9px',
    fontSize: '14px',
    outline: 'none',
    backgroundColor: '#fff',
    color: '#302333',
    boxSizing: 'border-box',
  }

  const labelStyle = {
    display: 'block',
    marginTop: '20px',
    color: '#493347',
    fontWeight: '600',
    fontSize: '14px',
  }

  return (
    <div className="org-dashboard">
      <div className="org-dashboard-heading">
        <div>
          <p className="org-login-label">ACADEMIC MANAGEMENT</p>
          <h1>Add New Batch</h1>
          <p>Create and organise a new learning batch.</p>
        </div>
      </div>

      <div style={{
        maxWidth: '750px',
        margin: '25px auto',
        backgroundColor: '#fff',
        padding: '32px',
        borderRadius: '16px',
        border: '1px solid #D9C8BD',
        boxShadow: '0 8px 25px rgba(73, 51, 71, 0.08)',
      }}>
        <div style={{
          borderBottom: '1px solid #E9DED7',
          paddingBottom: '18px',
          marginBottom: '20px',
        }}>
          <h2 style={{ color: '#493347', margin: 0 }}>
            Batch Information
          </h2>
          <p style={{ color: '#806D7B', fontSize: '14px' }}>
            Enter the details below to create a new batch.
          </p>
        </div>

        <form onSubmit={handleSaveBatch}>
          <label style={labelStyle}>Batch Name *</label>
          <input
            style={inputStyle}
            type="text"
            value={batchName}
            onChange={(e) => setBatchName(e.target.value)}
            placeholder="Enter batch name"
            required
          />

          <label style={labelStyle}>Description</label>
          <textarea
            style={{ ...inputStyle, minHeight: '110px', resize: 'vertical' }}
            value={batchDescription}
            onChange={(e) => setBatchDescription(e.target.value)}
            placeholder="Enter batch description"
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
            flexWrap: 'wrap',
            gap: '12px',
            marginTop: '30px',
          }}>
            <button
              type="button"
              onClick={() => navigate('/organisation-admin/batches')}
              style={{
                padding: '12px 24px',
                backgroundColor: '#F7F1EC',
                color: '#493347',
                border: '1px solid #D9C8BD',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '600',
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              style={{
                padding: '12px 26px',
                backgroundColor: '#493347',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '600',
              }}
            >
              Save Batch
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default OrganisationAddBatch
