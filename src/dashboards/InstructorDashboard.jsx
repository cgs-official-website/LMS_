import { useEffect, useState } from 'react'
import { apiRequest } from '../services/api.js'

const PERIOD_PARAM = {
  'This Week': 'week',
  'This Month': 'month',
  'This Year': 'year',
}

const STATUS_LABELS = {
  DRAFT: 'Draft',
  SUBMITTED: 'In Review',
  APPROVED: 'Approved',
  PUBLISHED: 'Published',
  REJECTED: 'Rejected',
}

function statusClass(status) {
  return (STATUS_LABELS[status] || status).toLowerCase().replace(' ', '-')
}

function InstructorDashboard() {
  const [period, setPeriod] = useState('This Month')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        setLoading(true)
        setError('')
        const result = await apiRequest(
          `/instructor/dashboard?period=${PERIOD_PARAM[period] || 'month'}`
        )
        if (!cancelled) setData(result)
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load dashboard')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [period])

  const stats = data
    ? [
        {
          label: 'My Courses',
          value: String(data.stats.totalCourses).padStart(2, '0'),
          note: `${data.stats.publishedCourses} published`,
          icon: '◫',
          type: 'courses',
        },
        {
          label: 'Total Learners',
          value: String(data.stats.totalLearners).padStart(2, '0'),
          note: `In ${period.toLowerCase()}`,
          icon: '♧',
          type: 'learners',
        },
        {
          label: 'Course Revenue',
          value: `₹${Number(data.stats.totalRevenue).toLocaleString('en-IN')}`,
          note: `Earnings · ${period.toLowerCase()}`,
          icon: '↗',
          type: 'revenue',
        },
        {
          label: 'Learning Materials',
          value: String(data.stats.contentCount).padStart(2, '0'),
          note: 'Course content items',
          icon: '★',
          type: 'materials',
        },
      ]
    : []

  const courses = data?.courses || []

  return (
    <div className="instructor-dashboard-page">

      {/* Page Header */}
      <header className="instructor-page-header">
        <div>
          <span className="instructor-eyebrow">
            INSTRUCTOR WORKSPACE
          </span>
          <h1>Instructor Dashboard</h1>
          <p>
            Manage your courses and create meaningful learning experiences.
          </p>
        </div>

        <span className="instructor-header-label">
          NEXORA INSTRUCTOR
        </span>
      </header>

      {/* Welcome Banner */}
      <section className="instructor-welcome">
        <div className="instructor-welcome-content">
          <span>WELCOME BACK</span>
          <h2>Grow your teaching journey.</h2>
          <p>
            Share your knowledge, support learners and build your courses.
          </p>
        </div>

        <div className="instructor-welcome-symbol">
          ✦
        </div>
      </section>

      {/* Overview Heading */}
      <section className="instructor-overview-heading">
        <div>
          <h2>Overview</h2>
          <p>A quick look at your teaching activity.</p>
        </div>

        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          aria-label="Select overview period"
        >
          <option>This Month</option>
          <option>This Week</option>
          <option>This Year</option>
        </select>
      </section>

      {error && (
        <p className="instructor-error-message" role="alert">{error}</p>
      )}

      {/* Statistics */}
      <section className="instructor-stats-grid">
        {loading && !data ? (
          <p>Loading your overview...</p>
        ) : (
          stats.map((stat) => (
            <article
              className={`instructor-stat-card instructor-stat-${stat.type}`}
              key={stat.label}
            >
              <div className="instructor-stat-card-top">
                <span>{stat.label}</span>

                <span className="instructor-stat-symbol">
                  {stat.icon}
                </span>
              </div>

              <h3>{stat.value}</h3>
              <p>{stat.note}</p>
            </article>
          ))
        )}
      </section>

      {/* Course Performance */}
      <section className="instructor-dashboard-section">
        <div className="instructor-section-title">
          <div>
            <h2>Course Performance</h2>
            <p>Monitor the progress of your courses.</p>
          </div>

          <span className="instructor-section-count">
            {String(courses.length).padStart(2, '0')} COURSES
          </span>
        </div>

        <div className="instructor-performance-list">
          {courses.map((course) => (
            <article
              className="instructor-performance-card"
              key={course.id}
            >
              <div className="instructor-performance-main">
                <div className="instructor-course-icon">
                  ◫
                </div>

                <div className="instructor-course-details">
                  <h3>{course.title}</h3>
                  <p>
                    {course.category || 'Uncategorised'} <span>·</span> {course.learnerCount} learners
                  </p>
                </div>
              </div>

              <span
                className={`instructor-status ${statusClass(course.status)}`}
              >
                {STATUS_LABELS[course.status] || course.status}
              </span>

              <div className="instructor-performance-progress">
                <div>
                  <span>Content items</span>
                  <strong>{course.contentCount}</strong>
                </div>

                <div className="instructor-progress-track">
                  <span
                    style={{
                      width: `${Math.min(course.contentCount * 10, 100)}%`,
                    }}
                  />
                </div>
              </div>
            </article>
          ))}

          {!loading && courses.length === 0 && (
            <p className="instructor-empty-courses">
              No courses yet — create your first course from My Courses.
            </p>
          )}
        </div>
      </section>

      {/* Instructor Tip */}
      <section className="instructor-quick-note">
        <div>
          <span className="instructor-note-icon">
            ✦
          </span>

          <div>
            <h3>Keep growing as an instructor</h3>
            <p>
              Continue improving your course content and learner experience.
            </p>
          </div>
        </div>
      </section>

    </div>
  )
}

export default InstructorDashboard
