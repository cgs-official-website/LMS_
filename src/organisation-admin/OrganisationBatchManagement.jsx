
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import OrganisationExportButton from '../components/OrganisationExportButton'

function OrganisationBatchManagement() {
  const navigate = useNavigate()
  const token = localStorage.getItem('nexoraToken')

  const [searchTerm, setSearchTerm] = useState('')
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingBatchId, setEditingBatchId] = useState(null)

  const [batchName, setBatchName] = useState('')
  const [batchDescription, setBatchDescription] = useState('')
  const [academicYear, setAcademicYear] = useState('')

  const fetchBatches = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(
        'http://localhost:5000/api/academic-groups?groupType=BATCH',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load batches.')
      }

      setBatches(data.classes || [])
    } catch (err) {
      setError(err.message || 'Unable to load batches.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchBatches()
  }, [fetchBatches])

  function resetForm() {
    setBatchName('')
    setBatchDescription('')
    setAcademicYear('')
    setEditingBatchId(null)
    setShowForm(false)
  }

  async function handleSaveBatch(e) {
    e.preventDefault()

    if (!batchName.trim() || !academicYear.trim()) {
      setError('Please enter the batch name and academic year.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const isEditing = Boolean(editingBatchId)

      const response = await fetch(
        isEditing
          ? `http://localhost:5000/api/academic-groups/${editingBatchId}`
          : 'http://localhost:5000/api/academic-groups',
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: batchName.trim(),
            description: batchDescription.trim(),
            academicYear: academicYear.trim(),
            groupType: 'BATCH',
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save batch.')
      }

      resetForm()
      await fetchBatches()
    } catch (err) {
      setError(err.message || 'Unable to save batch.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteBatch(batchId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this batch?'
    )

    if (!confirmed) return

    try {
      setError('')

      const response = await fetch(
        `http://localhost:5000/api/academic-groups/${batchId}?groupType=BATCH`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete batch.')
      }

      await fetchBatches()
    } catch (err) {
      setError(err.message || 'Unable to delete batch.')
    }
  }

  const filteredBatches = batches.filter((batch) =>
    batch.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="org-dashboard">
      <div className="org-dashboard-heading org-reports-heading">
        <div>
          <p className="org-login-label">ACADEMIC MANAGEMENT</p>
          <h1>Batch Management</h1>
          <p>Create, view and manage your organisation's batches.</p>
        </div>

        <OrganisationExportButton
          data={batches}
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

        {error && (
          <p style={{
            color: '#B84040',
            backgroundColor: '#FCEEEE',
            padding: '12px',
            borderRadius: '8px',
          }}>
            {error}
          </p>
        )}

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
            <h3>Edit Batch</h3>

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
              <button
                type="submit"
                disabled={saving}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#493347',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
              >
                {saving ? 'Saving...' : 'Update Batch'}
              </button>

              <button
                type="button"
                onClick={resetForm}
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
          placeholder="Search batches by name..."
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
          {loading ? (
            <p>Loading batches...</p>
          ) : filteredBatches.length === 0 ? (
            <p style={{ color: '#806D7B' }}>
              {batches.length === 0
                ? 'No batches found. Add your first batch.'
                : 'No batches match your search.'}
            </p>
          ) : (
            filteredBatches.map((batch) => (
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
                    Academic Year: {batch.academicYear || 'Not specified'}
                  </span>

                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBatchId(batch.id)
                        setBatchName(batch.name || '')
                        setBatchDescription(batch.description || '')
                        setAcademicYear(batch.academicYear || '')
                        setShowForm(true)
                        setError('')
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
                      onClick={() => handleDeleteBatch(batch.id)}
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
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default OrganisationBatchManagement
