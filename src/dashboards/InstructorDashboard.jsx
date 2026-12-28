
import { useState } from 'react'

const stats = [
  {
    label: 'My Courses',
    value: '08',
    note: 'Courses created',
    icon: '◫',
    type: 'courses',
  },
  {
    label: 'Total Learners',
    value: '245',
    note: 'Across all courses',
    icon: '♧',
    type: 'learners',
  },
  {
    label: 'Course Revenue',
    value: '₹24,500',
    note: 'Sample earnings',
    icon: '↗',
    type: 'revenue',
  },
  {
    label: 'Average Rating',
    value: '4.8 / 5',
    note: 'Learner feedback',
    icon: '★',
    type: 'rating',
  },
]

const courses = [
  {
    id: 1,
    title: 'Full Stack Web Development',
    category: 'Programming',
    learners: 85,
    status: 'Published',
    progress: 78,
  },
  {
    id: 2,
    title: 'Python Programming',
    category: 'Programming',
    learners: 96,
    status: 'Published',
    progress: 65,
  },
  {
    id: 3,
    title: 'UI/UX Design Fundamentals',
    category: 'Design',
    learners: 64,
    status: 'Draft',
    progress: 0,
  },
]

function InstructorDashboard() {
  const [period, setPeriod] = useState('This Month')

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

      {/* Statistics */}
      <section className="instructor-stats-grid">
        {stats.map((stat) => (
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
        ))}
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
                    {course.category} <span>·</span> {course.learners} learners
                  </p>
                </div>
              </div>

              <span
                className={`instructor-status ${course.status.toLowerCase()}`}
              >
                {course.status}
              </span>

              <div className="instructor-performance-progress">
                <div>
                  <span>Completion</span>
                  <strong>{course.progress}%</strong>
                </div>

                <div className="instructor-progress-track">
                  <span
                    style={{ width: `${course.progress}%` }}
                  />
                </div>
              </div>
            </article>
          ))}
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
