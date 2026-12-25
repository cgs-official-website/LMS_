
import { useEffect, useMemo, useState } from 'react'

const API_URL = '/api/instructor/assignments'

const courses = [
  'Full Stack Web Development',
  'Python Programming',
  'UI/UX Design Fundamentals',
]

const emptyForm = {
  title: '',
  course: courses[0],
  dueDate: '',
  points: '100',
  status: 'Active',
}

function InstructorAssignments() {
  const [assignments, setAssignments] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const getToken = () => localStorage.getItem('nexora_token')

  useEffect(() => {
    const controller = new AbortController()

    const fetchAssignments = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(API_URL, {
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
          signal: controller.signal,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load assignments.')
        }

        setAssignments(data.assignments || [])
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load assignments.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchAssignments()

    return () => controller.abort()
  }, [])

  const filteredAssignments = useMemo(() => {
    return assignments.filter((assignment) => {
      const matchesSearch =
        assignment.title.toLowerCase().includes(search.toLowerCase()) ||
        assignment.course.toLowerCase().includes(search.toLowerCase())

      const matchesStatus =
        statusFilter === 'All' || assignment.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [assignments, search, statusFilter])

  const activeCount = assignments.filter(
    (assignment) => assignment.status === 'Active'
  ).length

  const closedCount = assignments.filter(
    (assignment) => assignment.status === 'Closed'
  ).length

  const totalSubmissions = assignments.reduce(
    (total, assignment) => total + (assignment.submissions || 0),
    0
  )

  const openAddForm = () => {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
    setError('')
  }

  const openEditForm = (assignment) => {
    setEditingId(assignment.id)
    setForm({
      title: assignment.title,
      course: assignment.course,
      dueDate: assignment.dueDate,
      points: String(assignment.points),
      status: assignment.status,
    })
    setShowForm(true)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      setError('')

      const assignmentData = {
        ...form,
        points: Number(form.points),
      }

      const isEditing = editingId !== null

      const response = await fetch(
        isEditing ? `${API_URL}/${editingId}` : API_URL,
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify(assignmentData),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save assignment.')
      }

      if (isEditing) {
        setAssignments((current) =>
          current.map((assignment) =>
            assignment.id === editingId ? data.assignment : assignment
          )
        )
      } else {
        setAssignments((current) => [
          data.assignment,
          ...current,
        ])
      }

      setForm(emptyForm)
      setEditingId(null)
      setShowForm(false)
    } catch (err) {
      setError(err.message || 'Unable to save assignment.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this assignment?')) {
      return
    }

    try {
      setError('')

      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete assignment.')
      }

      setAssignments((current) =>
        current.filter((assignment) => assignment.id !== id)
      )
    } catch (err) {
      setError(err.message || 'Unable to delete assignment.')
    }
  }

  return (
    <div className="instructor-assignments-page">
      <header className="instructor-page-header">
        <div>
          <span className="instructor-eyebrow">INSTRUCTOR WORKSPACE</span>
          <h1>Assignment Management</h1>
          <p>Create assignments and monitor learner submissions.</p>
        </div>
        <span className="instructor-header-label">TASK MANAGEMENT</span>
      </header>

      <section className="instructor-assignments-banner">
        <div>
          <span>ASSIGNMENT WORKSPACE</span>
          <h2>Turn learning into practical achievement.</h2>
          <p>
            Create meaningful tasks, set deadlines and track
            learner participation across your courses.
          </p>
        </div>
        <div className="instructor-assignments-banner-icon">✎</div>
      </section>

      <section className="instructor-assignments-stats">
        <div className="instructor-assignment-stat">
          <span>Total Assignments</span>
          <strong>{assignments.length}</strong>
          <small>Across your courses</small>
        </div>
        <div className="instructor-assignment-stat">
          <span>Active Assignments</span>
          <strong>{activeCount}</strong>
          <small>Currently accepting work</small>
        </div>
        <div className="instructor-assignment-stat">
          <span>Closed Assignments</span>
          <strong>{closedCount}</strong>
          <small>Submission period ended</small>
        </div>
        <div className="instructor-assignment-stat">
          <span>Total Submissions</span>
          <strong>{totalSubmissions}</strong>
          <small>Received from learners</small>
        </div>
      </section>

      <section className="instructor-assignments-section">
        <div className="instructor-assignments-heading">
          <div>
            <h2>Course Assignments</h2>
            <p>Manage deadlines, marks and assignment status.</p>
          </div>
          <button
            className="instructor-assignment-add-btn"
            onClick={openAddForm}
          >
            + Create Assignment
          </button>
        </div>

        {error && (
          <div className="instructor-assignment-empty">
            <p>{error}</p>
          </div>
        )}

        {showForm && (
          <form
            className="instructor-assignment-form"
            onSubmit={handleSubmit}
          >
            <div>
              <h2>
                {editingId !== null ? 'Edit Assignment' : 'Create New Assignment'}
              </h2>
              <p>Enter the assignment information below.</p>
            </div>

            <div className="instructor-assignment-form-grid">
              <label>
                Assignment Title
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                  placeholder="Enter assignment title"
                  required
                />
              </label>

              <label>
                Course
                <select
                  value={form.course}
                  onChange={(e) =>
                    setForm({ ...form, course: e.target.value })
                  }
                >
                  {courses.map((course) => (
                    <option key={course} value={course}>
                      {course}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Due Date
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) =>
                    setForm({ ...form, dueDate: e.target.value })
                  }
                  required
                />
              </label>

              <label>
                Maximum Points
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={form.points}
                  onChange={(e) =>
                    setForm({ ...form, points: e.target.value })
                  }
                  required
                />
              </label>

              <label>
                Assignment Status
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value })
                  }
                >
                  <option>Active</option>
                  <option>Closed</option>
                </select>
              </label>
            </div>

            <div className="instructor-assignment-form-actions">
              <button
                type="submit"
                className="instructor-assignment-add-btn"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Save Changes'
                    : 'Create Assignment'}
              </button>

              <button
                type="button"
                className="instructor-assignment-cancel-btn"
                onClick={() => {
                  setShowForm(false)
                  setEditingId(null)
                  setForm(emptyForm)
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="instructor-assignments-controls">
          <input
            type="search"
            placeholder="Search assignments or courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option>All</option>
            <option>Active</option>
            <option>Closed</option>
          </select>
        </div>

        <div className="instructor-assignments-list">
          {loading ? (
            <div className="instructor-assignment-empty">
              <h3>Loading assignments...</h3>
            </div>
          ) : filteredAssignments.length > 0 ? (
            filteredAssignments.map((assignment) => (
              <article
                className="instructor-assignment-card"
                key={assignment.id}
              >
                <div className="instructor-assignment-icon">✎</div>

                <div className="instructor-assignment-info">
                  <span className="instructor-assignment-type">
                    COURSE ASSIGNMENT
                  </span>
                  <h3>{assignment.title}</h3>
                  <p>{assignment.course}</p>

                  <div className="instructor-assignment-meta">
                    <span>Due: {assignment.dueDate}</span>
                    <span>{assignment.points} points</span>
                    <span>
                      {assignment.submissions || 0}/
                      {assignment.totalLearners || 0} submissions
                    </span>
                  </div>
                </div>

                <span
                  className={`instructor-assignment-status ${
                    assignment.status === 'Active' ? 'active' : 'closed'
                  }`}
                >
                  {assignment.status}
                </span>

                <div className="instructor-assignment-actions">
                  <button onClick={() => openEditForm(assignment)}>
                    Edit
                  </button>
                  <button
                    className="delete"
                    onClick={() => handleDelete(assignment.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="instructor-assignment-empty">
              <h3>No assignments found</h3>
              <p>Try changing your search or status filter.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default InstructorAssignments
