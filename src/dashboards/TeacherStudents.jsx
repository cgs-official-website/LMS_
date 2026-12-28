
import { useEffect, useMemo, useState } from 'react'

const getInvitationStorageKey = () => {
  try {
    const user = JSON.parse(
      localStorage.getItem('nexora_user') || '{}'
    )

    return `nexora_teacher_invitations_${user.id || user.email || 'demo'}`
  } catch {
    return 'nexora_teacher_invitations_demo'
  }
}

const createToken = () => {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID().replace(/-/g, '')
  }

  return `${Date.now()}${Math.random().toString(36).slice(2)}`
}

function TeacherStudents() {
  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('All')
  const [selectedStudent, setSelectedStudent] = useState(null)

  const [selectedCourse, setSelectedCourse] = useState('')
  const [validity, setValidity] = useState('7')

  const [invitations, setInvitations] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem(getInvitationStorageKey()) || '[]'
      )
    } catch {
      return []
    }
  })

  const [copiedId, setCopiedId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Fetch existing teacher students
  useEffect(() => {
    const controller = new AbortController()

    const fetchStudents = async () => {
      try {
        setLoading(true)
        setError('')

        const token = localStorage.getItem('nexora_token')

        if (!token) {
          throw new Error('Please log in again as a Teacher.')
        }

        const response = await fetch('/api/teacher/students', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load students.')
        }

        setStudents(
          Array.isArray(data.students) ? data.students : []
        )
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Fetch students error:', err)
          setError(err.message || 'Unable to load students.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchStudents()

    return () => controller.abort()
  }, [])

  // Save invitations in browser storage
  useEffect(() => {
    localStorage.setItem(
      getInvitationStorageKey(),
      JSON.stringify(invitations)
    )
  }, [invitations])

  // Get available course names from student records
  const availableCourses = useMemo(
    () => [
      ...new Set(
        students
          .map((student) => student.course)
          .filter(Boolean)
      ),
    ],
    [students]
  )

  const activeStudents = students.filter(
    (student) => student.status === 'Active'
  ).length

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      `${student.name} ${student.email} ${student.course}`
        .toLowerCase()
        .includes(search.toLowerCase())

    const matchesCourse =
      courseFilter === 'All' || student.course === courseFilter

    return matchesSearch && matchesCourse
  })

  const getInitials = (name = '') =>
    name
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()

  // Generate a demo invitation
  const handleGenerateInvitation = () => {
    if (!selectedCourse) return

    const token = createToken()
    const createdAt = new Date()
    const expiryDate = new Date(createdAt)

    expiryDate.setDate(
      expiryDate.getDate() + Number(validity)
    )

    const newInvitation = {
      id: token,
      token,
      course: selectedCourse,
      link: `${window.location.origin}/course-invitation/${token}`,
      createdAt: createdAt.toISOString(),
      expiresAt: expiryDate.toISOString(),
    }

    setInvitations((previous) => [
      newInvitation,
      ...previous,
    ])

    setCopiedId('')
  }

  // Copy invitation link
  const handleCopyLink = async (link, id) => {
    try {
      await navigator.clipboard.writeText(link)
      setCopiedId(id)
    } catch (err) {
      console.error('Copy invitation link error:', err)
      alert('Unable to copy automatically. Please copy the link manually.')
    }
  }

  const getInvitationStatus = (invitation) =>
    new Date(invitation.expiresAt).getTime() <= Date.now()
      ? 'Expired'
      : 'Active'

  const formatDate = (date) =>
    new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })

  // Student Details View
  if (selectedStudent) {
    return (
      <div className="teacher-dashboard students-page">
        <button
          type="button"
          className="student-back-btn"
          onClick={() => setSelectedStudent(null)}
        >
          ← Back
        </button>

        <header className="dashboard-header">
          <span className="students-eyebrow">
            STUDENT MANAGEMENT
          </span>

          <h1>Student Details</h1>
          <p>View individual student information.</p>
        </header>

        <section className="student-detail-card">
          <div className="student-detail-header">
            <div className="student-avatar student-avatar-large">
              {getInitials(selectedStudent.name)}
            </div>

            <div>
              <h2>{selectedStudent.name}</h2>
              <p>{selectedStudent.email}</p>

              <span className="student-status">
                {selectedStudent.status}
              </span>
            </div>
          </div>

          <div className="student-detail-divider" />

          <div className="student-detail-grid">
            <div>
              <span>Student Name</span>
              <strong>{selectedStudent.name}</strong>
            </div>

            <div>
              <span>Email Address</span>
              <strong>{selectedStudent.email}</strong>
            </div>

            <div>
              <span>Enrolled Course</span>
              <strong>{selectedStudent.course}</strong>
            </div>

            <div>
              <span>Account Status</span>
              <strong>{selectedStudent.status}</strong>
            </div>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="teacher-dashboard students-page">
      <header className="dashboard-header">
        <span className="students-eyebrow">
          TEACHING WORKSPACE
        </span>

        <h1>Student Management</h1>

        <p>
          View students, manage course invitations and track enrolments.
        </p>
      </header>

      {/* Student Statistics */}
      <section className="student-overview">
        <article className="student-stat-card">
          <div className="student-stat-icon">👥</div>

          <div>
            <span>Total Students</span>
            <h2>{students.length}</h2>
            <p>Students in your courses</p>
          </div>
        </article>

        <article className="student-stat-card">
          <div className="student-stat-icon">✓</div>

          <div>
            <span>Active Students</span>
            <h2>{activeStudents}</h2>
            <p>Currently active</p>
          </div>
        </article>
      </section>

      {/* Course Invitation Generator */}
      <section className="student-invite-section">
        <div className="student-invite-header">
          <div>
            <span className="students-eyebrow">
              COURSE INVITATIONS
            </span>

            <h2>Course Invitation Generator</h2>

            <p>
              Generate a separate invitation link for each course.
            </p>
          </div>

          <div className="student-invite-icon">✉</div>
        </div>

        <div className="student-invite-form">
          <div className="student-invite-field">
            <label htmlFor="invite-course">
              Select Course
            </label>

            <select
              id="invite-course"
              value={selectedCourse}
              onChange={(event) => setSelectedCourse(event.target.value)}
              disabled={availableCourses.length === 0}
            >
              <option value="">
                {availableCourses.length === 0
                  ? 'No courses available yet'
                  : 'Choose a course'}
              </option>

              {availableCourses.map((course) => (
                <option key={course} value={course}>
                  {course}
                </option>
              ))}
            </select>
          </div>

          <div className="student-invite-field">
            <label htmlFor="invite-validity">
              Invitation Validity
            </label>

            <select
              id="invite-validity"
              value={validity}
              onChange={(event) => setValidity(event.target.value)}
            >
              <option value="7">7 Days</option>
              <option value="14">14 Days</option>
              <option value="30">30 Days</option>
            </select>
          </div>

          <div className="student-invite-actions">
            <button
              type="button"
              className="student-generate-invite-btn"
              onClick={handleGenerateInvitation}
              disabled={!selectedCourse}
            >
              Generate Invitation Link
            </button>

            <button
              type="button"
              className="student-invite-reset-btn"
              onClick={() => {
                setSelectedCourse('')
                setValidity('7')
              }}
            >
              Reset
            </button>
          </div>
        </div>

        <p className="student-invite-note">
          Each generated invitation is saved in this browser as demo data.
        </p>
      </section>

      {/* Invitation History */}
      <section className="student-invitation-history">
        <div className="student-invitation-heading">
          <div>
            <h2>Invitation History</h2>
            <p>Manage your generated course invitation links.</p>
          </div>

          <span className="student-invitation-count">
            {invitations.length} Invitations
          </span>
        </div>

        {invitations.length === 0 ? (
          <div className="student-empty">
            <h3>No invitations generated yet</h3>
            <p>
              Select a course above and generate your first invitation link.
            </p>
          </div>
        ) : (
          <div className="student-invitation-list">
            {invitations.map((invitation) => {
              const status = getInvitationStatus(invitation)

              return (
                <article
                  className="student-invitation-card"
                  key={invitation.id}
                >
                  <div className="student-invitation-top">
                    <h3>{invitation.course}</h3>

                    <span
                      className={`student-invitation-status ${
                        status === 'Active'
                          ? 'invitation-active'
                          : 'invitation-expired'
                      }`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="student-invitation-dates">
                    <div>
                      <span>Created on</span>
                      <strong>{formatDate(invitation.createdAt)}</strong>
                    </div>

                    <div>
                      <span>Expires on</span>
                      <strong>{formatDate(invitation.expiresAt)}</strong>
                    </div>
                  </div>

                  <div className="student-invitation-link">
                    <input
                      className="student-invitation-url"
                      type="text"
                      value={invitation.link}
                      readOnly
                      aria-label="Invitation link"
                    />

                    <button
                      type="button"
                      className="student-copy-invite-btn"
                      onClick={() =>
                        handleCopyLink(invitation.link, invitation.id)
                      }
                      disabled={status === 'Expired'}
                    >
                      {copiedId === invitation.id
                        ? 'Copied!'
                        : 'Copy Link'}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        <p className="student-invite-note">
          Demo links are generated for preview. Student enrolment and
          invitation validation require a future acceptance page and backend.
        </p>
      </section>


      {/* Student Directory */}
      <section className="student-list-section">
        <div className="student-list-toolbar">
          <div>
            <h2>Student Directory</h2>
            <p>
              View student profiles and course information.
            </p>
          </div>

          <div className="student-directory-filters">
            <select
              value={courseFilter}
              onChange={(event) => setCourseFilter(event.target.value)}
            >
              <option value="All">All Courses</option>

              {availableCourses.map((course) => {
                const count = students.filter(
                  (student) => student.course === course
                ).length

                return (
                  <option key={course} value={course}>
                    {course} ({count} students)
                  </option>
                )
              })}
            </select>

            <input
              type="search"
              placeholder="Search name, email or course..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="student-empty">
            <p>Loading students...</p>
          </div>
        ) : error ? (
          <div className="student-empty">
            <h3>Unable to load students</h3>
            <p>{error}</p>
          </div>
        ) : (
          <div className="student-list">
            {filteredStudents.length > 0 ? (
              filteredStudents.map((student) => (
                <article
                  className="student-list-card"
                  key={student.id}
                >
                  <div className="student-avatar">
                    {getInitials(student.name)}
                  </div>

                  <div className="student-main-info">
                    <h3>{student.name}</h3>
                    <p>{student.email}</p>
                  </div>

                  <div className="student-course-info">
                    <span>Enrolled Course</span>
                    <strong>{student.course}</strong>
                  </div>

                  <span className="student-status">
                    {student.status}
                  </span>

                  <button
                    type="button"
                    className="student-view-btn"
                    onClick={() => setSelectedStudent(student)}
                  >
                    View Details
                  </button>
                </article>
              ))
            ) : (
              <div className="student-empty">
                <h3>No students found</h3>
                <p>
                  Try searching with another name, email or course.
                </p>
              </div>
            )}
          </div>
        )}

        {!loading && !error && (
          <div className="student-list-footer">
            Showing {filteredStudents.length} of {students.length} students
          </div>
        )}
      </section>
    </div>
  )
}

export default TeacherStudents
