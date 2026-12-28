
import { useEffect, useMemo, useState } from 'react'

const periodOptions = [
  { value: '7', label: 'Last 7 Days' },
  { value: '30', label: 'Last 30 Days' },
  { value: '90', label: 'Last 90 Days' },
]

const activityData = {
  7: [
    { label: 'Mon', learners: 32, completions: 18 },
    { label: 'Tue', learners: 45, completions: 25 },
    { label: 'Wed', learners: 38, completions: 22 },
    { label: 'Thu', learners: 55, completions: 31 },
    { label: 'Fri', learners: 48, completions: 27 },
    { label: 'Sat', learners: 62, completions: 36 },
    { label: 'Sun', learners: 52, completions: 30 },
  ],
  30: [
    { label: 'Week 1', learners: 42, completions: 24 },
    { label: 'Week 2', learners: 55, completions: 32 },
    { label: 'Week 3', learners: 68, completions: 41 },
    { label: 'Week 4', learners: 85, completions: 53 },
  ],
  90: [
    { label: 'Month 1', learners: 48, completions: 28 },
    { label: 'Month 2', learners: 65, completions: 39 },
    { label: 'Month 3', learners: 85, completions: 54 },
  ],
}

function weightedAverage(courses, field) {
  const totalLearners = courses.reduce(
    (total, course) => total + course.learners,
    0,
  )

  if (!totalLearners) return 0

  const total = courses.reduce(
    (sum, course) => sum + course[field] * course.learners,
    0,
  )

  return Math.round(total / totalLearners)
}

