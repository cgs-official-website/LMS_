
const sampleReports = [
  {
    id: 1,
    course: 'React Fundamentals',
    students: 25,
    completed: 20,
    averageScore: 82,
    completionRate: 80,
  },
  {
    id: 2,
    course: 'JavaScript Basics',
    students: 30,
    completed: 24,
    averageScore: 76,
    completionRate: 80,
  },
  {
    id: 3,
    course: 'Web Development',
    students: 20,
    completed: 12,
    averageScore: 88,
    completionRate: 60,
  },
]

function getTeacherStorageSuffix() {
  try {
    const user = JSON.parse(
      localStorage.getItem('nexora_user') || '{}'
    )
    return user.id || user.email || 'default'
  } catch {
    return 'default'
  }
}

function readDemoData(key) {
  try {
    const saved = localStorage.getItem(key)

    if (saved !== null) {
      const parsed = JSON.parse(saved)
      return Array.isArray(parsed) ? parsed : null
    }
  } catch (error) {
    console.error(`Unable to read ${key}:`, error)
  }

  return null
}

function loadReports() {
  const suffix = getTeacherStorageSuffix()

  const courses = readDemoData(
    `nexora_teacher_demo_courses_${suffix}`
  )

  const students = readDemoData(
    `nexora_teacher_demo_progress_${suffix}`
  )

  const submissions = readDemoData(
    `nexora_teacher_demo_submissions_${suffix}`
  )

  if (courses === null) {
    return sampleReports
  }

  const courseRecords = courses || []
  const studentRecords = students || []
  const submissionRecords = submissions || []

  // IMPORTANT: Only count courses from My Courses.
  // Progress and Submissions cannot add extra courses.
  const courseNames = [
    ...new Set(
      courseRecords
        .map((item) => item.title)
        .filter(Boolean)
    ),
  ]

  return courseNames.map((courseName, index) => {
    const course = courseRecords.find(
      (item) => item.title === courseName
    )

    const courseStudents = studentRecords.filter(
      (item) => item.course === courseName
    )

    const courseSubmissions = submissionRecords.filter(
      (item) => item.course === courseName
    )

    const gradedSubmissions = courseSubmissions.filter(
      (item) =>
        (item.status === 'Reviewed' || item.status === 'Graded') &&
        item.obtainedMarks !== null &&
        Number(item.totalMarks) > 0
    )

    const studentNames = new Set([
      ...courseStudents.map((item) => item.name).filter(Boolean),
      ...courseSubmissions.map((item) => item.student).filter(Boolean),
    ])

    const studentCount =
      studentNames.size || Number(course?.students) || 0

    const completedStudents = courseStudents.length
      ? courseStudents.filter(
          (item) => Number(item.completed) >= 100
        ).length
      : new Set(
          courseSubmissions
            .filter(
              (item) =>
                item.status === 'Reviewed' ||
                item.status === 'Graded'
            )
            .map((item) => item.student)
        ).size

    const scoreValues = courseStudents
      .map((item) => Number(item.score))
      .filter(
        (score) =>
          Number.isFinite(score) && score >= 0 && score <= 100
      )

    const submissionScores = gradedSubmissions.map(
      (item) =>
        (Number(item.obtainedMarks) / Number(item.totalMarks)) * 100
    )

    const finalScores = scoreValues.length
      ? scoreValues
      : submissionScores

    const averageScore = finalScores.length
      ? Math.round(
          finalScores.reduce((total, score) => total + score, 0) /
            finalScores.length
        )
      : 0

    const progressValues = courseStudents
      .map((item) => Number(item.completed))
      .filter(
        (value) =>
          Number.isFinite(value) && value >= 0 && value <= 100
      )

    const completionRate = progressValues.length
      ? Math.round(
          progressValues.reduce((total, value) => total + value, 0) /
            progressValues.length
        )
      : courseSubmissions.length
        ? Math.round(
            (gradedSubmissions.length / courseSubmissions.length) * 100
          )
        : 0

    return {
      id: course?.id ?? `report-${index}`,
      course: courseName,
      students: studentCount,
      completed: Math.min(completedStudents, studentCount),
      averageScore,
      completionRate,
    }
  })
}

function TeacherReports() {
  const reports = loadReports()

  const totalStudents = reports.reduce(
    (total, report) => total + report.students,
    0
  )

  const totalCompleted = reports.reduce(
    (total, report) => total + report.completed,
    0
  )

  const averageScore = reports.length
    ? Math.round(
        reports.reduce(
          (total, report) => total + report.averageScore, 0
        ) / reports.length
      )
    : 0

  const overallCompletion = totalStudents
    ? Math.round(
        reports.reduce(
          (total, report) =>
            total + report.completionRate * report.students,
          0
        ) / totalStudents
      )
    : 0

  return (
    <div className="teacher-dashboard reports-page">

      <header className="dashboard-header">
        <div>
          <span className="reports-eyebrow">ACADEMIC INSIGHTS</span>
          <h1>Reports & Analytics</h1>
          <p>Monitor course performance and understand student progress.</p>
        </div>
      </header>

      <section className="dashboard-overview reports-overview">
        <div className="dashboard-card">
          <span>Total Courses</span>
          <h3>{reports.length}</h3>
          <p>Courses under your management</p>
        </div>

        <div className="dashboard-card">
          <span>Total Students</span>
          <h3>{totalStudents}</h3>
          <p>Students across all courses</p>
        </div>

        <div className="dashboard-card">
          <span>Average Score</span>
          <h3>{averageScore}%</h3>
          <p>Average course assessment score</p>
        </div>

        <div className="dashboard-card">
          <span>Completion Rate</span>
          <h3>{overallCompletion}%</h3>
          <p>Overall course completion</p>
        </div>
      </section>

      <section className="teacher-courses-section report-section">
        <div className="report-section-heading">
          <div>
            <h2>Course Performance</h2>
            <p>Detailed learning outcomes for each course.</p>
          </div>
          <span className="report-count">
            {reports.length} Courses
          </span>
        </div>

        <div className="teacher-table-wrapper">
          <table className="teacher-table report-table">
            <thead>
              <tr>
                <th>Course Name</th>
                <th>Students</th>
                <th>Completed</th>
                <th>Average Score</th>
                <th>Completion Rate</th>
              </tr>
            </thead>

            <tbody>
              {reports.map((report) => (
                <tr key={report.id}>
                  <td><strong>{report.course}</strong></td>
                  <td>{report.students}</td>
                  <td>{report.completed}</td>
                  <td><strong>{report.averageScore}%</strong></td>
                  <td>
                    <div className="report-progress-cell">
                      <div className="report-progress">
                        <span style={{ width: `${report.completionRate}%` }} />
                      </div>
                      <strong>{report.completionRate}%</strong>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {reports.length === 0 && (
            <p className="grade-empty">
              No course performance records available.
            </p>
          )}
        </div>
      </section>

      <section className="teacher-courses-section report-section">
        <div className="report-section-heading">
          <div>
            <h2>Performance Summary</h2>
            <p>A quick overview of student learning outcomes.</p>
          </div>
        </div>

        <div className="report-summary-grid">
          <div className="report-summary-item">
            <span>Students Completed</span>
            <strong>{totalCompleted}</strong>
          </div>

          <div className="report-summary-item">
            <span>Students Remaining</span>
            <strong>{totalStudents - totalCompleted}</strong>
          </div>

          <div className="report-summary-item">
            <span>Average Score</span>
            <strong>{averageScore}%</strong>
          </div>
        </div>
      </section>

    </div>
  )
}

export default TeacherReports
