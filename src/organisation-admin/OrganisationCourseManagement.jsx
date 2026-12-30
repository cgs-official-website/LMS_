import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import OrganisationExportButton from '../components/OrganisationExportButton'

function OrganisationCourseManagement() {
    const navigate = useNavigate()
    const location = useLocation()
    const adminUser = JSON.parse(
      localStorage.getItem('nexoraUser') || 'null'
  )
  const adminUserId = adminUser?.id
  
    const [searchTerm, setSearchTerm] = useState('')
    const [loading, setLoading] = useState(false)
const [error, setError] = useState('')
  
    const [showForm, setShowForm] = useState(false)
    const [editingCourseId, setEditingCourseId] = useState(null)
  
    const [courseName, setCourseName] = useState('')
    const [courseDescription, setCourseDescription] = useState('')
    const [courseCategory, setCourseCategory] = useState('')
    const [courseDuration, setCourseDuration] = useState('')
    const [courses, setCourses] = useState([])
    async function fetchCourses() {
      const token = localStorage.getItem('nexoraToken')
    
      if (!token) {
        setError('Organisation Admin login is required to view courses.')
        return
      }
    
      setLoading(true)
      setError('')
    
      try {
        const response = await fetch(
          'http://localhost:5000/api/organisation-courses',
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )
    
        const data = await response.json()
    
        if (!response.ok) {
          throw new Error(data.message || 'Unable to load courses.')
        }
    
        setCourses(
          (data.courses || []).map((course) => ({
            ...course,
            name: course.title,
            description: course.description || '',
            category: course.category || '',
            duration: course.durationWeeks
              ? `${course.durationWeeks} Weeks`
              : 'Not specified',
          }))
        )
      } catch (err) {
        setError(err.message || 'Something went wrong while loading courses.')
      } finally {
        setLoading(false)
      }
    }
    function handleEditCourse(item) {
      setEditingCourseId(item.id)
      setCourseName(item.name)
      setCourseDescription(item.description)
      setCourseCategory(item.category)
      setCourseDuration(
        item.durationWeeks ? String(item.durationWeeks) : ''
      )
      setShowForm(true)
    }
  
    async function handleUpdateCourse(e) {
      e.preventDefault()
    
      if (
        !courseName.trim() ||
        !courseDescription.trim() ||
        !courseCategory.trim() ||
        !courseDuration.trim() ||
        !Number.isInteger(Number(courseDuration)) ||
        Number(courseDuration) <= 0
      ) {
        alert('Please enter valid course details and duration in weeks.')
        return
      }
    
      const token = localStorage.getItem('nexoraToken')
    
      if (!token) {
        setError('Organisation Admin login is required to update courses.')
        return
      }
    
      setLoading(true)
      setError('')
    
      try {
        const response = await fetch(
          `http://localhost:5000/api/organisation-courses/${editingCourseId}`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              title: courseName.trim(),
              description: courseDescription.trim(),
              category: courseCategory.trim(),
              durationWeeks: Number(courseDuration),
            }),
          }
        )
    
        const data = await response.json()
    
        if (!response.ok) {
          throw new Error(data.message || 'Unable to update course.')
        }
    
        await fetchCourses()
    
        setShowForm(false)
        setEditingCourseId(null)
        setCourseName('')
        setCourseDescription('')
        setCourseCategory('')
        setCourseDuration('')
      } catch (err) {
        setError(err.message || 'Something went wrong while updating the course.')
      } finally {
        setLoading(false)
      }
    }
  useEffect(() => {
    fetchCourses()
  }, [])
  async function handleDeleteCourse(id) {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this course?'
    )
  
    if (!confirmDelete) return
  
    const token = localStorage.getItem('nexoraToken')
  
    if (!token) {
      setError('Organisation Admin login is required to delete courses.')
      return
    }
  
    setLoading(true)
    setError('')
  
    try {
      const response = await fetch(
        `http://localhost:5000/api/organisation-courses/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )
  
      const data = await response.json()
  
      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete course.')
      }
  
      await fetchCourses()
  
    } catch (err) {
      setError(err.message || 'Something went wrong while deleting the course.')
    } finally {
      setLoading(false)
    }
  }
  const courseExportData = courses.map((course) => ({
    'Course Title': course.title || '',
    'Course Code': course.code || '',
    'Category': course.category || '',
    'Subject': course.subject || '',
    'Level': course.level || '',
    'Language': course.language || '',
    'Duration': course.durationWeeks
      ? `${course.durationWeeks} Weeks`
      : '',
    'Status': course.status || '',
    'Start Date': course.startDate
      ? new Date(course.startDate).toLocaleDateString()
      : '',
    'End Date': course.endDate
      ? new Date(course.endDate).toLocaleDateString()
      : '',
    'Certificate Enabled': course.certificateEnabled === true
      ? 'Yes'
      : course.certificateEnabled === false
        ? 'No'
        : '',
    'Passing Score': course.passingScore ?? '',
    'Created Date': course.createdAt
      ? new Date(course.createdAt).toLocaleDateString()
      : '',
  }))

  const courseExportColumns = Object.keys(courseExportData[0] || {}).filter(
    (column) =>
      courseExportData.some(
        (course) => course[column] !== '' && course[column] !== null
      )
  )

  const filteredCourseExportData = courseExportData.map((course) =>
    Object.fromEntries(
      courseExportColumns.map((column) => [column, course[column]])
    )
  )

  return (
    <div className="org-dashboard">
      <div className="org-dashboard-heading org-reports-heading">
        <div>
          <p className="org-login-label">ACADEMIC MANAGEMENT</p>
          <h1>Course Management</h1>
          <p>Create, view and manage your organisation's courses.</p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
  <button
    onClick={() => navigate('/organisation-admin/courses/add')}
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
    + Add Course
  </button>

  <OrganisationExportButton
  data={filteredCourseExportData}
  fileName="organisation-courses"
/>
</div>
      </div>

      <div className="org-user-management-card">
        <h2>Course Overview</h2>
        <p>Manage course details, learning content and assignments.</p>

        <input
  type="text"
  placeholder="🔍 Search courses by name..."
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
    onSubmit={handleUpdateCourse}
    style={{
      padding: '25px',
      marginTop: '20px',
      marginBottom: '20px',
      backgroundColor: '#F7F1EC',
      border: '1px solid #D9C8BD',
      borderRadius: '12px',
    }}
  >
    <h3 style={{ color: '#493347' }}>Edit Course</h3>

    <input
      type="text"
      placeholder="Course Name"
      value={courseName}
      onChange={(e) => setCourseName(e.target.value)}
      required
      style={{ width: '100%', padding: '12px', marginBottom: '12px', border: '1px solid #D9C8BD', borderRadius: '8px', boxSizing: 'border-box' }}
    />

    <textarea
      placeholder="Course Description"
      value={courseDescription}
      onChange={(e) => setCourseDescription(e.target.value)}
      style={{ width: '100%', padding: '12px', marginBottom: '12px', border: '1px solid #D9C8BD', borderRadius: '8px', boxSizing: 'border-box' }}
    />

    <input
      type="text"
      placeholder="Course Category"
      value={courseCategory}
      onChange={(e) => setCourseCategory(e.target.value)}
      required
      style={{ width: '100%', padding: '12px', marginBottom: '12px', border: '1px solid #D9C8BD', borderRadius: '8px', boxSizing: 'border-box' }}
    />

<input
  type="number"
  min="1"
  step="1"
  placeholder="Course Duration (Weeks)"
  value={courseDuration}
  onChange={(e) => setCourseDuration(e.target.value)}
  required
  style={{
    width: '100%',
    padding: '12px',
    marginBottom: '12px',
    border: '1px solid #D9C8BD',
    borderRadius: '8px',
    boxSizing: 'border-box',
  }}
/>

    <button
      type="submit"
      style={{
        padding: '10px 18px',
        backgroundColor: '#493347',
        color: '#fff',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
      }}
    >
      Update Course
    </button>

    <button
      type="button"
      onClick={() => {
        setShowForm(false)
        setEditingCourseId(null)
      }}
      style={{
        padding: '10px 18px',
        marginLeft: '10px',
        backgroundColor: '#D9C8BD',
        color: '#302333',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
      }}
    >
      Cancel
    </button>
  </form>
)}
{loading && (
  <p style={{ color: '#806D7B', marginTop: '20px' }}>
    Loading courses...
  </p>
)}

{error && (
  <p
    style={{
      color: '#A12B2B',
      backgroundColor: '#FCE8E6',
      padding: '12px',
      borderRadius: '8px',
      marginTop: '15px',
    }}
  >
    {error}
  </p>
)}
<div style={{ marginTop: '20px' }}>
  {courses
    .filter((item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .map((item) => {
      const isAdminOwned =
    Boolean(adminUserId) && item.createdById === adminUserId

      const assignments = item.assignments || []

      return (
        <div
          key={item.id}
          style={{
            padding: '20px',
            marginBottom: '15px',
            backgroundColor: '#fff',
            border: '1px solid #D9C8BD',
            borderRadius: '12px',
          }}
        >
          <h3 style={{ color: '#493347', marginTop: 0 }}>
            {item.name}
          </h3>

          <p>{item.description}</p>
          <p><strong>Category:</strong> {item.category}</p>
          <p><strong>Duration:</strong> {item.duration}</p>

          <p>
            <strong>Created by:</strong>{' '}
            {isAdminOwned
              ? 'Organisation Admin'
              : `Teacher – ${item.createdBy?.name || 'Unknown'}`}
          </p>

            <div
              style={{
                marginTop: '12px',
                padding: '12px',
                backgroundColor: '#F7F1EC',
                borderRadius: '8px',
              }}
            >
              <strong>Teacher Assignments</strong>

              {assignments.length === 0 ? (
                <p>No classes assigned yet.</p>
              ) : (
                assignments.map((assignment) => (
                  <div
                    key={assignment.id}
                    style={{
                      marginTop: '8px',
                      padding: '8px',
                      backgroundColor: '#fff',
                      borderRadius: '6px',
                    }}
                  >
                    <p>
                      <strong>Class:</strong>{' '}
                      {assignment.academicGroup?.name || 'Unknown'}
                    </p>

                    <p>
                      <strong>Assigned by:</strong>{' '}
                      {assignment.assignedBy?.name || 'Unknown'}
                    </p>
                  </div>
                ))
              )}
            </div>

          {isAdminOwned ? (
            <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
              <button
                onClick={() => handleEditCourse(item)}
                style={{
                  backgroundColor: '#493347',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '7px',
                  padding: '8px 18px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Edit
              </button>

              <button
                onClick={() => handleDeleteCourse(item.id)}
                style={{
                  backgroundColor: '#DC3545',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '7px',
                  padding: '8px 16px',
                  cursor: 'pointer',
                }}
              >
                Delete
              </button>
            </div>
          ) : (
            <p
              style={{
                marginTop: '15px',
                color: '#806D7B',
                fontWeight: '600',
              }}
            >
              Read-only course – managed by the teacher.
            </p>
          )}
        </div>
      )
    })}

  {courses.filter((item) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  ).length === 0 && <p>No courses found.</p>}
</div>
      </div>
    </div>
  )
}

export default OrganisationCourseManagement
