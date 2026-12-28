
import { useEffect, useMemo, useState } from 'react'

const courses = [
  'Full Stack Web Development',
  'Python Programming',
  'UI/UX Design Fundamentals',
]

function InstructorMaterials() {
  const [materials, setMaterials] = useState([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    title: '',
    course: courses[0],
    type: 'PDF',
    link: '',
  })

  useEffect(() => {
    const controller = new AbortController()

    const fetchMaterials = async () => {
      try {
        setLoading(true)
        setError('')

        const token = localStorage.getItem('nexora_token')

        const response = await fetch('/api/instructor/materials', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Failed to load materials.')
        }

        setMaterials(data.materials || [])
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load materials.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchMaterials()

    return () => controller.abort()
  }, [])

  const filteredMaterials = useMemo(() => {
    return materials.filter((material) => {
      const matchesSearch =
        material.title.toLowerCase().includes(search.toLowerCase()) ||
        material.course.toLowerCase().includes(search.toLowerCase())

      const matchesType =
        typeFilter === 'All' || material.type === typeFilter

      return matchesSearch && matchesType
    })
  }, [materials, search, typeFilter])

  const handleAddMaterial = async (e) => {
    e.preventDefault()

    try {
      setError('')

      const token = localStorage.getItem('nexora_token')

      const response = await fetch('/api/instructor/materials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to add material.')
      }

      setMaterials((previous) => [
        data.material,
        ...previous,
      ])

      setForm({
        title: '',
        course: courses[0],
        type: 'PDF',
        link: '',
      })

      setShowForm(false)
    } catch (err) {
      setError(err.message || 'Unable to add material.')
    }
  }

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this material?'
    )

    if (!confirmed) return

    try {
      setError('')

      const token = localStorage.getItem('nexora_token')

      const response = await fetch(
        `/api/instructor/materials/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete material.')
      }

      setMaterials((previous) =>
        previous.filter((material) => material.id !== id)
      )
    } catch (err) {
      setError(err.message || 'Unable to delete material.')
    }
  }

  const getMaterialIcon = (type) => {
    const icons = {
      PDF: '▤',
      Video: '▶',
      Document: '▧',
      Link: '↗',
    }

    return icons[type] || '▤'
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
          <h3>{materials.filter((item) => item.type === 'Video').length}</h3>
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
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? 'Close Form' : '+ Add Material'}
          </button>
        </div>

        {showForm && (
          <form
            className="instructor-material-form"
            onSubmit={handleAddMaterial}
          >
            <h3>Add New Material</h3>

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
                Material Type
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({ ...form, type: e.target.value })
                  }
                >
                  <option>PDF</option>
                  <option>Video</option>
                  <option>Document</option>
                  <option>Link</option>
                </select>
              </label>

              <label>
                Resource URL
                <input
                  type="url"
                  placeholder="https://example.com/resource"
                  value={form.link}
                  onChange={(e) =>
                    setForm({ ...form, link: e.target.value })
                  }
                  required
                />
              </label>
            </div>

            <button
              type="submit"
              className="instructor-material-submit"
            >
              Save Material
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
            <option>All</option>
            <option>PDF</option>
            <option>Video</option>
            <option>Document</option>
            <option>Link</option>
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
                    <p>{material.course}</p>
                    <span>
                      Added on {material.date}
                    </span>
                  </div>
                </div>

                <span className="instructor-material-type">
                  {material.type}
                </span>

                <div className="instructor-material-actions">
                  <a
                    href={material.link}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View Resource ↗
                  </a>

                  <button
                    type="button"
                    onClick={() => handleDelete(material.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          ) : (
            !loading && (
              <div className="instructor-material-empty">
                <span>▤</span>
                <h3>No materials found</h3>
                <p>Try another search or add a new learning resource.</p>
              </div>
            )
          )}
        </div>

      </section>
    </div>
  )
}

export default InstructorMaterials
