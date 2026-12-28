
import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import OrganisationExportButton from '../components/OrganisationExportButton'

function OrganisationBatchManagement() {
    const navigate = useNavigate()
    const location = useLocation()
    const [searchTerm, setSearchTerm] = useState('')
    const [batches, setBatches] = useState([
      {
        id: 1,
        name: '2026 Computer Science',
        description: 'Computer Science academic batch',
        academicYear: '2026–2027',
      },
      {
        id: 2,
        name: '2026 Data Science',
        description: 'Data Science training batch',
        academicYear: '2026–2027',
      },
      {
        id: 3,
        name: '2025 Web Development',
        description: 'Web Development training batch',
        academicYear: '2025–2026',
      },
    ])
    const [showForm, setShowForm] = useState(false)
    const [editingBatchId, setEditingBatchId] = useState(null)
  
    const [batchName, setBatchName] = useState('')
    const [batchDescription, setBatchDescription] = useState('')
    const [academicYear, setAcademicYear] = useState('')
    useEffect(() => {
        const newBatch = location.state?.newBatch
      
        if (newBatch) {
          setBatches((previousBatches) => {
            const alreadyExists = previousBatches.some(
              (batch) => batch.id === newBatch.id
            )
      
            return alreadyExists
              ? previousBatches
              : [...previousBatches, newBatch]
          })
      
          navigate(location.pathname, {
            replace: true,
            state: null,
          })
        }
      }, [location.state, location.pathname, navigate])
    function handleSaveBatch(e) {
        e.preventDefault()
    
        if (!batchName.trim() || !academicYear.trim()) {
          alert('Please enter the batch name and academic year.')
          return
        }
    
        if (editingBatchId) {
          setBatches((previousBatches) =>
            previousBatches.map((batch) =>
              batch.id === editingBatchId
                ? {
                    ...batch,
                    name: batchName.trim(),
                    description: batchDescription.trim(),
                    academicYear: academicYear.trim(),
                  }
                : batch
            )
          )
        } else {
          const newBatch = {
            id: Date.now(),
            name: batchName.trim(),
            description: batchDescription.trim(),
            academicYear: academicYear.trim(),
          }
    
          setBatches((previousBatches) => [...previousBatches, newBatch])
        }
    
        setBatchName('')
        setBatchDescription('')
        setAcademicYear('')
        setEditingBatchId(null)
        setShowForm(false)
      }

  return (
    <div className="org-dashboard">
      <div className="org-dashboard-heading org-reports-heading">
        <div>
          <p className="org-login-label">ACADEMIC MANAGEMENT</p>
          <h1>Batch Management</h1>
          <p>Create, view and manage your organisation's batches.</p>
        </div>

        <OrganisationExportButton
          data={[]}
          fileName="organisation-batches"
        />
      </div>

      <div className="org-user-management-card">
      <div style={{
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '12px',
}}>
  <h2>Batch Overview</h2>

  <button
    type="button"
    onClick={() => navigate('/organisation-admin/batches/add')}
    style={{
      padding: '11px 20px',
      backgroundColor: '#493347',
      color: '#fff',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontWeight: '600',
    }}
  >
    + Add Batch
  </button>
</div>
        <p>Manage learner groups and academic batches.</p>
        {showForm && (
  <form
    onSubmit={handleSaveBatch}
    style={{
      backgroundColor: '#F7F1EC',
      padding: '20px',
      borderRadius: '10px',
      marginTop: '20px',
      border: '1px solid #D9C8BD',
    }}
  >
    <h3>{editingBatchId ? 'Edit Batch' : 'Add New Batch'}</h3>

    <input
      type="text"
      placeholder="Batch Name *"
      value={batchName}
      onChange={(e) => setBatchName(e.target.value)}
      required
      style={{
        width: '100%',
        padding: '12px',
        margin: '10px 0',
        border: '1px solid #D9C8BD',
        borderRadius: '8px',
        boxSizing: 'border-box',
      }}
    />

    <input
      type="text"
      placeholder="Description"
      value={batchDescription}
      onChange={(e) => setBatchDescription(e.target.value)}
      style={{
        width: '100%',
        padding: '12px',
        margin: '10px 0',
        border: '1px solid #D9C8BD',
        borderRadius: '8px',
        boxSizing: 'border-box',
      }}
    />

    <input
      type="text"
      placeholder="Academic Year (e.g. 2026-2027) *"
      value={academicYear}
      onChange={(e) => setAcademicYear(e.target.value)}
      required
      style={{
        width: '100%',
        padding: '12px',
        margin: '10px 0',
        border: '1px solid #D9C8BD',
        borderRadius: '8px',
        boxSizing: 'border-box',
      }}
    />

    <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
      <button type="submit" style={{
        padding: '10px 20px',
        backgroundColor: '#493347',
        color: '#fff',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
      }}>
        {editingBatchId ? 'Update Batch' : 'Save Batch'}
      </button>

      <button
        type="button"
        onClick={() => setShowForm(false)}
        style={{
          padding: '10px 20px',
          backgroundColor: '#D9C8BD',
          color: '#302333',
          border: 'none',
          borderRadius: '8px',
          cursor: 'pointer',
        }}
      >
        Cancel
      </button>
    </div>
  </form>
)}

        <input
  type="text"
  placeholder="🔍 Search batches by name..."
  value={searchTerm}
  onChange={(e) => setSearchTerm(e.target.value)}
  style={{
    width: '100%',
    maxWidth: '450px',
    padding: '12px',
    margin: '15px 0',
    border: '1px solid #D9C8BD',
    borderRadius: '8px',
    fontSize: '14px',
    outline: 'none',
    backgroundColor: '#fff',
    color: '#302333',
  }}
/>

<div style={{ marginTop: '20px' }}>
  {batches
    .filter((batch) =>
      batch.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .map((batch) => (
      <div
        key={batch.id}
        style={{
          backgroundColor: '#fff',
          border: '1px solid #D9C8BD',
          borderRadius: '10px',
          padding: '18px',
          marginBottom: '12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '15px',
        }}
      >
        <div>
          <h3 style={{ color: '#493347', margin: '0 0 8px' }}>
            {batch.name}
          </h3>
          <p>{batch.description || 'No description provided'}</p>
          <span style={{ color: '#806D7B', fontSize: '14px' }}>
            Academic Year: {batch.academicYear}
          </span>
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
  <button
    type="button"
    onClick={() => {
      setEditingBatchId(batch.id)
      setBatchName(batch.name)
      setBatchDescription(batch.description)
      setAcademicYear(batch.academicYear)
      setShowForm(true)
    }}
    style={{
      padding: '8px 16px',
      backgroundColor: '#493347',
      color: '#fff',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
    }}
  >
    Edit
  </button>

  <button
    type="button"
    onClick={() => {
      if (window.confirm('Are you sure you want to delete this batch?')) {
        setBatches((previousBatches) =>
          previousBatches.filter((item) => item.id !== batch.id)
        )
      }
    }}
    style={{
      padding: '8px 16px',
      backgroundColor: '#B84040',
      color: '#fff',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
    }}
  >
    Delete
  </button>
</div>
        </div>
      </div>
    ))}
</div>
      </div>
    </div>
  )
}

export default OrganisationBatchManagement
