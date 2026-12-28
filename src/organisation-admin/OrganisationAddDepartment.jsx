
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

function OrganisationAddDepartment() {
  const navigate = useNavigate()

  const [departmentName, setDepartmentName] = useState('')
  const [departmentDescription, setDepartmentDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!departmentName.trim()) {
      setError('Please enter a department name.')
      return
    }

    const token = localStorage.getItem('nexoraToken')

    if (!token) {
      setError('Please log in with an Organisation Admin account.')
      return
    }

    try {
      setLoading(true)

      const response = await fetch('http://localhost:5000/api/departments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: departmentName.trim(),
          description: departmentDescription.trim(),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to add department.')
      }

      navigate('/organisation-admin/departments', {
        state: { success: 'Department added successfully.' },
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="org-dashboard">
      <div className="org-dashboard-heading">
        <div>
          <p className="org-login-label">ACADEMIC MANAGEMENT</p>
          <h1>Add Department</h1>
          <p>Create a new department for your organisation.</p>
        </div>
      </div>

      <div className="org-user-management-card">
        <button
          type="button"
          onClick={() => navigate('/organisation-admin/departments')}
        >
          ← Back to Departments
        </button>

        <h2>Department Details</h2>

        {error && <p className="org-error-message">{error}</p>}

        <form className="org-department-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Department name"
            value={departmentName}
            onChange={(e) => setDepartmentName(e.target.value)}
            required
          />

          <textarea
            placeholder="Department description (optional)"
            value={departmentDescription}
            onChange={(e) => setDepartmentDescription(e.target.value)}
          />

          <button type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Save Department'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default OrganisationAddDepartment
