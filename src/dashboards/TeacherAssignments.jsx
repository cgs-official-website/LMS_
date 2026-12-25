
import { useEffect, useState } from 'react'

const emptyForm = {
  title: '',
  course: '',
  dueDate: '',
  totalMarks: '',
}

function TeacherAssignments() {
  const [assignments, setAssignments] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [formData, setFormData] = useState(emptyForm)

  useEffect(() => {
    const controller = new AbortController()

    const loadAssignments = async () => {
      try {
        const token = localStorage.getItem('nexora_token')

        const response = await fetch('/api/teacher/assignments', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load assignments')
        }

        setAssignments(
          Array.isArray(data.assignments) ? data.assignments : []
        )
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Unable to load assignments:', error)
        }
      }
    }

    loadAssignments()

    return () => controller.abort()
  }, [])

  const handleAddAssignment = async (event) => {
    event.preventDefault()

    try {
      const token = localStorage.getItem('nexora_token')

      const response = await fetch('/api/teacher/assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: formData.title.trim(),
          course: formData.course.trim(),
          dueDate: formData.dueDate,
          totalMarks: Number(formData.totalMarks),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to create assignment')
      }

      setAssignments((previous) => [
        ...previous,
        data.assignment,
      ])

      setFormData(emptyForm)
      setShowForm(false)
      alert('Assignment created successfully!')
    } catch (error) {
      alert(error.message)
    }
  }

  const handleDeleteAssignment = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this assignment?'
    )

    if (!confirmed) return

    try {
      const token = localStorage.getItem('nexora_token')

      const response = await fetch(
        `/api/teacher/assignments/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete assignment')
      }

      setAssignments((previous) =>
        previous.filter((assignment) => assignment.id !== id)
      )

      alert('Assignment deleted successfully!')
    } catch (error) {
      alert(error.message)
    }
  }

  const filteredAssignments = assignments.filter((assignment) =>
    `${assignment.title || ''} ${assignment.course || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  return (
    <div className="teacher-dashboard teacher-assignments-page">

      <header className="dashboard-header">
        <h1>Assignments</h1>
        <p>Create and manage assignments for your courses.</p>
      </header>

      <section className="dashboard-overview">

        <div className="dashboard-card">
          <h3>{assignments.length}</h3>
          <p>Total Assignments</p>
        </div>

        <div className="dashboard-card">
          <h3>
            {assignments.filter(
              (item) => item.status === 'Active'
            ).length}
          </h3>
          <p>Active Assignments</p>
        </div>

      </section>

      <section className="teacher-courses-section">

        <div
          className="teacher-courses-toolbar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <h2>Assignment List</h2>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginLeft: 'auto',
            }}
          >
            <input
              type="search"
              placeholder="Search assignments..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <button
              type="button"
              onClick={() => {
                if (showForm) {
                  setShowForm(false)
                  setFormData(emptyForm)
                } else {
                  setFormData(emptyForm)
                  setShowForm(true)
                }
              }}
            >
              {showForm ? 'Cancel' : '+ Create Assignment'}
            </button>
          </div>
        </div>

        {showForm && (
          <form
            className="teacher-course-form"
            onSubmit={handleAddAssignment}
          >
            <h2>Create New Assignment</h2>

            <label>Assignment Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  title: event.target.value,
                })
              }
              required
            />

            <label>Course Name</label>
            <input
              type="text"
              value={formData.course}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  course: event.target.value,
                })
              }
              required
            />

            <label>Due Date</label>
            <input
              type="date"
              value={formData.dueDate}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  dueDate: event.target.value,
                })
              }
              required
            />

            <label>Total Marks</label>
            <input
              type="number"
              min="1"
              value={formData.totalMarks}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  totalMarks: event.target.value,
                })
              }
              required
            />

            <button type="submit">
              Save Assignment
            </button>
          </form>
        )}

        <div className="teacher-course-list">

          {filteredAssignments.length > 0 ? (
            filteredAssignments.map((assignment) => (
              <article
                className="teacher-course-card assignment-card"
                key={assignment.id}
              >

                <div className="assignment-icon">
                  <span>📝</span>
                </div>

                <div className="assignment-card-content">

                  <span className="teacher-course-category">
                    {assignment.status || 'Active'}
                  </span>

                  <h3>{assignment.title}</h3>

                  <p className="assignment-course-name">
                    📚 {assignment.course}
                  </p>

                  <div className="assignment-meta">
                    <span>📅 Due: {assignment.dueDate}</span>
                    <span>🎯 Total Marks: {assignment.totalMarks}</span>
                  </div>

                </div>

                <div className="teacher-course-actions">
                  <button
                    type="button"
                    className="course-action-btn"
                    onClick={() =>
                      handleDeleteAssignment(assignment.id)
                    }
                  >
                    Delete
                  </button>
                </div>

              </article>
            ))
          ) : (
            <p>No assignments found.</p>
          )}

        </div>

      </section>
    </div>
  )
}

export default TeacherAssignments
