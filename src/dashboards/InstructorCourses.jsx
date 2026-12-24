
import { useEffect, useState } from 'react'
const initialCourses = [
  {
    id: 1,
    title: 'Full Stack Web Development',
    category: 'Programming',
    level: 'Intermediate',
    learners: 85,
    rating: 4.7,
    lessons: 12,
    progress: 78,
    status: 'Published',
    image: 'code',
  },
  {
    id: 2,
    title: 'Python Programming',
    category: 'Programming',
    level: 'Beginner',
    learners: 96,
    rating: 4.6,
    lessons: 14,
    progress: 65,
    status: 'Published',
    image: 'python',
  },
  {
    id: 3,
    title: 'UI/UX Design Fundamentals',
    category: 'Design',
    level: 'Beginner',
    learners: 64,
    rating: 4.8,
    lessons: 10,
    progress: 0,
    status: 'Draft',
    image: 'design',
  },
]

function InstructorCourses() {
 const [courses, setCourses] = useState([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [viewMode, setViewMode] = useState('grid')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [form, setForm] = useState({
    title: '',
    category: '',
    level: 'Beginner',
    status: 'Draft',
  })

useEffect(() => {
  const controller = new AbortController()

  const fetchCourses = async () => {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('nexora_token')

      const response = await fetch('/api/instructor/courses', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load courses')
      }

      setCourses(data.courses || [])
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Unable to load courses')
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false)
      }
    }
  }

  fetchCourses()

  return () => controller.abort()
}, [])

  const filteredCourses = courses.filter((course) => {
    const matchesSearch = `${course.title} ${course.category}`
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesStatus =
      statusFilter === 'All' || course.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const resetForm = () => {
    setForm({
      title: '',
      category: '',
      level: 'Beginner',
      status: 'Draft',
    })
    setEditingId(null)
    setShowForm(false)
  }

  
const handleSubmit = async (e) => {
  e.preventDefault()

  try {
    setError('')

    const token = localStorage.getItem('nexora_token')

    const response = await fetch(
      editingId
        ? `/api/instructor/courses/${editingId}`
        : '/api/instructor/courses',
      {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to save course')
    }

    if (editingId) {
      setCourses((previous) =>
        previous.map((course) =>
          course.id === editingId ? data.course : course
        )
      )
    } else {
      setCourses((previous) => [...previous, data.course])
    }

    resetForm()
  } catch (err) {
    setError(err.message || 'Unable to save course')
  }
}


  const handleEdit = (course) => {
    setForm({
      title: course.title,
      category: course.category,
      level: course.level,
      status: course.status,
    })

    setEditingId(course.id)
    setShowForm(true)
  }

  
const handleDelete = async (id) => {
  if (!window.confirm('Are you sure you want to delete this course?')) {
    return
  }

  try {
    setError('')

    const token = localStorage.getItem('nexora_token')

    const response = await fetch(`/api/instructor/courses/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to delete course')
    }

    setCourses((previous) =>
      previous.filter((course) => course.id !== id)
    )
  } catch (err) {
    setError(err.message || 'Unable to delete course')
  }
}


  const courseCounts = {
    All: courses.length,
    Published: courses.filter((course) => course.status === 'Published').length,
    Draft: courses.filter((course) => course.status === 'Draft').length,
    Archived: courses.filter((course) => course.status === 'Archived').length,
  }

  return (
    <div className="teacher-dashboard instructor-courses-page">
      {loading && <p>Loading courses...</p>}

{error && (
  <p className="instructor-error-message">
    {error}
  </p>
)}

      <header className="instructor-courses-header">
        <div>
          <span className="instructor-eyebrow">INSTRUCTOR WORKSPACE</span>
          <h1>My Courses</h1>
          <p>Create, manage and track your courses.</p>
        </div>

        <span className="instructor-header-label">
          ✦ NEXORA INSTRUCTOR
        </span>
      </header>

      <section className="instructor-course-banner">
        <div className="instructor-banner-symbol">✦</div>

        <div className="instructor-banner-content">
          <h2>Share your knowledge with learners</h2>
          <p>Build amazing courses and create a meaningful learning experience.</p>
        </div>

        <button
          className="instructor-primary-button"
          onClick={() => {
            resetForm()
            setShowForm(true)
          }}
        >
          + Create New Course
        </button>
      </section>

      <section className="instructor-course-controls">

        <div className="instructor-course-search">
          <span>⌕</span>
          <input
            type="search"
            placeholder="Search your courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="instructor-course-filters">
          {['All', 'Published', 'Draft', 'Archived'].map((status) => (
            <button
              key={status}
              className={statusFilter === status ? 'selected' : ''}
              onClick={() => setStatusFilter(status)}
            >
              {status} <span>{courseCounts[status]}</span>
            </button>
          ))}
        </div>

        <div className="instructor-view-toggle">
          <button
            className={viewMode === 'grid' ? 'active' : ''}
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
          >
            ▦
          </button>

          <button
            className={viewMode === 'list' ? 'active' : ''}
            onClick={() => setViewMode('list')}
            aria-label="List view"
          >
            ☰
          </button>
        </div>

      </section>

      {showForm && (
        <form className="instructor-course-form" onSubmit={handleSubmit}>
          <div className="instructor-form-heading">
            <div>
              <span className="instructor-eyebrow">COURSE MANAGEMENT</span>
              <h2>{editingId ? 'Edit Course' : 'Create New Course'}</h2>
            </div>

            <button type="button" onClick={resetForm}>✕</button>
          </div>

          <label>Course Title</label>
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Enter course title"
          />

          <label>Category</label>
          <input
            required
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            placeholder="Example: Programming"
          />

          <label>Learning Level</label>
          <select
            value={form.level}
            onChange={(e) => setForm({ ...form, level: e.target.value })}
          >
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>

          <label>Course Status</label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          >
            <option>Draft</option>
            <option>Published</option>
            <option>Archived</option>
          </select>

          <div className="instructor-form-actions">
            <button type="submit" className="instructor-primary-button">
              {editingId ? 'Save Changes' : 'Create Course'}
            </button>

            <button type="button" onClick={resetForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className={`instructor-course-cards ${viewMode}`}>

        {filteredCourses.map((course) => (
          <article className="instructor-course-card" key={course.id}>

            <div className={`instructor-course-cover ${course.image}`}>
              <span className={`instructor-status ${course.status.toLowerCase()}`}>
                {course.status}
              </span>

              <span className="instructor-cover-symbol">
                {course.image === 'python' ? '🐍' :
                  course.image === 'design' ? '✎' :
                    course.image === 'new' ? '✦' : '</>'}
              </span>
            </div>

            <div className="instructor-course-card-body">

              <h2>{course.title}</h2>
              <p className="instructor-course-category">
                ◈ {course.category} · {course.level}
              </p>

              <div className="instructor-course-metrics">
                <div>
                  <strong>{course.learners}</strong>
                  <span>Learners</span>
                </div>

                <div>
                  <strong>★ {course.rating || '—'}</strong>
                  <span>Rating</span>
                </div>

                <div>
                  <strong>{course.lessons}</strong>
                  <span>Lessons</span>
                </div>
              </div>

              <div className="instructor-course-progress">
                <div>
                  <span>Course progress</span>
                  <strong>{course.progress}%</strong>
                </div>

                <div className="instructor-course-progress-track">
                  <span style={{ width: `${course.progress}%` }} />
                </div>
              </div>

              <div className="instructor-course-actions">
                <button onClick={() => handleEdit(course)}>
                  ✎ Edit
                </button>

                <button onClick={() => handleDelete(course.id)}>
                  × Delete
                </button>
              </div>

            </div>
          </article>
        ))}

        {filteredCourses.length === 0 && (
          <div className="instructor-empty-courses">
            <span>⌕</span>
            <h3>No courses found</h3>
            <p>Try another search or change your course filter.</p>
          </div>
        )}

      </section>
    </div>
  )
}

export default InstructorCourses
