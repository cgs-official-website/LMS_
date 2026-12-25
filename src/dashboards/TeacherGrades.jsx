
import { useEffect, useState } from 'react'

const sampleSubmissions = [
  {
    id: 1,
    student: 'Arun Kumar',
    assignment: 'Programming Basics',
    course: 'Introduction to Programming',
    submittedOn: '2026-12-14',
    totalMarks: 100,
    obtainedMarks: null,
    feedback: '',
    status: 'Submitted',
  },
  {
    id: 2,
    student: 'Priya Sharma',
    assignment: 'HTML and CSS Task',
    course: 'Web Development Fundamentals',
    submittedOn: '2026-12-15',
    totalMarks: 50,
    obtainedMarks: null,
    feedback: '',
    status: 'Submitted',
  },
  {
    id: 3,
    student: 'Rahul Kumar',
    assignment: 'Programming Basics',
    course: 'Introduction to Programming',
    submittedOn: '2026-12-16',
    totalMarks: 100,
    obtainedMarks: null,
    feedback: '',
    status: 'Late',
  },
]

function getSubmissionStorageKey() {
  try {
    const user = JSON.parse(
      localStorage.getItem('nexora_user') || '{}'
    )

    return `nexora_teacher_demo_submissions_${user.id || user.email || 'default'}`
  } catch {
    return 'nexora_teacher_demo_submissions_default'
  }
}

function convertToGrades(submissions) {
  return submissions.map((item) => ({
    ...item,
    totalMarks: Number(item.totalMarks) || 100,
    obtainedMarks: item.obtainedMarks ?? null,
    feedback: item.feedback || '',
    sourceStatus: item.status,
    status:
      item.status === 'Reviewed' || item.status === 'Graded'
        ? 'Graded'
        : 'Pending',
  }))
}

function loadGrades() {
  try {
    const saved = localStorage.getItem(getSubmissionStorageKey())

    if (saved !== null) {
      const parsed = JSON.parse(saved)

      if (Array.isArray(parsed)) {
        return convertToGrades(parsed)
      }
    }
  } catch (error) {
    console.error('Unable to load grade records:', error)
  }

  return convertToGrades(sampleSubmissions)
}

function getPerformanceLevel(score) {
  if (score >= 90) return 'Excellent'
  if (score >= 75) return 'Good'
  if (score >= 60) return 'Satisfactory'
  return 'Needs Support'
}

