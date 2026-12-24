
import { useEffect, useState } from 'react'

function TeacherProgress() {
  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Fetch student progress from backend
  useEffect(() => {
    const controller = new AbortController()

    async function fetchProgress() {
      try {
        const token = localStorage.getItem('nexora_token')

        if (!token) {
          throw new Error('Please login again to view student progress.')
        }

        const response = await fetch('/api/teacher/progress', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load student progress.')
        }

        setStudents(Array.isArray(data.students) ? data.students : [])
        setError('')
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load student progress.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchProgress()

    return () => controller.abort()
  }, [])

  // Search students
  const filteredStudents = students.filter((student) =>
    `${student.name || ''} ${student.course || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  // Average course completion
  const averageCompletion = students.length
    ? Math.round(
        students.reduce(
          (total, student) => total + Number(student.completed || 0),
          0
        ) / students.length
      )
    : 0

  // Average assessment score
  const averageScore = students.length
    ? Math.round(
        students.reduce(
          (total, student) => total + Number(student.score || 0),
          0
        ) / students.length
      )
    : 0

  if (loading) {
    return (
      <div className="teacher-dashboard">
        <header className="dashboard-header">
          <h1>Student Progress</h1>
          <p>Loading student progress...</p>
        </header>
      </div>
    )
  }

  if (error) {
    return (
      <div className="teacher-dashboard">
        <header className="dashboard-header">
          <h1>Student Progress</h1>
          <p>{error}</p>
        </header>
      </div>
    )
  }

  return (
    <div className="teacher-dashboard teacher-progress-page">

      <header className="dashboard-header">
        <h1>Student Progress</h1>
        <p>
          Monitor student learning progress and performance.
        </p>
      </header>

      {/* Progress Statistics */}
      <section className="dashboard-overview">

        <div className="dashboard-card">
          <h3>{students.length}</h3>
          <p>Total Students</p>
        </div>

        <div className="dashboard-card">
          <h3>{averageCompletion}%</h3>
          <p>Average Course Completion</p>
        </div>

        <div className="dashboard-card">
          <h3>{averageScore}%</h3>
          <p>Average Assessment Score</p>
        </div>

      </section>

      {/* Student Performance */}
      <section className="teacher-courses-section">

        <div className="teacher-courses-toolbar">
          <h2>Student Performance</h2>

          <input
            type="search"
            placeholder="Search students..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="teacher-course-list">

          {filteredStudents.length > 0 ? (
            filteredStudents.map((student) => {
              const completion = Math.min(
                100,
                Math.max(0, Number(student.completed) || 0)
              )

              const score = Number(student.score) || 0

              const initials = (student.name || 'Student')
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part.charAt(0).toUpperCase())
                .join('')

              return (
                <article
                  className="teacher-course-card progress-card"
                  key={student.id}
                >

                  {/* Student Avatar */}
                  <div className="progress-student-avatar">
                    {initials}
                  </div>

                  {/* Student Details */}
                  <div className="progress-card-content">

                    <span className="teacher-course-category">
                      {student.status || 'In Progress'}
                    </span>

                    <h3>{student.name}</h3>

                    <p className="progress-course-name">
                      📚 {student.course}
                    </p>

                    <div className="progress-completion-heading">
                      <span>Course Completion</span>
                      <strong>{completion}%</strong>
                    </div>

                    <div
                      className="progress-bar-track"
                      role="progressbar"
                      aria-valuenow={completion}
                      aria-valuemin="0"
                      aria-valuemax="100"
                      aria-label={`${student.name} course completion`}
                    >
                      <div
                        className="progress-bar-fill"
                        style={{ width: `${completion}%` }}
                      />
                    </div>

                    <div className="progress-student-meta">
                      <span>Assessment Score: {score}%</span>
                    </div>

                  </div>

                </article>
              )
            })
          ) : (
            <p>No students found.</p>
          )}

        </div>

      </section>
    </div>
  )
}

export default TeacherProgress
