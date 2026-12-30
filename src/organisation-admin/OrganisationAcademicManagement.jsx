
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import OrganisationExportButton from '../components/OrganisationExportButton'

const API = 'http://localhost:5000/api'

function OrganisationAcademicManagement() {
  const [counts, setCounts] = useState({
    departments: null,
    classes: null,
    courses: null,
  })

  const [progress, setProgress] = useState({
    completed: 0,
    inProgress: 0,
    notStarted: 0,
    totalStudentsTracked: 0,
    averageProgress: 0,
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchAcademicData = useCallback(async () => {
    const token = localStorage.getItem('nexoraToken')

    if (!token) {
      setError('Please log in with an Organisation Admin account.')
      setLoading(false)
      return
    }

    setError('')

    try {
      const headers = {
        Authorization: `Bearer ${token}`,
      }

      const [departmentResponse, classResponse, courseResponse] =
        await Promise.all([
          fetch(`${API}/departments`, { headers }),
          fetch(`${API}/academic-groups`, { headers }),
          fetch(`${API}/organisation-courses`, { headers }),
        ])

      const responses = [
        departmentResponse,
        classResponse,
        courseResponse,
      ]

      const results = await Promise.all(
        responses.map(async (response) => {
          const data = await response.json()

          if (!response.ok) {
            throw new Error(data.message || 'Unable to load academic data.')
          }

          return data
        })
      )

      const [departmentData, classData, courseData] = results

      const courses = courseData.courses || []

      setCounts({
        departments: (departmentData.departments || []).length,
        classes: (classData.classes || []).length,
        courses: courses.length,
      })

      const summary = courses.reduce(
        (total, course) => {
          const item = course.progressSummary || {}

          total.completed += Number(item.completed || 0)
          total.inProgress += Number(item.inProgress || 0)
          total.notStarted += Number(item.notStarted || 0)
          total.totalStudentsTracked += Number(
            item.totalStudentsTracked || 0
          )

          total.weightedProgress +=
            Number(item.averageProgress || 0) *
            Number(item.totalStudentsTracked || 0)

          return total
        },
        {
          completed: 0,
          inProgress: 0,
          notStarted: 0,
          totalStudentsTracked: 0,
          weightedProgress: 0,
        }
      )

      setProgress({
        completed: summary.completed,
        inProgress: summary.inProgress,
        notStarted: summary.notStarted,
        totalStudentsTracked: summary.totalStudentsTracked,
        averageProgress: summary.totalStudentsTracked
          ? Math.round(
              summary.weightedProgress /
              summary.totalStudentsTracked
            )
          : 0,
      })

      setLastUpdated(new Date())
    } catch (err) {
      setError(err.message || 'Unable to load academic overview.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAcademicData()

    const interval = setInterval(fetchAcademicData, 30000)

    return () => clearInterval(interval)
  }, [fetchAcademicData])

  const totalProgress =
    progress.completed +
    progress.inProgress +
    progress.notStarted

  const completedAngle = totalProgress
    ? (progress.completed / totalProgress) * 360
    : 0

  const inProgressAngle = totalProgress
    ? (progress.inProgress / totalProgress) * 360
    : 0

  const academicCards = [
    {
      icon: '🏢',
      title: 'Total Departments',
      value: counts.departments,
      description: 'View and manage organisation departments.',
      path: '/organisation-admin/departments',
    },
    {
      icon: '📦',
      title: 'Total Batches',
      value: 'Not connected',
      description: 'Batch data is not yet connected to a backend API.',
      path: '/organisation-admin/batches',
    },
    {
      icon: '👥',
      title: 'Total Classes',
      value: counts.classes,
      description: 'View and manage academic classes.',
      path: '/organisation-admin/classes',
    },
    {
      icon: '📚',
      title: 'Total Courses',
      value: counts.courses,
      description: 'View and manage organisation courses.',
      path: '/organisation-admin/courses',
    },
  ]

  const calendarCards = [
    {
      icon: '📝',
      title: 'Examinations',
      description: 'View assessment information.',
      path: '/organisation-admin/assessment',
    },
    {
      icon: '📚',
      title: 'Course Deadlines',
      description: 'View and manage course information.',
      path: '/organisation-admin/courses',
    },
    {
      icon: '🎓',
      title: 'Academic Events',
      description: 'View and manage academic events.',
      path: '/organisation-admin/calendar',
    },
  ]

  const exportData = [
    {
      'Total Departments': counts.departments ?? 'Not available',
      'Total Batches': 'Not connected',
      'Total Classes': counts.classes ?? 'Not available',
      'Total Courses': counts.courses ?? 'Not available',
      'Completed': progress.completed,
      'In Progress': progress.inProgress,
      'Not Started': progress.notStarted,
      'Tracked Students': progress.totalStudentsTracked,
      'Average Progress': `${progress.averageProgress}%`,
    },
  ]

  return (
    <div className="org-dashboard">
      <div className="org-dashboard-heading org-reports-heading">
        <div>
          <p className="org-login-label">ACADEMIC</p>
          <h1>Academic Management</h1>
          <p>Overview of your organisation's academic activities.</p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={fetchAcademicData}
            disabled={loading}
            style={{
              padding: '11px 18px',
              backgroundColor: '#493347',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            {loading ? 'Refreshing...' : '↻ Refresh'}
          </button>

          <OrganisationExportButton
            data={exportData}
            fileName="academic-management"
          />
        </div>
      </div>

      {error && (
        <p className="org-error-message" style={{ marginBottom: '18px' }}>
          {error}
        </p>
      )}

      <div className="org-department-statistics">
        <h2>📊 Academic Overview</h2>
        <p>Monitor your organisation's academic structure.</p>

        <div className="org-department-grid">
          {academicCards.map((card) => (
            <Link
              to={card.path}
              className="org-department-card"
              key={card.title}
              style={{
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <span>{card.icon}</span>
              <h3>{card.title}</h3>

              <h2
                style={{
                  color: '#493347',
                  fontSize: '25px',
                  margin: '12px 0',
                }}
              >
                {typeof card.value === 'number'
                  ? card.value
                  : card.value ?? (loading ? '...' : 'Unavailable')}
              </h2>

              <p>{card.description}</p>
            </Link>
          ))}
        </div>
      </div>

      <div className="org-course-progress">
        <h2>📈 Course Progress Overview</h2>
        <p>Monitor learning progress across your organisation.</p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '22px',
            marginTop: '22px',
          }}
        >
          <div className="org-progress-card">
            <h3>Student Progress Distribution</h3>

            <div
              style={{
                width: '190px',
                height: '190px',
                borderRadius: '50%',
                margin: '25px auto',
                background: totalProgress
                  ? `conic-gradient(
                      #493347 0deg ${completedAngle}deg,
                      #C9825B ${completedAngle}deg ${completedAngle + inProgressAngle}deg,
                      #D9C8BD ${completedAngle + inProgressAngle}deg 360deg
                    )`
                  : '#E9DED7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  width: '125px',
                  height: '125px',
                  borderRadius: '50%',
                  background: '#fff',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <strong style={{ fontSize: '27px', color: '#493347' }}>
                  {totalProgress}
                </strong>
                <span style={{ fontSize: '12px', color: '#806D7B' }}>
                  Records
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '12px' }}>
              {[
                {
                  label: 'Completed',
                  value: progress.completed,
                  color: '#493347',
                },
                {
                  label: 'In Progress',
                  value: progress.inProgress,
                  color: '#C9825B',
                },
                {
                  label: 'Not Started',
                  value: progress.notStarted,
                  color: '#D9C8BD',
                },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <span>
                    <span
                      style={{
                        display: 'inline-block',
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: item.color,
                        marginRight: '8px',
                      }}
                    />
                    {item.label}
                  </span>

                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="org-progress-card">
            <h3>Progress Summary</h3>

            <div style={{ marginTop: '25px' }}>
              <p style={{ color: '#806D7B' }}>Total Students Tracked</p>
              <h2 style={{ color: '#493347', fontSize: '32px' }}>
                {progress.totalStudentsTracked}
              </h2>

              <p style={{ color: '#806D7B', marginTop: '25px' }}>
                Average Course Progress
              </p>

              <h2 style={{ color: '#493347', fontSize: '32px' }}>
                {progress.averageProgress}%
              </h2>

              <div
                style={{
                  height: '12px',
                  background: '#E9DED7',
                  borderRadius: '20px',
                  overflow: 'hidden',
                  marginTop: '12px',
                }}
              >
                <div
                  style={{
                    width: `${progress.averageProgress}%`,
                    height: '100%',
                    background: '#C9825B',
                    borderRadius: '20px',
                    transition: 'width 0.4s ease',
                  }}
                />
              </div>

              {totalProgress === 0 && (
                <p style={{ color: '#806D7B', marginTop: '20px' }}>
                  No course progress records are available yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="org-academic-calendar">
        <h2>📅 Academic Calendar</h2>
        <p>Keep track of important academic events and schedules.</p>

        <div className="org-calendar-grid">
          {calendarCards.map((card) => (
            <Link
              to={card.path}
              className="org-calendar-item"
              key={card.title}
              style={{
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <span>{card.icon}</span>
              <h3>{card.title}</h3>
              <p>{card.description}</p>
            </Link>
          ))}
        </div>
      </div>

      <p
        style={{
          textAlign: 'right',
          color: '#806D7B',
          fontSize: '12px',
          marginTop: '20px',
        }}
      >
        {lastUpdated
          ? `Last updated: ${lastUpdated.toLocaleTimeString()} · Auto-refreshes every 30 seconds`
          : 'Waiting for academic data...'}
      </p>
    </div>
  )
}

export default OrganisationAcademicManagement