function TeacherGrades() {
  const [grades, setGrades] = useState(loadGrades)
  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [selectedGrade, setSelectedGrade] = useState(null)
  const [marks, setMarks] = useState('')
  const [feedback, setFeedback] = useState('')
  const [progressLoading, setProgressLoading] = useState(true)
  const [progressError, setProgressError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function fetchStudentPerformance() {
      try {
        const token = localStorage.getItem('nexora_token')

        if (!token) {
          throw new Error('Please login again.')
        }

        const response = await fetch('/api/teacher/progress', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(
            data.message || 'Unable to load student performance.'
          )
        }

        setStudents(data.students || [])
        setProgressError('')
      } catch (error) {
        if (error.name !== 'AbortError') {
          setProgressError(
            error.message || 'Unable to load student performance.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setProgressLoading(false)
        }
      }
    }

    fetchStudentPerformance()

    return () => controller.abort()
  }, [])

  useEffect(() => {
    try {
      const submissionRecords = grades.map((grade) => ({
        id: grade.id,
        student: grade.student,
        course: grade.course,
        assignment: grade.assignment,
        submittedOn: grade.submittedOn,
        totalMarks: grade.totalMarks,
        obtainedMarks: grade.obtainedMarks,
        feedback: grade.feedback || '',
        status:
          grade.status === 'Graded'
            ? 'Reviewed'
            : grade.sourceStatus || 'Submitted',
      }))

      localStorage.setItem(
        getSubmissionStorageKey(),
        JSON.stringify(submissionRecords)
      )
    } catch (error) {
      console.error('Unable to save grade records:', error)
    }
  }, [grades])

  const getStudentPerformance = (grade) => {
    const student = students.find((item) => {
      if (
        grade.studentId != null &&
        item.studentId != null
      ) {
        return (
          String(grade.studentId) === String(item.studentId)
        )
      }

      return (
        item.name?.trim().toLowerCase() ===
          grade.student?.trim().toLowerCase() &&
        item.course?.trim().toLowerCase() ===
          grade.course?.trim().toLowerCase()
      )
    })

    if (!student) return null

    const completion = Number(student.completed)
    const assessment = Number(student.score)

    if (
      !Number.isFinite(completion) ||
      !Number.isFinite(assessment)
    ) {
      return null
    }

    const overallScore = Math.round(
      (completion + assessment) / 2
    )

    return {
      completion,
      assessment,
      overallScore,
      level: getPerformanceLevel(overallScore),
    }
  }

  const filteredGrades = grades.filter((grade) =>
    `${grade.student} ${grade.course} ${grade.assignment}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const gradedCount = grades.filter(
    (grade) => grade.status === 'Graded'
  ).length

  const pendingCount = grades.length - gradedCount

  const performanceRecords = students
    .map((student) => {
      const completion = Number(student.completed)
      const assessment = Number(student.score)

      if (
        !Number.isFinite(completion) ||
        !Number.isFinite(assessment)
      ) {
        return null
      }

      return (completion + assessment) / 2
    })
    .filter((score) => score !== null)

  const averagePerformance = performanceRecords.length
    ? Math.round(
        performanceRecords.reduce(
          (total, score) => total + score,
          0
        ) / performanceRecords.length
      )
    : 0

  // Open the separate Add/Edit Marks screen
  const handleOpenGrade = (grade) => {
    setSelectedGrade(grade)
    setMarks(
      grade.obtainedMarks === null
        ? ''
        : String(grade.obtainedMarks)
    )
    setFeedback(grade.feedback || '')
  }

  // Return to Grade Management
  const handleCloseGrade = () => {
    setSelectedGrade(null)
    setMarks('')
    setFeedback('')
  }

  const handleGradeSubmit = (event) => {
    event.preventDefault()

    if (!selectedGrade || marks === '') return

    const obtainedMarks = Number(marks)

    if (
      !Number.isFinite(obtainedMarks) ||
      obtainedMarks < 0 ||
      obtainedMarks > selectedGrade.totalMarks
    ) {
      alert(
        `Enter marks between 0 and ${selectedGrade.totalMarks}.`
      )
      return
    }

    setGrades((previousGrades) =>
      previousGrades.map((grade) =>
        grade.id === selectedGrade.id
          ? {
              ...grade,
              obtainedMarks,
              feedback: feedback.trim(),
              status: 'Graded',
            }
          : grade
      )
    )

    handleCloseGrade()

    alert('Assignment marks saved successfully!')
  }

  // Separate Add/Edit Marks screen
  if (selectedGrade) {
    return (
      <div className="teacher-dashboard grades-page">

        <header className="dashboard-header">
          <div>
            <span className="reports-eyebrow">
              ACADEMIC WORKSPACE
            </span>

            <h1>
              {selectedGrade.status === 'Graded'
                ? 'Edit Assignment Marks'
                : 'Add Assignment Marks'}
            </h1>

            <p>
              Evaluate the student's assignment and provide feedback.
            </p>
          </div>
        </header>

        <section className="teacher-courses-section grade-form-section">

          <div className="grade-section-heading">
            <div>
              <h2>Student Evaluation</h2>
              <p>
                Enter the assignment marks and feedback below.
              </p>
            </div>
          </div>

          <div className="grade-student-details">

            <p>
              <span>Student</span>
              <strong>{selectedGrade.student}</strong>
            </p>

            <p>
              <span>Course</span>
              <strong>{selectedGrade.course}</strong>
            </p>

            <p>
              <span>Assignment</span>
              <strong>{selectedGrade.assignment}</strong>
            </p>

            <p>
              <span>Maximum Marks</span>
              <strong>{selectedGrade.totalMarks}</strong>
            </p>

          </div>

          <form
            className="grade-entry-form"
            onSubmit={handleGradeSubmit}
          >

            <label htmlFor="obtainedMarks">
              Obtained Assignment Marks
            </label>

            <input
              id="obtainedMarks"
              type="number"
              min="0"
              max={selectedGrade.totalMarks}
              step="0.5"
              value={marks}
              onChange={(event) => setMarks(event.target.value)}
              placeholder="Enter assignment marks"
              required
            />

            <label htmlFor="gradeFeedback">
              Feedback
            </label>

            <textarea
              id="gradeFeedback"
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
              placeholder="Enter feedback for the student..."
              rows="4"
            />

            <div className="grade-form-actions">

              <button className="grade-save" type="submit">
                Save Marks
              </button>

              <button
                className="grade-cancel"
                type="button"
                onClick={handleCloseGrade}
              >
                Back to Grade Management
              </button>

            </div>

          </form>
        </section>

      </div>
    )
  }

  // Main Grade Management screen
  return (
    <div className="teacher-dashboard grades-page">

      <header className="dashboard-header">
        <div>
          <span className="reports-eyebrow">
            ACADEMIC WORKSPACE
          </span>

          <h1>Grade Management</h1>

          <p>
            Monitor overall student performance and manage
            individual assignment evaluations.
          </p>
        </div>
      </header>

      <section className="dashboard-overview">

        <div className="dashboard-card">
          <span>Total Submissions</span>
          <h3>{grades.length}</h3>
          <p>All assignment records</p>
        </div>

        <div className="dashboard-card">
          <span>Graded</span>
          <h3>{gradedCount}</h3>
          <p>Completed evaluations</p>
        </div>

        <div className="dashboard-card">
          <span>Pending Grades</span>
          <h3>{pendingCount}</h3>
          <p>Awaiting evaluation</p>
        </div>

        <div className="dashboard-card">
          <span>Average Student Performance</span>
          <h3>
            {progressLoading ? '...' : `${averagePerformance}%`}
          </h3>
          <p>Based on overall learning performance</p>
        </div>

      </section>

      <section className="teacher-courses-section grade-section">

        <div className="grade-section-heading">
          <div>
            <h2>Overall Performance</h2>
            <p>
              Student performance is calculated independently
              of individual assignment marks.
            </p>
          </div>
        </div>

        <div className="grade-student-details">

          <p>
            <span>Course Completion</span>
            <strong>50% Weight</strong>
          </p>

          <p>
            <span>Assessment Score</span>
            <strong>50% Weight</strong>
          </p>

          <p>
            <span>Performance Result</span>
            <strong>Overall Percentage</strong>
          </p>

        </div>

        {progressLoading && (
          <p className="grade-muted">
            Loading student performance...
          </p>
        )}

        {progressError && (
          <p className="grade-empty">
            {progressError}
          </p>
        )}

      </section>

      <section className="teacher-courses-section grade-section">

        <div className="grade-section-heading">
          <div>
            <h2>Student Grade Records</h2>
            <p>
              View overall student performance and individual
              assignment evaluation records.
            </p>
          </div>

          <input
            className="grade-search"
            type="search"
            placeholder="Search student or course..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="teacher-table-wrapper">

          <table className="teacher-table grade-table">

            <thead>
              <tr>
                <th>Student</th>
                <th>Course & Assignment</th>
                <th>Assignment Marks</th>
                <th>Overall Performance</th>
                <th>Performance Level</th>
                <th>Evaluation</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredGrades.map((grade) => {
                const performance = getStudentPerformance(grade)

                return (
                  <tr key={grade.id}>

                    <td>
                      <strong>{grade.student}</strong>
                    </td>

                    <td>
                      <div className="grade-course-info">
                        <strong>{grade.course}</strong>
                        <span>{grade.assignment}</span>
                      </div>
                    </td>

                    <td>
                      {grade.obtainedMarks === null
                        ? `— / ${grade.totalMarks}`
                        : `${grade.obtainedMarks} / ${grade.totalMarks}`}
                    </td>

                    <td>
                      {performance ? (
                        <div className="grade-performance">
                          <div className="grade-progress">
                            <span
                              style={{
                                width: `${performance.overallScore}%`,
                              }}
                            />
                          </div>

                          <strong>
                            {performance.overallScore}%
                          </strong>
                        </div>
                      ) : (
                        <span className="grade-muted">
                          Not available
                        </span>
                      )}
                    </td>

                    <td>
                      {performance ? (
                        <span className="grade-status graded">
                          {performance.level}
                        </span>
                      ) : (
                        <span className="grade-muted">
                          Awaiting data
                        </span>
                      )}
                    </td>

                    <td>
                      <span
                        className={`grade-status ${
                          grade.status === 'Graded'
                            ? 'graded'
                            : 'pending'
                        }`}
                      >
                        {grade.status}
                      </span>
                    </td>

                    <td>
                      <button
                        className="grade-action"
                        type="button"
                        onClick={() => handleOpenGrade(grade)}
                      >
                        {grade.status === 'Graded'
                          ? 'Edit'
                          : 'Add Marks'}
                      </button>
                    </td>

                  </tr>
                )
              })}
            </tbody>

          </table>

          {filteredGrades.length === 0 && (
            <p className="grade-empty">
              No matching student records found.
            </p>
          )}

        </div>
      </section>

    </div>
  )
}

export default TeacherGrades
