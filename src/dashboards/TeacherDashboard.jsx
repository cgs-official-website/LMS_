
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

function TeacherDashboard() {
  const [teacherName, setTeacherName] = useState(() => {
    try {
      const user = JSON.parse(
        localStorage.getItem('nexora_user') || '{}'
      )
      return user.name || ''
    } catch {
      return ''
    }
  })

  const [error, setError] = useState('')

  const [stats, setStats] = useState({
    materials: '--',
    assignments: '--',
    assessments: '--',
    progress: '--',
    students: '--',
    pendingSubmissions: '--',
  })

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()

    async function fetchTeacherData(endpoint) {
      const token = localStorage.getItem('nexora_token')

      const response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load dashboard data.')
      }

      return data
    }

    async function loadTeacherDashboard() {
      const token = localStorage.getItem('nexora_token')

      if (!token) {
        setError('Please log in to view your dashboard.')
        setLoading(false)
        return
      }

      try {
        const results = await Promise.allSettled([
          fetchTeacherData('/api/teacher/profile'),
          fetchTeacherData('/api/teacher/materials'),
          fetchTeacherData('/api/teacher/assignments'),
          fetchTeacherData('/api/teacher/assessments'),
          fetchTeacherData('/api/teacher/progress'),
          fetchTeacherData('/api/teacher/students'),
          fetchTeacherData('/api/teacher/submissions'),
        ])

        if (controller.signal.aborted) return

        const getData = (index) =>
          results[index].status === 'fulfilled'
            ? results[index].value
            : null

        const profileData = getData(0)

        if (profileData?.profile) {
          setTeacherName(profileData.profile.name || '')

          const savedUser = JSON.parse(
            localStorage.getItem('nexora_user') || '{}'
          )

          localStorage.setItem(
            'nexora_user',
            JSON.stringify({
              ...savedUser,
              name: profileData.profile.name,
              email: profileData.profile.email,
            })
          )
        }

        const materials = getData(1)?.materials
        const assignments = getData(2)?.assignments
        const assessments = getData(3)?.assessments
        const progressStudents = getData(4)?.students
        const students = getData(5)?.students
        const submissions = getData(6)?.submissions

        const progressList = Array.isArray(progressStudents)
          ? progressStudents
          : []

        const averageProgress = progressList.length
          ? Math.round(
              progressList.reduce(
                (total, student) =>
                  total + Number(student.completion || 0),
                0
              ) / progressList.length
            )
          : 0

        const pendingCount = Array.isArray(submissions)
          ? submissions.filter(
              (submission) =>
                submission.obtainedMarks === null ||
                submission.obtainedMarks === undefined
            ).length
          : 0

        setStats({
          materials: Array.isArray(materials) ? materials.length : '--',
          assignments: Array.isArray(assignments)
            ? assignments.length
            : '--',
          assessments: Array.isArray(assessments)
            ? assessments.length
            : '--',
          progress: Array.isArray(progressStudents)
            ? `${averageProgress}%`
            : '--',
          students: Array.isArray(students) ? students.length : '--',
          pendingSubmissions: Array.isArray(submissions)
            ? pendingCount
            : '--',
        })

        if (results.some((result) => result.status === 'rejected')) {
          setError(
            'Some dashboard information could not be loaded. Please refresh to try again.'
          )
        } else {
          setError('')
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to connect to the server.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadTeacherDashboard()

    return () => controller.abort()
  }, [])

  const dashboardCards = [
    {
      title: 'My Courses',
      description: 'View and manage your courses.',
      value: 'Pending',
      path: '/teacher-dashboard/courses',
      icon: '📚',
    },
    {
      title: 'Learning Materials',
      description: 'Manage notes, videos and resources.',
      value: stats.materials,
      path: '/teacher-dashboard/materials',
      icon: '📂',
    },
    {
      title: 'Assignments',
      description: 'Create and manage assignments.',
      value: stats.assignments,
      path: '/teacher-dashboard/assignments',
      icon: '📝',
    },
    {
      title: 'Assessments',
      description: 'Manage quizzes and examinations.',
      value: stats.assessments,
      path: '/teacher-dashboard/assessments',
      icon: '📋',
    },
    {
      title: 'Student Progress',
      description: 'Monitor average student completion.',
      value: stats.progress,
      path: '/teacher-dashboard/progress',
      icon: '📊',
    },
    {
      title: 'My Profile',
      description: 'View your teacher information.',
      value: 'View',
      path: '/teacher-dashboard/profile',
      icon: '👤',
    },
  ]

  return (
    <div className="teacher-dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Welcome to Your Teaching Workspace</h1>
          <p>
            {teacherName
              ? `Welcome back, ${teacherName}! Manage your courses, students and learning activities.`
              : 'Manage your courses, students and learning activities.'}
          </p>
        </div>
      </header>

      {error && (
        <p role="alert" className="teacher-dashboard-error">
          {error}
        </p>
      )}

      <section className="dashboard-overview">
        {dashboardCards.map((card) => (
          <Link
            to={card.path}
            className="dashboard-card"
            key={card.title}
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            <div style={{ fontSize: '28px' }}>{card.icon}</div>

            <h3>
              {loading ? '...' : card.value}
            </h3>

            <h4>{card.title}</h4>
            <p>{card.description}</p>
            <span>Open Module →</span>
          </Link>
        ))}
      </section>

      <section className="teacher-courses-section">
        <h2>Quick Overview</h2>

        <div className="dashboard-card">
          <h3>Your Teaching Activities</h3>

          <p>
            {loading
              ? 'Loading your teaching activities...'
              : `You currently have ${stats.students} students and ${stats.pendingSubmissions} pending submissions.`}
          </p>

          <p>
            Average student progress: {loading ? '...' : stats.progress}
          </p>

          <p>
            Course catalogue integration will be completed after
            Organisation Admin integration.
          </p>
        </div>
      </section>
    </div>
  )
}

export default TeacherDashboard
