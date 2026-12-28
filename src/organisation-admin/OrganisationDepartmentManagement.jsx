import { useEffect, useState } from 'react'
import OrganisationExportButton from '../components/OrganisationExportButton'

function OrganisationDepartmentManagement() {
  const [showDepartmentForm, setShowDepartmentForm] = useState(false)

  const [departments, setDepartments] = useState([])
  const [departmentName, setDepartmentName] = useState('')
  const [departmentDescription, setDepartmentDescription] = useState('')
  const [editingDepartmentId, setEditingDepartmentId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
const [searchTerm, setSearchTerm] = useState('')

  const token = localStorage.getItem('nexoraToken')
  const filteredDepartments = departments.filter((department) =>
    department.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (department.description || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  useEffect(() => {
    const fetchDepartments = async () => {
      setLoading(true)
      setError('')

      try {
        if (!token) {
          throw new Error('Please log in with an Organisation Admin account.')
        }

        const response = await fetch('http://localhost:5000/api/departments', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Failed to load departments.')
        }

        setDepartments(data.departments || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchDepartments()
  }, [])

  const handleSaveDepartment = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!departmentName.trim()) {
      setError('Please enter a department name.')
      return
    }

    try {
      setLoading(true)

      const isEditing = Boolean(editingDepartmentId)

      const response = await fetch(
        isEditing
          ? `http://localhost:5000/api/departments/${editingDepartmentId}`
          : 'http://localhost:5000/api/departments',
        {
          method: isEditing ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: departmentName.trim(),
            description: departmentDescription.trim(),
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to save department.')
      }

      if (isEditing) {
        setDepartments((previous) =>
          previous.map((department) =>
            department.id === editingDepartmentId
              ? data.department
              : department
          )
        )
        setSuccess('Department updated successfully.')
      } else {
        setDepartments((previous) => [data.department, ...previous])
        setSuccess('Department added successfully.')
      }

      setDepartmentName('')
      setDepartmentDescription('')
      setEditingDepartmentId(null)
      setShowDepartmentForm(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleEditDepartment = (department) => {
    setEditingDepartmentId(department.id)
    setDepartmentName(department.name)
    setDepartmentDescription(department.description || '')
    setError('')
    setSuccess('')
  }

  const handleDeleteDepartment = async (departmentId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this department?'
    )

    if (!confirmed) return

    try {
      setLoading(true)
      setError('')
      setSuccess('')

      const response = await fetch(
        `http://localhost:5000/api/departments/${departmentId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete department.')
      }

      setDepartments((previous) =>
        previous.filter((department) => department.id !== departmentId)
      )

      if (editingDepartmentId === departmentId) {
        setEditingDepartmentId(null)
        setDepartmentName('')
        setDepartmentDescription('')
      }

      setSuccess('Department deleted successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="org-dashboard">
      <div className="org-dashboard-heading org-reports-heading">
        <div>
          <p className="org-login-label">ACADEMIC MANAGEMENT</p>
          <h1>Department Management</h1>
          <p>Create, view and manage your organisation's departments.</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
  <button
    type="button"
    onClick={() => {
      setShowDepartmentForm(true)
      setEditingDepartmentId(null)
      setDepartmentName('')
      setDepartmentDescription('')
      setError('')
      setSuccess('')
    }}
    style={{
      backgroundColor: '#493347',
      color: '#fff',
      border: 'none',
      padding: '10px 16px',
      borderRadius: '8px',
      cursor: 'pointer',
    }}
  >
    + Add Department
  </button>

  <OrganisationExportButton
    data={departments}
    fileName="organisation-departments"
  />
</div>
      </div>

      <div className="org-user-management-card">

        <h2>🏢 Manage Departments</h2>
        <p>Add departments and maintain your organisation's academic structure.</p>

        {error && <p className="org-error-message">{error}</p>}
        {success && <p className="org-success-message">{success}</p>}
        {(showDepartmentForm || editingDepartmentId) && (

        <form
          className="org-department-form"
          onSubmit={handleSaveDepartment}
        >
          <input
            type="text"
            placeholder="Department name"
            value={departmentName}
            onChange={(e) => setDepartmentName(e.target.value)}
          />

          <textarea
            placeholder="Department description (optional)"
            value={departmentDescription}
            onChange={(e) => setDepartmentDescription(e.target.value)}
          />

          <button type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : editingDepartmentId
                ? 'Save Changes'
                : '+ Add Department'}
          </button>

          {editingDepartmentId && (
            <button
              type="button"
              onClick={() => {
                setEditingDepartmentId(null)
                setShowDepartmentForm(false)
                setDepartmentName('')
                setDepartmentDescription('')
                setError('')
                setSuccess('')
                setShowDepartmentForm(false)
              }}
            >
              Cancel
            </button>
          )}
        </form>
        )}
      </div>

      <div className="org-user-management-card">
  <h2>Department List</h2>

  <input
    type="text"
    placeholder="🔍 Search departments by name or description..."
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
    }}
  />

        {loading && <p>Loading...</p>}

        {!loading && departments.length === 0 && !error && (
  <p>No departments found yet. Add your first department.</p>
)}

{!loading && departments.length > 0 && filteredDepartments.length === 0 && (
  <p>No matching departments found. Try another search.</p>
)}

        <div className="org-department-list">
        {filteredDepartments.map((department) => (
            <div
              key={department.id}
              className="org-department-list-item"
            >
              <div>
                <h3>{department.name}</h3>
                <p>{department.description || 'No description provided'}</p>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleEditDepartment(department)}
              >
                ✏️ Edit
              </button>

              <button
                type="button"
                className="org-delete-button"
                disabled={loading}
                onClick={() => handleDeleteDepartment(department.id)}
              >
                🗑️ Delete
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default OrganisationDepartmentManagement
