
import { useEffect, useState } from 'react'
import './StudentDashboard.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function StudentDashboard() {
  const [student, setStudent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const token = localStorage.getItem('nexoraToken')

        if (!token) {
          setError('Please login to view your dashboard.')
          return
        }

        const response = await fetch(
          `${API_URL}/api/student/dashboard`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }
        )

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? 'Student dashboard API is not available yet.'
              : 'Unable to load dashboard information.'
          )
        }

        const result = await response.json()
        setStudent(result.data || result)
      } catch (err) {
        setError(err.message || 'Something went wrong.')
      } finally {
        setLoading(false)
      }
    }

    fetchDashboard()
  }, [])

  const stats = [
    {
      title: 'Total Subjects',
      value: student?.totalSubjects ?? '—',
      icon: '📚',
    },
    {
      title: 'Upcoming Classes',
      value: student?.upcomingClasses ?? '—',
      icon: '🗓️',
    },
    {
      title: 'Pending Assignments',
      value: student?.pendingAssignments ?? '—',
      icon: '📝',
    },
    {
      title: 'Upcoming Exams',
      value: student?.upcomingExams ?? '—',
      icon: '🎓',
    },
  ]

  if (loading) {
    return (
      <div className="student-dashboard">
        <div className="dashboard-message">
          Loading dashboard...
        </div>
      </div>
    )
  }

  return (
    <div className="student-dashboard">

      <div className="student-welcome">
        <div>
          <p className="welcome-label">STUDENT PORTAL</p>
          <h1>
            Welcome back{student?.name ? `, ${student.name}` : ''}!
          </h1>
          <p>Here is your academic overview.</p>
        </div>

        <div className="welcome-icon">🎓</div>
      </div>

      {error && (
        <div className="dashboard-error">
          {error}
        </div>
      )}

      <section className="student-info">
        <div>
          <span>Institution</span>
          <strong>{student?.institutionName || 'Not available'}</strong>
        </div>

        <div>
          <span>Student ID</span>
          <strong>{student?.studentId || 'Not available'}</strong>
        </div>

        <div>
          <span>Class / Department</span>
          <strong>
            {student?.className || student?.department || 'Not available'}
          </strong>
        </div>

        <div>
          <span>Academic Year</span>
          <strong>{student?.academicYear || 'Not available'}</strong>
        </div>
      </section>

      <section className="student-stats">
        {stats.map((item) => (
          <div className="student-stat-card" key={item.title}>
            <div className="stat-icon">{item.icon}</div>

            <div>
              <p>{item.title}</p>
              <h2>{item.value}</h2>
            </div>
          </div>
        ))}
      </section>

      <section className="student-dashboard-grid">

        {/* Academic Progress */}
        <div className="student-panel-card progress-card">
          <div className="panel-heading">
            <h3>Academic Progress</h3>
            <span>Your learning performance</span>
          </div>

          <div className="progress-content">
            <h2>
              {student?.academicProgress != null
                ? `${student.academicProgress}%`
                : '—'}
            </h2>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${Math.min(
                    Math.max(Number(student?.academicProgress) || 0, 0),
                    100
                  )}%`,
                }}
              />
            </div>

            <p>Academic progress information</p>
          </div>
        </div>

        {/* Upcoming Classes */}
        <div className="student-panel-card">
          <div className="panel-heading">
            <h3>Upcoming Classes</h3>
            <span>Your class schedule</span>
          </div>

          {student?.recentClasses?.length ? (
            <div className="dashboard-list">
              {student.recentClasses.map((item, index) => (
                <div
                  className="dashboard-list-item"
                  key={item.id || index}
                >
                  <strong>{item.subjectName}</strong>
                  <span>{item.time || 'Time not available'}</span>
                  <small>
                    {item.teacherName || 'Teacher not available'}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state">
              No upcoming classes available.
            </p>
          )}
        </div>

        {/* Recent Announcements */}
        <div className="student-panel-card">
          <div className="panel-heading">
            <h3>Recent Announcements</h3>
            <span>Institution updates</span>
          </div>

          {student?.announcements?.length ? (
            <div className="dashboard-list">
              {student.announcements.map((item, index) => (
                <div
                  className="dashboard-list-item"
                  key={item.id || index}
                >
                  <strong>{item.title}</strong>
                  <span>{item.message}</span>
                  <small>{item.createdAt || ''}</small>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state">
              No announcements available.
            </p>
          )}
        </div>

      </section>
    </div>
  )
}

export default StudentDashboard
