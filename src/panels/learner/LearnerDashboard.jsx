
import { useEffect, useState } from 'react'
import './LearnerDashboard.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function LearnerDashboard() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const token = localStorage.getItem('nexoraToken')

        if (!token) {
          setError('Please login to view your learner dashboard.')
          return
        }

        const response = await fetch(`${API_URL}/api/learner/dashboard`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const text = await response.text()

let result

try {
  result = JSON.parse(text)
} catch {
  throw new Error(
    `Backend returned HTML instead of JSON. Status: ${response.status}. Check API route.`
  )
}

        if (!response.ok) {
          throw new Error(result.message || 'Unable to load dashboard.')
        }

        setDashboard(result.data || result)
      } catch (err) {
        setError(err.message || 'Something went wrong.')
      } finally {
        setLoading(false)
      }
    }

    fetchDashboard()
  }, [])

  if (loading) {
    return <div className="learner-loading">Loading your dashboard...</div>
  }

  if (error) {
    return <div className="learner-message">{error}</div>
  }

  const courses = dashboard?.courses || []

  return (
    <div className="learner-dashboard">
      <section className="learner-welcome">
        <div>
          <span className="learner-eyebrow">LEARNER PORTAL</span>
          <h1>Welcome back, {dashboard?.name || 'Learner'}!</h1>
          <p>Continue your learning journey and achieve your goals.</p>
        </div>
        <div className="learner-welcome-icon">✦</div>
      </section>

      <section className="learner-stats">
        <article className="learner-stat-card">
          <span>Enrolled Courses</span>
          <strong>{dashboard?.enrolledCourses ?? courses.length}</strong>
        </article>

        <article className="learner-stat-card">
          <span>Completed Courses</span>
          <strong>{dashboard?.completedCourses ?? 0}</strong>
        </article>

        <article className="learner-stat-card">
          <span>In Progress</span>
          <strong>{dashboard?.inProgressCourses ?? 0}</strong>
        </article>

        <article className="learner-stat-card">
          <span>Certificates</span>
          <strong>{dashboard?.certificates ?? 0}</strong>
        </article>
      </section>

      <section className="learner-section">
        <div className="learner-section-heading">
          <div>
            <span className="learner-eyebrow">YOUR LEARNING</span>
            <h2>Continue Learning</h2>
          </div>
        </div>

        {courses.length === 0 ? (
          <div className="learner-empty">
            <div className="learner-empty-icon">◎</div>
            <h3>No courses yet</h3>
            <p>Explore the course catalogue and enrol in a course to begin learning.</p>
          </div>
        ) : (
          <div className="learner-course-grid">
            {courses.map((course) => (
              <article className="learner-course-card" key={course.id}>
                <div className="learner-course-top">
                  <span>{course.category || 'Course'}</span>
                  <span>{course.progress ?? 0}%</span>
                </div>
                <h3>{course.title || course.name}</h3>
                <p>{course.instructorName || 'Instructor'}</p>
                <div className="learner-progress-track">
                  <div
                    className="learner-progress-fill"
                    style={{ width: `${Math.min(100, Math.max(0, Number(course.progress) || 0))}%` }}
                  />
                </div>
                <p className="learner-progress-label">Course progress</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="learner-section learner-activity">
        <h2>Learning Activity</h2>
        <p>{dashboard?.activityMessage || 'Your learning activity will appear here as you progress through your courses.'}</p>
      </section>
    </div>
  )
}

export default LearnerDashboard
