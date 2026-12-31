import { useEffect, useState } from 'react'
import { apiRequest } from '../services/api.js'

const STATUS_LABELS = {
  DRAFT: 'Draft',
  SUBMITTED: 'In Review',
  APPROVED: 'Approved',
  PUBLISHED: 'Published',
  REJECTED: 'Rejected',
}

const EDITABLE_STATUSES = ['DRAFT', 'REJECTED']

const emptyForm = {
  title: '',
  category: '',
  level: 'Beginner',
  description: '',
  durationWeeks: '',
  price: '',
}

function statusLabel(status) {
  return STATUS_LABELS[status] || status
}

function statusClass(status) {
  return statusLabel(status).toLowerCase().replace(' ', '-')
}

function InstructorCourses() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [viewMode, setViewMode] = useState('grid')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [submittingId, setSubmittingId] = useState(null)
  const [form, setForm] = useState(emptyForm)

  const loadCourses = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await apiRequest('/instructor/courses')
      setCourses(data.courses || [])
    } catch (err) {
      setError(err.message || 'Unable to load courses')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCourses()
  }, [])

  const filteredCourses = courses.filter((course) => {
    const matchesSearch = `${course.title} ${course.category || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesStatus =
      statusFilter === 'All' || course.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const statusFilters = ['All', ...Array.from(new Set(courses.map((c) => c.status)))]

  const courseCounts = statusFilters.reduce((acc, status) => {
    acc[status] =
      status === 'All'
        ? courses.length
        : courses.filter((course) => course.status === status).length
    return acc
  }, {})

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setError('')
      setNotice('')

      const payload = {
        title: form.title,
        category: form.category || null,
        level: form.level || null,
        description: form.description || null,
        durationWeeks: form.durationWeeks === '' ? null : Number(form.durationWeeks),
        price: form.price === '' ? null : Number(form.price),
      }

      const data = await apiRequest(
        editingId ? `/instructor/courses/${editingId}` : '/instructor/courses',
        {
          method: editingId ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        }
      )

      if (editingId) {
        setCourses((previous) =>
          previous.map((course) =>
            course.id === editingId ? data.course : course
          )
        )
      } else {
        setCourses((previous) => [data.course, ...previous])
      }

      setNotice(editingId ? 'Course updated.' : 'Course draft created.')
      resetForm()
    } catch (err) {
      setError(err.message || 'Unable to save course')
    }
  }

  const handleEdit = (course) => {
    setForm({
      title: course.title || '',
      category: course.category || '',
      level: course.level || 'Beginner',
      description: course.description || '',
      durationWeeks: course.durationWeeks ?? '',
      price: course.price ?? '',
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
      await apiRequest(`/instructor/courses/${id}`, { method: 'DELETE' })
      setCourses((previous) => previous.filter((course) => course.id !== id))
    } catch (err) {
      setError(err.message || 'Unable to delete course')
    }
  }

  const handleSubmitForReview = async (course) => {
    try {
      setSubmittingId(course.id)
      setError('')
      setNotice('')
      await apiRequest(`/instructor/courses/${course.id}/submit`, {
        method: 'POST',
      })
      setNotice(`"${course.title}" submitted for review.`)
      await loadCourses()
    } catch (err) {
      setError(err.message || 'Unable to submit course for review')
    } finally {
      setSubmittingId(null)
    }
  }

  return (
    <div className="teacher-dashboard instructor-courses-page">
      {loading && <p>Loading courses...</p>}

      {error && (
        <p className="instructor-error-message" role="alert">
          {error}
        </p>
      )}

      {notice && (
        <p className="instructor-error-message" role="status">
          {notice}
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
          {statusFilters.map((status) => (
            <button
              key={status}
              className={statusFilter === status ? 'selected' : ''}
              onClick={() => setStatusFilter(status)}
            >
              {status === 'All' ? 'All' : statusLabel(status)}{' '}
              <span>{courseCounts[status]}</span>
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

          <label>Description</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe your course..."
            rows="3"
          />

          <label>Duration (weeks)</label>
          <input
            type="number"
            min="1"
            value={form.durationWeeks}
            onChange={(e) => setForm({ ...form, durationWeeks: e.target.value })}
            placeholder="Example: 8"
          />

          <label>Price (₹, optional)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            placeholder="Leave empty if not individually purchasable"
          />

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

            <div className="instructor-course-cover new">
              <span className={`instructor-status ${statusClass(course.status)}`}>
                {statusLabel(course.status)}
              </span>

              <span className="instructor-cover-symbol">✦</span>
            </div>

            <div className="instructor-course-card-body">

              <h2>{course.title}</h2>
              <p className="instructor-course-category">
                ◈ {course.category || 'Uncategorised'} · {course.level || '—'}
              </p>

              {course.rejectionReason && (
                <p className="instructor-course-category">
                  Rejected: {course.rejectionReason}
                </p>
              )}

              <div className="instructor-course-metrics">
                <div>
                  <strong>{course.learnerCount ?? 0}</strong>
                  <span>Learners</span>
                </div>

                <div>
                  <strong>—</strong>
                  <span>Rating</span>
                </div>

                <div>
                  <strong>{course._count?.contents ?? 0}</strong>
                  <span>Content</span>
                </div>
              </div>

              <div className="instructor-course-progress">
                <div>
                  <span>Assessments</span>
                  <strong>{course._count?.assessments ?? 0}</strong>
                </div>

                <div className="instructor-course-progress-track">
                  <span
                    style={{
                      width: `${Math.min((course._count?.contents ?? 0) * 10, 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="instructor-course-actions">
                {EDITABLE_STATUSES.includes(course.status) && (
                  <>
                    <button onClick={() => handleEdit(course)}>
                      ✎ Edit
                    </button>

                    <button onClick={() => handleDelete(course.id)}>
                      × Delete
                    </button>

                    <button
                      onClick={() => handleSubmitForReview(course)}
                      disabled={submittingId === course.id}
                    >
                      {submittingId === course.id ? 'Submitting...' : 'Submit for review'}
                    </button>
                  </>
                )}
              </div>

            </div>
          </article>
        ))}

        {filteredCourses.length === 0 && !loading && (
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
