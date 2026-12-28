
import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import OrganisationExportButton from '../components/OrganisationExportButton'

function OrganisationClassManagement() {
    const navigate = useNavigate()
    const location = useLocation()
  
    const [searchTerm, setSearchTerm] = useState('')
  
    const [classes, setClasses] = useState([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState('')
useEffect(() => {
  const fetchClasses = async () => {
    try {
      const token = localStorage.getItem('nexoraToken')

      const response = await fetch(
        'http://localhost:5000/api/academic-groups',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to fetch classes')
      }

      setClasses(data.classes || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  fetchClasses()
}, [])
    const [showForm, setShowForm] = useState(false)
    const [editingClassId, setEditingClassId] = useState(null)
  
    const [className, setClassName] = useState('')
    const [classDescription, setClassDescription] = useState('')
    const [academicYear, setAcademicYear] = useState('')
    function handleDeleteClass(id) {
        const confirmDelete = window.confirm(
          'Are you sure you want to delete this class?'
        )
      
        if (!confirmDelete) return
      
        setClasses((previousClasses) =>
          previousClasses.filter((item) => item.id !== id)
        )
      }
    function handleEditClass(item) {
        setEditingClassId(item.id)
        setClassName(item.name)
        setClassDescription(item.description)
        setAcademicYear(item.academicYear)
        setShowForm(true)
      }
      
      function handleUpdateClass(e) {
        e.preventDefault()
      
        if (!className.trim() || !academicYear.trim()) {
          alert('Please enter the class name and academic year.')
          return
        }
      
        setClasses((previousClasses) =>
          previousClasses.map((item) =>
            item.id === editingClassId
              ? {
                  ...item,
                  name: className.trim(),
                  description: classDescription.trim(),
                  academicYear: academicYear.trim(),
                }
              : item
          )
        )
      
        setShowForm(false)
        setEditingClassId(null)
        setClassName('')
        setClassDescription('')
        setAcademicYear('')
      }
    useEffect(() => {
        const newClass = location.state?.newClass
      
        if (newClass) {
          setClasses((previousClasses) => {
            const alreadyExists = previousClasses.some(
              (item) => item.id === newClass.id
            )
      
            if (alreadyExists) return previousClasses
      
            return [...previousClasses, newClass]
          })
      
          navigate('/organisation-admin/classes', { replace: true, state: {} })
        }
      }, [location.state, navigate])
      

  return (
    <div className="org-dashboard">
      <div className="org-dashboard-heading org-reports-heading">
        <div>
          <p className="org-login-label">ACADEMIC MANAGEMENT</p>
          <h1>Class Management</h1>
          <p>Create, view and manage your organisation's classes.</p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
  <button
    onClick={() => navigate('/organisation-admin/classes/add')}
    style={{
      padding: '11px 18px',
      backgroundColor: '#493347',
      color: '#fff',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontWeight: '600',
    }}
  >
    + Add Class
  </button>

  <OrganisationExportButton
    data={classes}
    fileName="organisation-classes"
  />
</div>
      </div>

      <div className="org-user-management-card">
        <h2>Class Overview</h2>
        <p>Manage classes, sections and classroom groups.</p>
        


        <input
  type="text"
  placeholder="🔍 Search classes by name..."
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
{showForm && (
  <form
    onSubmit={handleUpdateClass}
    style={{
      padding: '20px',
      marginTop: '20px',
      marginBottom: '20px',
      backgroundColor: '#F7F1EC',
      border: '1px solid #D9C8BD',
      borderRadius: '10px',
    }}
  >
    <h3 style={{ color: '#493347' }}>Edit Class</h3>

    <input
      type="text"
      placeholder="Class Name"
      value={className}
      onChange={(e) => setClassName(e.target.value)}
      required
      style={{ width: '100%', padding: '12px', marginBottom: '12px', border: '1px solid #D9C8BD', borderRadius: '8px' }}
    />

    <input
      type="text"
      placeholder="Description"
      value={classDescription}
      onChange={(e) => setClassDescription(e.target.value)}
      style={{ width: '100%', padding: '12px', marginBottom: '12px', border: '1px solid #D9C8BD', borderRadius: '8px' }}
    />

    <input
      type="text"
      placeholder="Academic Year"
      value={academicYear}
      onChange={(e) => setAcademicYear(e.target.value)}
      required
      style={{ width: '100%', padding: '12px', marginBottom: '12px', border: '1px solid #D9C8BD', borderRadius: '8px' }}
    />

    <button type="submit" style={{ padding: '10px 18px', backgroundColor: '#493347', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
      Update Class
    </button>

    <button
      type="button"
      onClick={() => setShowForm(false)}
      style={{ padding: '10px 18px', marginLeft: '10px', backgroundColor: '#D9C8BD', color: '#302333', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
    >
      Cancel
    </button>
  </form>
)}
<div style={{ marginTop: '20px' }}>
{loading && <p>Loading classes...</p>}

{error && <p style={{ color: 'red' }}>{error}</p>}
  {classes
    .filter((item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .map((item) => (
      <div
        key={item.id}
        style={{
          padding: '18px',
          marginBottom: '12px',
          backgroundColor: '#fff',
          border: '1px solid #D9C8BD',
          borderRadius: '10px',
        }}
      >
        <h3 style={{ color: '#493347', margin: '0 0 8px' }}>
          {item.name}
        </h3>

        <p>{item.description}</p>

        <p>
          **Academic Year:** {item.academicYear}
        </p>
        <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
  <button
    onClick={() => handleEditClass(item)}
    style={{
      padding: '8px 16px',
      backgroundColor: '#493347',
      color: '#fff',
      border: 'none',
      borderRadius: '7px',
      cursor: 'pointer',
    }}
  >
    Edit
  </button>
  <button
  onClick={() => handleDeleteClass(item.id)}
  style={{
    padding: '8px 16px',
    backgroundColor: '#DC3545',
    color: '#fff',
    border: 'none',
    borderRadius: '7px',
    cursor: 'pointer',
  }}
>
  Delete
</button>
</div>
      </div>
    ))}

  {classes.filter((item) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  ).length === 0 && (
    <p>No classes found.</p>
  )}
</div>
      </div>
    </div>
  )
}

export default OrganisationClassManagement
