import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api.js'

const CONTENT_TYPES = ['VIDEO', 'PDF', 'DOCUMENT', 'SLIDES', 'REFERENCE', 'OTHER']

const TYPE_LABELS = {
  VIDEO: 'Video',
  PDF: 'PDF',
  DOCUMENT: 'Document',
  SLIDES: 'Slides',
  REFERENCE: 'Reference',
  OTHER: 'Other',
}

const STATUS_LABELS = {
  DRAFT: 'Draft',
  UNDER_REVIEW: 'In Review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  PUBLISHED: 'Published',
}

const EDITABLE_STATUSES = ['DRAFT', 'REJECTED']

const emptyForm = {
  title: '',
  courseId: '',
  type: 'PDF',
  description: '',
  materialUrl: '',
}

function statusClass(status) {
  return (STATUS_LABELS[status] || status).toLowerCase().replace(' ', '-')
}

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : '—'
}

function getMaterialIcon(type) {
  const icons = {
    PDF: '▤',
    VIDEO: '▶',
    DOCUMENT: '▧',
    SLIDES: '▦',
    REFERENCE: '↗',
    OTHER: '▤',
  }
  return icons[type] || '▤'
}

function InstructorMaterials() {
  const [materials, setMaterials] = useState([])
  const [courses, setCourses] = useState([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [submittingId, setSubmittingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [form, setForm] = useState(emptyForm)

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')
      const [contentData, courseData] = await Promise.all([
        apiRequest('/instructor/content'),
        apiRequest('/instructor/courses'),
      ])
      setMaterials(contentData.contents || [])
      setCourses(courseData.courses || [])
    } catch (err) {
      setError(err.message || 'Unable to load materials.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const resetForm = () => {
    setForm({ ...emptyForm, courseId: courses[0]?.id || '' })
    setEditingId(null)
    setShowForm(false)
  }

  useEffect(() => {
    if (!form.courseId && courses.length > 0) {
      setForm((previous) => ({ ...previous, courseId: courses[0].id }))
    }
  }, [courses, form.courseId])

  const filteredMaterials = useMemo(() => {
    return materials.filter((material) => {
      const matchesSearch =
        (material.title || '').toLowerCase().includes(search.toLowerCase()) ||
        (material.course?.title || '').toLowerCase().includes(search.toLowerCase())

      const matchesType = typeFilter === 'All' || material.type === typeFilter
      const matchesStatus =
        statusFilter === 'All' || material.status === statusFilter

      return matchesSearch && matchesType && matchesStatus
    })
  }, [materials, search, typeFilter, statusFilter])

  const statusFilters = ['All', ...Array.from(new Set(materials.map((m) => m.status)))]

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setError('')
      setNotice('')

      const payload = {
        title: form.title,
        description: form.description || null,
        type: form.type,
        materialUrl: form.materialUrl || null,
      }

      const data = editingId
        ? await apiRequest(`/instructor/content/${editingId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiRequest(`/instructor/courses/${form.courseId}/content`, {
            method: 'POST',
            body: JSON.stringify(payload),
          })

      if (editingId) {
        setMaterials((previous) =>
          previous.map((item) => (item.id === editingId ? data.content : item))
        )
      } else {
        setMaterials((previous) => [data.content, ...previous])
      }

      setNotice(editingId ? 'Material updated.' : 'Material created.')
      resetForm()
    } catch (err) {
      setError(err.message || 'Unable to save material.')
    }
  }

  const handleEdit = (material) => {
    setForm({
      title: material.title || '',
      courseId: material.courseId,
      type: material.type || 'PDF',
      description: material.description || '',
      materialUrl: material.materialUrl || '',
    })
    setEditingId(material.id)
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this material?')) return

    try {
      setError('')
      await apiRequest(`/instructor/content/${id}`, { method: 'DELETE' })
      setMaterials((previous) => previous.filter((item) => item.id !== id))
    } catch (err) {
      setError(err.message || 'Unable to delete material.')
    }
  }

  const handleSubmitForReview = async (material) => {
    try {
      setSubmittingId(material.id)
      setError('')
      setNotice('')
      const data = await apiRequest(`/instructor/content/${material.id}/submit`, {
        method: 'POST',
      })
      setMaterials((previous) =>
        previous.map((item) => (item.id === material.id ? data.content : item))
      )
      setNotice(`"${material.title}" submitted for review.`)
    } catch (err) {
      setError(err.message || 'Unable to submit material for review.')
    } finally {
      setSubmittingId(null)
    }
  }

  return (
    <div className="instructor-materials-page">

      <header className="instructor-page-header">
        <div>
          <span className="instructor-eyebrow">
            INSTRUCTOR WORKSPACE
          </span>
          <h1>Course Materials</h1>
          <p>
            Organize and share learning resources with your learners.
          </p>
        </div>

        <span className="instructor-header-label">
          LEARNING RESOURCES
        </span>
      </header>

      {loading && (
        <p>Loading course materials...</p>
      )}

      {error && (
        <p role="alert" style={{ color: '#b54747' }}>
          {error}
        </p>
      )}

      {notice && (
        <p role="status" style={{ color: '#527b5c' }}>
          {notice}
        </p>
      )}

      <section className="instructor-materials-banner">
        <div>
          <span>RESOURCE MANAGEMENT</span>
          <h2>Build a better learning experience.</h2>
          <p>
            Keep your course resources organized and accessible.
          </p>
        </div>

        <div className="instructor-materials-banner-icon">
          ▤
        </div>
      </section>

      <section className="instructor-materials-stats">
        <article className="instructor-material-stat">
          <span>Total Materials</span>
          <h3>{materials.length}</h3>
          <p>All learning resources</p>
        </article>

        <article className="instructor-material-stat">
          <span>PDF Resources</span>
          <h3>{materials.filter((item) => item.type === 'PDF').length}</h3>
          <p>Reading materials</p>
        </article>

        <article className="instructor-material-stat">
          <span>Video Resources</span>
          <h3>{materials.filter((item) => item.type === 'VIDEO').length}</h3>
          <p>Visual learning content</p>
        </article>
      </section>

      <section className="instructor-materials-section">

        <div className="instructor-materials-heading">
          <div>
            <h2>Learning Resources</h2>
            <p>Manage materials across your courses.</p>
          </div>

          <button
            className="instructor-material-add-btn"
            onClick={() => {
              if (showForm) resetForm()
              else { resetForm(); setShowForm(true) }
            }}
          >
            {showForm ? 'Close Form' : '+ Add Material'}
          </button>
        </div>

        {showForm && (
          <form
            className="instructor-material-form"
            onSubmit={handleSubmit}
          >
            <h3>{editingId ? 'Edit Material' : 'Add New Material'}</h3>

            <div className="instructor-material-form-grid">
              <label>
                Material Title
                <input
                  type="text"
                  placeholder="Enter material title"
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                  required
                />
              </label>

              <label>
                Select Course
                <select
                  value={form.courseId}
                  onChange={(e) =>
                    setForm({ ...form, courseId: e.target.value })
                  }
                  disabled={Boolean(editingId)}
                >
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Material Type
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({ ...form, type: e.target.value })
                  }
                >
                  {CONTENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {TYPE_LABELS[type]}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Resource URL
                <input
                  type="url"
                  placeholder="https://example.com/resource"
                  value={form.materialUrl}
                  onChange={(e) =>
                    setForm({ ...form, materialUrl: e.target.value })
                  }
                />
              </label>

              <label>
                Description
                <input
                  type="text"
                  placeholder="Optional description"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </label>
            </div>

            <button
              type="submit"
              className="instructor-material-submit"
            >
              {editingId ? 'Save Changes' : 'Save Material'}
            </button>
          </form>
        )}

        <div className="instructor-materials-controls">
          <input
            type="search"
            placeholder="Search materials or courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="All">All Types</option>
            {CONTENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {TYPE_LABELS[type]}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            {statusFilters.filter((s) => s !== 'All').map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status] || status}
              </option>
            ))}
          </select>
        </div>

        <div className="instructor-materials-list">
          {!loading && filteredMaterials.length > 0 ? (
            filteredMaterials.map((material) => (
              <article
                className="instructor-material-card"
                key={material.id}
              >
                <div className="instructor-material-main">
                  <div className="instructor-material-icon">
                    {getMaterialIcon(material.type)}
                  </div>

                  <div className="instructor-material-info">
                    <h3>{material.title}</h3>
                    <p>{material.course?.title || '—'}</p>
                    <span>
                      Added on {formatDate(material.createdAt)}
                    </span>
                    {material.description && (
                      <span>{material.description}</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="instructor-material-type">
                    {TYPE_LABELS[material.type] || material.type}
                  </span>
                  <span
                    className={`instructor-status ${statusClass(material.status)}`}
                    style={{ marginTop: '6px' }}
                  >
                    {STATUS_LABELS[material.status] || material.status}
                  </span>
                </div>

                <div className="instructor-material-actions">
                  {material.materialUrl && (
                    <a
                      href={material.materialUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View Resource ↗
                    </a>
                  )}

                  {EDITABLE_STATUSES.includes(material.status) && (
                    <>
                      <button type="button" onClick={() => handleEdit(material)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSubmitForReview(material)}
                        disabled={submittingId === material.id}
                      >
                        {submittingId === material.id ? 'Submitting...' : 'Submit'}
                      </button>
                      <button type="button" onClick={() => handleDelete(material.id)}>
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))
          ) : (
            !loading && (
              <div className="instructor-material-empty">
                <span>▤</span>
                <h3>No materials found</h3>
                <p>
                  {materials.length === 0
                    ? 'No materials yet — add your first learning resource.'
                    : 'Try another search or change your filters.'}
                </p>
              </div>
            )
          )}
        </div>

      </section>
    </div>
  )
}

export default InstructorMaterials