function InstructorReports() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedPeriod, setSelectedPeriod] = useState('30')
  const [selectedCourse, setSelectedCourse] = useState('All')

  useEffect(() => {
    async function fetchReports() {
      try {
        setLoading(true)
        setError('')

        const token = localStorage.getItem('nexora_token')

        if (!token) {
          throw new Error('Please log in again to view reports.')
        }

        const response = await fetch('/api/instructor/reports', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to fetch reports.')
        }

        const formattedCourses = (data.courses || []).map((course) => ({
          id: course.id,
          name: course.title,
          category: course.category || 'General',
          learners: Number(course.learners) || 0,
          completion: Number(course.completion) || 0,
          averageScore: Number(course.averageScore) || 0,
          engagement: Number(course.engagement) || 0,
          submissions: Number(course.submissions) || 0,
          gradedAssessments: Number(course.gradedAssessments) || 0,
          pendingAssessments: Number(course.pendingAssessments) || 0,
        }))

        setCourses(formattedCourses)
      } catch (err) {
        setError(err.message || 'Something went wrong while loading reports.')
      } finally {
        setLoading(false)
      }
    }

    fetchReports()
  }, [])

  const visibleCourses = useMemo(
    () =>
      courses.filter(
        (course) =>
          selectedCourse === 'All' || course.name === selectedCourse,
      ),
    [courses, selectedCourse],
  )

  const totalLearners = visibleCourses.reduce(
    (total, course) => total + course.learners,
    0,
  )

  const averageCompletion = weightedAverage(
    visibleCourses,
    'completion',
  )

  const averageScore = weightedAverage(
    visibleCourses,
    'averageScore',
  )

  const averageEngagement = weightedAverage(
    visibleCourses,
    'engagement',
  )

  const totalSubmissions = visibleCourses.reduce(
    (total, course) => total + course.submissions,
    0,
  )

  const totalGradedAssessments = visibleCourses.reduce(
    (total, course) => total + course.gradedAssessments,
    0,
  )

  const chartData = useMemo(
    () => activityData[selectedPeriod],
    [selectedPeriod],
  )

  const maximumActivity = Math.max(
    ...chartData.map((item) => item.learners),
    1,
  )

  const topCourse = [...visibleCourses].sort(
    (a, b) => b.averageScore - a.averageScore,
  )[0]

  if (loading) {
    return (
      <div className="instructor-reports-page">
        <div className="instructor-reports-header">
          <div>
            <span className="instructor-header-label">
              PERFORMANCE INSIGHTS
            </span>
            <h1>Reports & Analytics</h1>
            <p>Loading your course reports...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="instructor-reports-page">
        <div className="instructor-reports-header">
          <div>
            <span className="instructor-header-label">
              PERFORMANCE INSIGHTS
            </span>
            <h1>Reports & Analytics</h1>
            <p>{error}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="instructor-reports-page">
      <div className="instructor-reports-header">
        <div>
          <span className="instructor-header-label">
            PERFORMANCE INSIGHTS
          </span>
          <h1>Reports & Analytics</h1>
          <p>
            Understand course performance, learner progress and
            engagement through learning reports.
          </p>
        </div>

        <div className="instructor-reports-header-count">
          <span>Reporting Period</span>
          <strong>
            {selectedPeriod === '7'
              ? '7 Days'
              : selectedPeriod === '30'
                ? '30 Days'
                : '90 Days'}
          </strong>
        </div>
      </div>

      <div className="instructor-reports-filters">
        <div>
          <label htmlFor="report-course">Course</label>
          <select
            id="report-course"
            value={selectedCourse}
            onChange={(event) => setSelectedCourse(event.target.value)}
          >
            <option value="All">All Courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.name}>
                {course.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="report-period">Reporting Period</label>
          <select
            id="report-period"
            value={selectedPeriod}
            onChange={(event) => setSelectedPeriod(event.target.value)}
          >
            {periodOptions.map((period) => (
              <option key={period.value} value={period.value}>
                {period.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="instructor-reports-stats">
        <div className="instructor-reports-stat">
          <span>Total Learners</span>
          <strong>{totalLearners}</strong>
          <small>Across selected courses</small>
        </div>

        <div className="instructor-reports-stat">
          <span>Completion Rate</span>
          <strong>{averageCompletion}%</strong>
          <small>Average learner progress</small>
        </div>

        <div className="instructor-reports-stat">
          <span>Average Assessment Score</span>
          <strong>{averageScore}%</strong>
          <small>Based on learner records</small>
        </div>

        <div className="instructor-reports-stat">
          <span>Active Learner Rate</span>
          <strong>{averageEngagement}%</strong>
          <small>Percentage of active learners</small>
        </div>
      </div>

      <div className="instructor-reports-chart-section">
        <div className="instructor-reports-section-heading">
          <div>
            <h2>Learner Activity Overview</h2>
            <p>
              Illustrative learner activity and completion values.
            </p>
          </div>
          <span>
            {periodOptions.find(
              (period) => period.value === selectedPeriod,
            )?.label}
          </span>
        </div>

        <div className="instructor-reports-chart-legend">
          <span>
            <i className="activity-legend-learners" />
            Learner Activity
          </span>
          <span>
            <i className="activity-legend-completions" />
            Completions
          </span>
        </div>

        <div className="instructor-reports-bar-chart">
          {chartData.map((item) => (
            <div className="instructor-reports-bar-group" key={item.label}>
              <div className="instructor-reports-bars">
                <div
                  className="instructor-reports-bar learners-bar"
                  style={{
                    height: `${(item.learners / maximumActivity) * 100}%`,
                  }}
                  title={`${item.learners} illustrative learner activities`}
                />
                <div
                  className="instructor-reports-bar completions-bar"
                  style={{
                    height: `${(item.completions / maximumActivity) * 100}%`,
                  }}
                  title={`${item.completions} illustrative completions`}
                />
              </div>
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        <div className="instructor-reports-chart-note">
          <span>
            This chart uses illustrative sample data, not recorded learner
            activity. The period filter changes this chart only.
          </span>
        </div>
      </div>

      <div className="instructor-reports-course-section">
        <div className="instructor-reports-section-heading">
          <div>
            <h2>Course Performance</h2>
            <p>
              Compare learner outcomes across your courses.
            </p>
          </div>
          <span>{visibleCourses.length} courses</span>
        </div>

        <div className="instructor-reports-table-wrapper">
          <table className="instructor-reports-table">
            <thead>
              <tr>
                <th>Course</th>
                <th>Learners</th>
                <th>Completion</th>
                <th>Average Score</th>
                <th>Active Learners</th>
                <th>Submissions</th>
              </tr>
            </thead>

            <tbody>
              {visibleCourses.map((course) => (
                <tr key={course.id}>
                  <td>
                    <div className="instructor-report-course-name">
                      <strong>{course.name}</strong>
                      <span>{course.category}</span>
                    </div>
                  </td>

                  <td>
                    <strong className="instructor-report-number">
                      {course.learners}
                    </strong>
                  </td>

                  <td>
                    <div className="instructor-report-metric">
                      <strong>{course.completion}%</strong>
                      <div className="instructor-report-progress-track">
                        <div
                          className="instructor-report-progress-fill"
                          style={{ width: `${course.completion}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  <td>
                    <strong className="instructor-report-number">
                      {course.averageScore}%
                    </strong>
                  </td>

                  <td>
                    <strong className="instructor-report-number">
                      {course.engagement}%
                    </strong>
                  </td>

                  <td>
                    <strong className="instructor-report-number">
                      {course.submissions}
                    </strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {visibleCourses.length === 0 && (
            <div className="instructor-reports-empty">
              <h3>No course data available</h3>
              <p>
                No learner records are currently available for this selection.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="instructor-reports-insights">
        <div className="instructor-reports-insight-card">
          <span>Assignment Submissions</span>
          <strong>{totalSubmissions}</strong>
          <p>
            Total recorded assignment submissions for the selected courses.
          </p>
        </div>

        <div className="instructor-reports-insight-card">
          <span>Graded Assessments</span>
          <strong>{totalGradedAssessments}</strong>
          <p>
            Assessment records that have been graded for the selected courses.
          </p>
        </div>

        <div className="instructor-reports-insight-card">
          <span>Top Performing Course</span>
          <strong>
            {topCourse ? topCourse.name : 'No data'}
          </strong>
          <p>Based on the average learner score.</p>
        </div>
      </div>
    </div>
  )
}

export default InstructorReports
