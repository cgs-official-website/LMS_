import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api.js'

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
  UNDER_REVIEW: 'Under Review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  PUBLISHED: 'Published',
}

const statusClass = (status) =>
  (STATUS_LABELS[status] || status).toLowerCase().replaceAll(' ', '-')

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
      })
    : '—'

function getLessonIcon(type) {
  const icons = {
    VIDEO: '▶',
    PDF: '▤',
    DOCUMENT: '▧',
    SLIDES: '▦',
    REFERENCE: '↗',
    OTHER: '▤',
  }
  return icons[type] || '▤'
}

function InstructorLessons() {
  const [contents, setContents] = useState([])
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [courseFilter, setCourseFilter] = useState('All')

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        setError('')
        const [contentData, courseData] = await Promise.all([
          apiRequest('/instructor/content'),
          apiRequest('/instructor/courses'),
        ])
        setContents(contentData.contents || [])
        setCourses(courseData.courses || [])
      } catch (err) {
        setError(err.message || 'Unable to load lessons.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const stats = useMemo(() => {
    const byStatus = { PUBLISHED: 0, UNDER_REVIEW: 0, DRAFT: 0 }
    contents.forEach((item) => {
      if (item.status === 'PUBLISHED') byStatus.PUBLISHED += 1
      else if (item.status === 'UNDER_REVIEW' || item.status === 'APPROVED') byStatus.UNDER_REVIEW += 1
      else if (item.status === 'DRAFT' || item.status === 'REJECTED') byStatus.DRAFT += 1
    })
    return { total: contents.length, ...byStatus }
  }, [contents])

  const filteredContents = useMemo(() => {
    return contents.filter((item) => {
      const matchesSearch =
        (item.title || '').toLowerCase().includes(search.toLowerCase()) ||
        (item.course?.title || '').toLowerCase().includes(search.toLowerCase())
      const matchesStatus = statusFilter === 'All' || item.status === statusFilter
      const matchesType = typeFilter === 'All' || item.type === typeFilter
      const matchesCourse = courseFilter === 'All' || item.courseId === courseFilter
      return matchesSearch && matchesStatus && matchesType && matchesCourse
    })
  }, [contents, search, statusFilter, typeFilter, courseFilter])

  const groupedByCourse = useMemo(() => {
    const groups = new Map()
    filteredContents.forEach((item) => {
      const key = item.course?.id || 'unknown'
      const title = item.course?.title || 'Unknown course'
      if (!groups.has(key)) groups.set(key, { id: key, title, items: [] })
      groups.get(key).items.push(item)
    })
    return [...groups.values()]
  }, [filteredContents])

  const statusFilters = ['All', ...Array.from(new Set(contents.map((c) => c.status)))]

  return (
    <div className="instructor-lessons-page">
      <header className="instructor-page-header">
        <div>
          <span className="instructor-eyebrow">INSTRUCTOR WORKSPACE</span>
          <h1>Lesson Management</h1>
          <p>View your course curriculum — lessons are course content items.</p>
        </div>

        <Link to="/instructor-preview/materials" className="instructor-header-label" style={{ textDecoration: 'none' }}>
          MANAGE IN MATERIALS →
        </Link>
      </header>

      {loading && <p>Loading lessons...</p>}

      {error && (
        <p role="alert" style={{ color: '#b54747' }}>{error}</p>
      )}

      <section className="instructor-lessons-banner">
        <div>
          <span>LESSON MANAGEMENT</span>
          <h2>Structure learning, one lesson at a time.</h2>
          <p>
            Your lessons are the content items in each course. Create, edit and
            submit them for review from Course Materials.
          </p>
        </div>
        <div className="instructor-lessons-banner-icon">▤</div>
      </section>

      <section className="instructor-lessons-stats">
        <div className="instructor-lesson-stat">
          <span>Total Lessons</span>
          <strong>{stats.total}</strong>
          <small>Content items across your courses</small>
        </div>

        <div className="instructor-lesson-stat">
          <span>Published</span>
          <strong>{stats.PUBLISHED}</strong>
          <small>Live for learners</small>
        </div>

        <div className="instructor-lesson-stat">
          <span>Under Review</span>
          <strong>{stats.UNDER_REVIEW}</strong>
          <small>Awaiting Super Admin approval</small>
        </div>

        <div className="instructor-lesson-stat">
          <span>Drafts</span>
          <strong>{stats.DRAFT}</strong>
          <small>Including rejected items</small>
        </div>
      </section>

      <section className="instructor-lessons-section">
        <div className="instructor-lessons-heading">
          <div>
            <h2>Course Lessons</h2>
            <p>Grouped by course — ordered by creation date.</p>
          </div>

          <Link
            to="/instructor-preview/materials"
            className="instructor-lesson-add-btn"
            style={{ textDecoration: 'none' }}
          >
            + Add Content in Materials
          </Link>
        </div>

        <div className="instructor-lessons-controls">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lessons or courses..."
          />

          <select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
            <option value="All">All Courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>{course.title}</option>
            ))}
          </select>

          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {statusFilters.map((status) => (
              <option key={status} value={status}>
                {status === 'All' ? 'All Statuses' : STATUS_LABELS[status] || status}
              </option>
            ))}
          </select>

          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="All">All Types</option>
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>

        <div className="instructor-lessons-list">
          {!loading && groupedByCourse.length > 0 ? (
            groupedByCourse.map((group) => (
              <div key={group.id} style={{ marginBottom: '24px' }}>
                <h3 style={{ margin: '0 0 10px', color: '#705b6d' }}>{group.title}</h3>
                {group.items.map((lesson) => (
                  <article className="instructor-lesson-card" key={lesson.id}>
                    <div className="instructor-lesson-icon">
                      {getLessonIcon(lesson.type)}
                    </div>

                    <div className="instructor-lesson-info">
                      <h3>{lesson.title}</h3>
                      <p>{group.title}</p>

                      <div className="instructor-lesson-meta">
                        <span>{TYPE_LABELS[lesson.type] || lesson.type}</span>
                        <span>{formatDate(lesson.createdAt)}</span>
                        {lesson.description && <span>{lesson.description}</span>}
                      </div>
                    </div>

                    <span className={`instructor-lesson-status ${statusClass(lesson.status)}`}>
                      {STATUS_LABELS[lesson.status] || lesson.status}
                    </span>

                    <div className="instructor-lesson-actions">
                      {lesson.materialUrl && (
                        <a
                          href={lesson.materialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="instructor-lesson-add-btn"
                          style={{ textDecoration: 'none', fontSize: '0.85em', padding: '6px 12px' }}
                        >
                          View ↗
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ))
          ) : (
            !loading && (
              <div className="instructor-lesson-empty">
                <h3>No lessons found</h3>
                <p>
                  {contents.length === 0
                    ? 'No course content yet — add materials in Course Materials to build your lessons.'
                    : 'Try changing your search or filters.'}
                </p>
              </div>
            )
          )}
        </div>
      </section>
    </div>
  )
}

export default InstructorLessons
