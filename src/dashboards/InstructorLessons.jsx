
import { useEffect, useMemo, useState } from 'react'

const courses = [
  'Full Stack Web Development',
  'Python Programming',
  'UI/UX Design Fundamentals',
]

const emptyForm = {
  title: '',
  course: courses[0],
  type: 'Video',
  duration: '',
  status: 'Draft',
}

function InstructorLessons() {
  const [lessons, setLessons] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)

  // Load lessons from backend
  useEffect(() => {
    const controller = new AbortController()

    const fetchLessons = async () => {
      try {
        setLoading(true)
        setError('')

        const token = localStorage.getItem('nexora_token')

        const response = await fetch('/api/instructor/lessons', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load lessons.')
        }

        setLessons(data.lessons || [])
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load lessons.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchLessons()

    return () => controller.abort()
  }, [])

  const filteredLessons = useMemo(() => {
    return lessons.filter((lesson) => {
      const matchesSearch =
        lesson.title.toLowerCase().includes(search.toLowerCase()) ||
        lesson.course.toLowerCase().includes(search.toLowerCase())

      const matchesStatus =
        statusFilter === 'All' || lesson.status === statusFilter

      const matchesType =
        typeFilter === 'All' || lesson.type === typeFilter

      return matchesSearch && matchesStatus && matchesType
    })
  }, [lessons, search, statusFilter, typeFilter])

  const publishedCount = lessons.filter(
    (lesson) => lesson.status === 'Published'
  ).length

  const draftCount = lessons.filter(
    (lesson) => lesson.status === 'Draft'
  ).length

  const openAddForm = () => {
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setShowForm(true)
  }

  const openEditForm = (lesson) => {
    setEditingId(lesson.id)

    setForm({
      title: lesson.title,
      course: lesson.course,
      type: lesson.type,
      duration: lesson.duration,
      status: lesson.status,
    })

    setError('')
    setShowForm(true)
  }

  // Create or update lesson
  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setError('')

      const token = localStorage.getItem('nexora_token')

      const url = editingId
        ? `/api/instructor/lessons/${editingId}`
        : '/api/instructor/lessons'

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save lesson.')
      }

      if (editingId) {
        setLessons((current) =>
          current.map((lesson) =>
            lesson.id === editingId ? data.lesson : lesson
          )
        )
      } else {
        setLessons((current) => [data.lesson, ...current])
      }

      setForm(emptyForm)
      setEditingId(null)
      setShowForm(false)
    } catch (err) {
      setError(err.message || 'Unable to save lesson.')
    }
  }

  // Delete lesson
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this lesson?')) {
      return
    }

    try {
      setError('')

      const token = localStorage.getItem('nexora_token')

      const response = await fetch(`/api/instructor/lessons/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete lesson.')
      }

      setLessons((current) =>
        current.filter((lesson) => lesson.id !== id)
      )
    } catch (err) {
      setError(err.message || 'Unable to delete lesson.')
    }
  }

  const getLessonIcon = (type) => {
    const icons = {
      Video: '▶',
      Document: '▤',
      Text: '≡',
    }

    return icons[type] || '▤'
  }

  return (
    <div className="instructor-lessons-page">
      <header className="instructor-page-header">
        <div>
          <span className="instructor-eyebrow">INSTRUCTOR WORKSPACE</span>
          <h1>Lesson Management</h1>
          <p>Create and organise lessons for your courses.</p>
        </div>

        <span className="instructor-header-label">
          LEARNING CONTENT
        </span>
      </header>

      {loading && <p>Loading lessons...</p>}

      {error && (
        <p role="alert" style={{ color: '#b54747' }}>
          {error}
        </p>
      )}

      <section className="instructor-lessons-banner">
        <div>
          <span>LESSON MANAGEMENT</span>
          <h2>Structure learning, one lesson at a time.</h2>
          <p>
            Organise your course content and manage published
            lessons and drafts in one place.
          </p>
        </div>
        <div className="instructor-lessons-banner-icon">▤</div>
      </section>

      <section className="instructor-lessons-stats">
        <div className="instructor-lesson-stat">
          <span>Total Lessons</span>
          <strong>{lessons.length}</strong>
          <small>Across all courses</small>
        </div>

        <div className="instructor-lesson-stat">
          <span>Published Lessons</span>
          <strong>{publishedCount}</strong>
          <small>Available content</small>
        </div>

        <div className="instructor-lesson-stat">
          <span>Draft Lessons</span>
          <strong>{draftCount}</strong>
          <small>Under preparation</small>
        </div>
      </section>

      <section className="instructor-lessons-section">
        <div className="instructor-lessons-heading">
          <div>
            <h2>Course Lessons</h2>
            <p>Manage and organise your lesson content.</p>
          </div>

          <button
            className="instructor-lesson-add-btn"
            onClick={openAddForm}
            disabled={loading}
          >
            + Add Lesson
          </button>
        </div>

        {showForm && (
          <form
            className="instructor-lesson-form"
            onSubmit={handleSubmit}
          >
            <div className="instructor-lessons-heading">
              <div>
                <h2>{editingId ? 'Edit Lesson' : 'Create New Lesson'}</h2>
                <p>Enter the lesson details below.</p>
              </div>
            </div>

            <div className="instructor-lesson-form-grid">
              <label>
                Lesson Title
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                  placeholder="Enter lesson title"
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
                Lesson Type
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({ ...form, type: e.target.value })
                  }
                >
                  <option>Video</option>
                  <option>Document</option>
                  <option>Text</option>
                </select>
              </label>

              <label>
                Duration
                <input
                  type="text"
                  value={form.duration}
                  onChange={(e) =>
                    setForm({ ...form, duration: e.target.value })
                  }
                  placeholder="Example: 30 min"
                  required
                />
              </label>

              <label>
                Status
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value })
                  }
                >
                  <option>Draft</option>
                  <option>Published</option>
                </select>
              </label>
            </div>

            <div className="instructor-lesson-form-actions">
              <button type="submit" className="instructor-lesson-add-btn">
                {editingId ? 'Save Changes' : 'Create Lesson'}
              </button>

              <button
                type="button"
                className="instructor-lesson-cancel-btn"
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

        <div className="instructor-lessons-controls">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lessons or courses..."
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option>All</option>
            <option>Published</option>
            <option>Draft</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option>All</option>
            <option>Video</option>
            <option>Document</option>
            <option>Text</option>
          </select>
        </div>

        <div className="instructor-lessons-list">
          {loading ? (
            <p>Loading lessons...</p>
          ) : filteredLessons.length > 0 ? (
            filteredLessons.map((lesson) => (
              <article className="instructor-lesson-card" key={lesson.id}>
                <div className="instructor-lesson-icon">
                  {getLessonIcon(lesson.type)}
                </div>

                <div className="instructor-lesson-info">
                  <h3>{lesson.title}</h3>
                  <p>{lesson.course}</p>

                  <div className="instructor-lesson-meta">
                    <span>{lesson.type}</span>
                    <span>{lesson.duration}</span>
                    <span>{lesson.date}</span>
                  </div>
                </div>

                <span
                  className={`instructor-lesson-status ${
                    lesson.status === 'Published' ? 'published' : 'draft'
                  }`}
                >
                  {lesson.status}
                </span>

                <div className="instructor-lesson-actions">
                  <button onClick={() => openEditForm(lesson)}>
                    Edit
                  </button>

                  <button
                    className="delete"
                    onClick={() => handleDelete(lesson.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="instructor-lesson-empty">
              <h3>No lessons found</h3>
              <p>Try changing your search or filters.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default InstructorLessons
