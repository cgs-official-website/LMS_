
import { useEffect, useState } from 'react'

const emptyForm = {
  title: '',
  course: '',
  type: 'PDF',
  link: '',
}

async function readResponse(response) {
  const text = await response.text()

  try {
    return text ? JSON.parse(text) : {}
  } catch {
    throw new Error('Invalid response received from server.')
  }
}

function getMaterialIcon(type) {
  const icons = {
    PDF: '📕',
    Document: '📄',
    Video: '🎥',
    Link: '🔗',
  }

  return icons[type] || '📚'
}

function getMaterialClass(type) {
  return String(type || 'other').toLowerCase().replace(/\s+/g, '-')
}

function TeacherMaterials() {
  const [materials, setMaterials] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [formData, setFormData] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadMaterials() {
      const token = localStorage.getItem('nexora_token')

      if (!token) {
        setMessage('Please log in to view learning materials.')
        setLoading(false)
        return
      }

      try {
        const response = await fetch('/api/teacher/materials', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        const data = await readResponse(response)

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load learning materials.')
        }

        setMaterials(Array.isArray(data.materials) ? data.materials : [])
      } catch (error) {
        if (error.name !== 'AbortError') {
          setMessage(error.message || 'Unable to connect to the server.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadMaterials()
    return () => controller.abort()
  }, [])

  const handleAddMaterial = async (event) => {
    event.preventDefault()

    const token = localStorage.getItem('nexora_token')

    if (!token) {
      setMessage('Please log in to add learning materials.')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      const response = await fetch('/api/teacher/materials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: formData.title.trim(),
          course: formData.course.trim(),
          type: formData.type,
          link: formData.link.trim(),
        }),
      })

      const data = await readResponse(response)

      if (!response.ok) {
        throw new Error(data.message || 'Unable to create learning material.')
      }

      setMaterials((previous) => [...previous, data.material])
      setFormData(emptyForm)
      setShowForm(false)
      setMessage('Learning material added successfully!')
    } catch (error) {
      setMessage(error.message || 'Unable to add learning material.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteMaterial = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this material?'
    )

    if (!confirmed) return

    const token = localStorage.getItem('nexora_token')

    if (!token) {
      setMessage('Please log in to delete learning materials.')
      return
    }

    setDeletingId(id)
    setMessage('')

    try {
      const response = await fetch(
        `/api/teacher/materials/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await readResponse(response)

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete learning material.')
      }

      setMaterials((previous) =>
        previous.filter((material) => String(material.id) !== String(id))
      )

      setMessage('Learning material deleted successfully!')
    } catch (error) {
      setMessage(error.message || 'Unable to delete learning material.')
    } finally {
      setDeletingId(null)
    }
  }

  const filteredMaterials = materials.filter((material) =>
    `${material.title} ${material.course} ${material.type}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  return (
    <div className="teacher-dashboard teacher-materials-page">
      <header className="dashboard-header">
        <h1>Learning Materials</h1>
        <p>Manage and share learning resources with your students.</p>
      </header>

      <section className="dashboard-overview">
        <div className="dashboard-card">
          <h3>{materials.length}</h3>
          <p>Total Materials</p>
        </div>
      </section>

      <section className="teacher-courses-section">
        <div className="teacher-courses-toolbar">
          <h2>My Learning Resources</h2>

          <div className="materials-toolbar-actions">
            <input
              type="search"
              placeholder="Search materials..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <button
              type="button"
              onClick={() => {
                setShowForm((previous) => !previous)
                setFormData(emptyForm)
              }}
              disabled={loading || saving}
            >
              {showForm ? 'Cancel' : '+ Add Material'}
            </button>
          </div>
        </div>

        {message && (
          <p
            role="status"
            style={{
              color: message.toLowerCase().includes('successfully')
                ? '#43845a'
                : '#b45e68',
              margin: '12px 0',
            }}
          >
            {message}
          </p>
        )}

        {showForm && (
          <form className="teacher-course-form" onSubmit={handleAddMaterial}>
            <h2>Add Learning Material</h2>

            <label>Material Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(event) =>
                setFormData({ ...formData, title: event.target.value })
              }
              required
            />

            <label>Course Name</label>
            <input
              type="text"
              value={formData.course}
              onChange={(event) =>
                setFormData({ ...formData, course: event.target.value })
              }
              required
            />

            <label>Material Type</label>
            <select
              value={formData.type}
              onChange={(event) =>
                setFormData({ ...formData, type: event.target.value })
              }
            >
              <option value="PDF">PDF</option>
              <option value="Document">Document</option>
              <option value="Video">Video</option>
              <option value="Link">External Link</option>
            </select>

            <label>Resource URL</label>
            <input
              type="url"
              placeholder="https://example.com/resource"
              value={formData.link}
              onChange={(event) =>
                setFormData({ ...formData, link: event.target.value })
              }
              required
            />

            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Material'}
            </button>
          </form>
        )}

        <div className="teacher-course-list materials-card-grid">
          {loading ? (
            <p>Loading learning materials...</p>
          ) : filteredMaterials.length > 0 ? (
            filteredMaterials.map((material) => (
              <article
                className="teacher-course-card material-card"
                key={material.id}
              >
                <div
                  className={`material-icon material-icon-${getMaterialClass(material.type)}`}
                >
                  {getMaterialIcon(material.type)}
                </div>

                <div className="material-card-content">
                  <span className="teacher-course-category">
                    {material.type}
                  </span>

                  <h3>{material.title}</h3>

                  <p className="material-course-name">
                    📚 {material.course}
                  </p>

                  <a
                    href={material.link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open Resource →
                  </a>
                </div>

                <div className="teacher-course-actions">
                  <button
                    type="button"
                    className="course-action-btn"
                    onClick={() => handleDeleteMaterial(material.id)}
                    disabled={deletingId === material.id}
                  >
                    {deletingId === material.id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p>
              {search
                ? 'No learning materials found.'
                : 'No learning materials available.'}
            </p>
          )}
        </div>
      </section>
    </div>
  )
}

export default TeacherMaterials
