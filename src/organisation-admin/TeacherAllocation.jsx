
import { useState, useEffect } from 'react'

function TeacherAllocation() {
  const [classes, setClasses] = useState([])
  const [teachers, setTeachers] = useState([])
  const [allocations, setAllocations] = useState([])

  const [selectedClass, setSelectedClass] = useState('')
  const [selectedTeacher, setSelectedTeacher] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const token = localStorage.getItem('nexoraToken')

  const headers = {
    Authorization: `Bearer ${token}`,
  }

  const fetchAllocationData = async () => {
    try {
      setLoading(true)
      setError('')

      const [classResponse, teacherResponse, allocationResponse] =
        await Promise.all([
          fetch('http://localhost:5000/api/academic-groups', { headers }),
          fetch('http://localhost:5000/api/teacher-class-allocations/teachers', { headers }),
          fetch('http://localhost:5000/api/teacher-class-allocations', { headers }),
        ])

      const classData = await classResponse.json()
      const teacherData = await teacherResponse.json()
      const allocationData = await allocationResponse.json()

      if (!classResponse.ok) {
        throw new Error(classData.message || 'Unable to fetch classes')
      }

      if (!teacherResponse.ok) {
        throw new Error(teacherData.message || 'Unable to fetch teachers')
      }

      if (!allocationResponse.ok) {
        throw new Error(allocationData.message || 'Unable to fetch allocations')
      }

      setClasses(classData.classes || [])
      setTeachers(teacherData.teachers || [])
      setAllocations(allocationData.allocations || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAllocationData()
  }, [])

  const isClassAllocated = (classId) =>
    allocations.some(
      (allocation) =>
        allocation.academicGroupId === classId ||
        allocation.academicGroup?.id === classId
    )

  const handleAssignTeacher = async (e) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (!selectedClass || !selectedTeacher) {
      setError('Please select both a class and a teacher.')
      return
    }

    if (isClassAllocated(selectedClass)) {
      setError('This class already has an allocated teacher.')
      return
    }

    try {
      setSaving(true)

      const response = await fetch(
        'http://localhost:5000/api/teacher-class-allocations',
        {
          method: 'POST',
          headers: {
            ...headers,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            academicGroupId: selectedClass,
            teacherId: selectedTeacher,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Teacher allocation failed.')
      }

      setSuccess('Teacher allocated successfully!')
      setSelectedClass('')
      setSelectedTeacher('')

      await fetchAllocationData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const availableClasses = classes.filter(
    (classItem) =>
      !isClassAllocated(classItem.id)
  )

  return (
    <div className="org-dashboard">

      <div className="org-dashboard-heading">
        <div>
          <p className="org-login-label">ACADEMIC MANAGEMENT</p>
          <h1>Teacher Allocation</h1>
          <p>Assign and manage teachers for your organisation's classes.</p>
        </div>
      </div>

      {error && (
        <div className="org-error-message">{error}</div>
      )}

      {success && (
        <div className="org-success-message">{success}</div>
      )}

      {loading ? (
        <div className="org-user-management-card">
          Loading allocation data...
        </div>
      ) : (
        <>
          <div
            className="org-user-management-card"
            style={{ marginBottom: '24px' }}
          >
            <h2>Assign Teacher to Class</h2>
            <p>Select a class and assign one teacher to it.</p>

            <form
              onSubmit={handleAssignTeacher}
              style={{
                maxWidth: '650px',
                marginTop: '25px',
              }}
            >
              <div style={{ marginBottom: '20px' }}>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '9px',
                    fontWeight: '600',
                    color: '#302333',
                  }}
                >
                  Select Class
                </label>

                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '13px',
                    border: '1px solid #D9C8BD',
                    borderRadius: '8px',
                    background: '#fff',
                  }}
                >
                  <option value="">Choose a class</option>

                  {availableClasses.map((classItem) => (
                    <option key={classItem.id} value={classItem.id}>
                      {classItem.name}
                    </option>
                  ))}
                </select>

                {availableClasses.length === 0 && (
                  <p style={{ color: '#8B777F', fontSize: '13px' }}>
                    All available classes already have allocated teachers.
                  </p>
                )}
              </div>

              <div style={{ marginBottom: '25px' }}>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '9px',
                    fontWeight: '600',
                    color: '#302333',
                  }}
                >
                  Select Teacher
                </label>

                <select
                  value={selectedTeacher}
                  onChange={(e) => setSelectedTeacher(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '13px',
                    border: '1px solid #D9C8BD',
                    borderRadius: '8px',
                    background: '#fff',
                  }}
                >
                  <option value="">Choose a teacher</option>

                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.name} — {teacher.email}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={
                  saving ||
                  availableClasses.length === 0 ||
                  teachers.length === 0
                }
                style={{
                  background: '#493347',
                  color: '#fff',
                  border: 'none',
                  padding: '13px 25px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  opacity: saving ? 0.6 : 1,
                }}
              >
                {saving ? 'Assigning...' : '+ Assign Teacher'}
              </button>
            </form>
          </div>

          <div className="org-user-management-card">
            <h2>Current Teacher Allocations</h2>
            <p>Overview of teachers assigned to each class.</p>

            {allocations.length === 0 ? (
              <p style={{ marginTop: '20px' }}>
                No teacher allocations found yet.
              </p>
            ) : (
              <div style={{ overflowX: 'auto', marginTop: '20px' }}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    textAlign: 'left',
                  }}
                >
                  <thead>
                    <tr style={{ background: '#F7F1EC' }}>
                      <th style={{ padding: '14px' }}>Class</th>
                      <th style={{ padding: '14px' }}>Teacher</th>
                      <th style={{ padding: '14px' }}>Email</th>
                      <th style={{ padding: '14px' }}>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {allocations.map((allocation) => (
                      <tr
                        key={allocation.id}
                        style={{ borderBottom: '1px solid #D9C8BD' }}
                      >
                        <td style={{ padding: '14px' }}>
                          {allocation.academicGroup?.name || 'Class'}
                        </td>

                        <td style={{ padding: '14px' }}>
                          {allocation.teacher?.name || 'Teacher'}
                        </td>

                        <td style={{ padding: '14px' }}>
                          {allocation.teacher?.email || '—'}
                        </td>

                        <td style={{ padding: '14px' }}>
                          <span style={{ color: '#39835B', fontWeight: '600' }}>
                            Allocated
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default TeacherAllocation
