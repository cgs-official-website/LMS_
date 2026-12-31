import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api.js'

const periodOptions = [
  { value: '7', label: 'Last 7 Days', days: 7 },
  { value: '30', label: 'Last 30 Days', days: 30 },
  { value: '90', label: 'Last 90 Days', days: 90 },
  { value: 'all', label: 'All Time', days: null },
]

const inr = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

function InstructorReports() {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedPeriod, setSelectedPeriod] = useState('30')
  const [selectedCourse, setSelectedCourse] = useState('All')

  useEffect(() => {
    async function fetchReports() {
      try {
        setLoading(true)
        setError('')

        const period = periodOptions.find((p) => p.value === selectedPeriod)
        const params = new URLSearchParams()
        if (period.days) {
          const from = new Date(Date.now() - period.days * 24 * 60 * 60 * 1000)
          params.set('from', from.toISOString())
        }

        const data = await apiRequest(`/instructor/reports?${params.toString()}`)
        setReport(data)
      } catch (err) {
        setError(err.message || 'Something went wrong while loading reports.')
      } finally {
        setLoading(false)
      }
    }

    fetchReports()
  }, [selectedPeriod])

  const courses = report?.courses || []
  const overview = report?.overview || {}
  const series = report?.series || []

  const visibleCourses = useMemo(
    () => courses.filter((c) => selectedCourse === 'All' || c.id === selectedCourse),
    [courses, selectedCourse],
  )

  const totals = useMemo(() => {
    const revenue = { PENDING: 0, ALLOCATED: 0, PAID: 0, total: 0 }
    let learners = 0
    let salesTotal = 0
    let content = 0
    let assessments = 0
    for (const course of visibleCourses) {
      learners += course.learnerCount || 0
      salesTotal += course.salesTotal || 0
      content += course.contentCount || 0
      assessments += course.assessmentCount || 0
      for (const key of Object.keys(revenue)) {
        revenue[key] += course.revenue?.[key] || 0
      }
    }
    return { revenue, learners, salesTotal, content, assessments }
  }, [visibleCourses])

  const maximumActivity = Math.max(
    ...series.map((item) => Math.max(item.purchases, item.attempts)),
    1,
  )

  const topCourse = [...visibleCourses].sort(
    (a, b) => (b.revenue?.total || 0) - (a.revenue?.total || 0),
  )[0]

  const periodLabel =
    periodOptions.find((p) => p.value === selectedPeriod)?.label || ''

  if (loading) {
    return (
      <div className="instructor-reports-page">
        <div className="instructor-reports-header">
          <div>
            <span className="instructor-header-label">PERFORMANCE INSIGHTS</span>
            <h1>Reports &amp; Analytics</h1>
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
            <span className="instructor-header-label">PERFORMANCE INSIGHTS</span>
            <h1>Reports &amp; Analytics</h1>
            <p role="alert">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="instructor-reports-page">
      <div className="instructor-reports-header">
        <div>
          <span className="instructor-header-label">PERFORMANCE INSIGHTS</span>
          <h1>Reports &amp; Analytics</h1>
          <p>
            Understand course performance, learner purchases and assessment
            activity through real learning data.
          </p>
        </div>

        <div className="instructor-reports-header-count">
          <span>Reporting Period</span>
          <strong>{periodLabel.replace('Last ', '')}</strong>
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
              <option key={course.id} value={course.id}>
                {course.title}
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
          <strong>{totals.learners}</strong>
          <small>Unique paid learners in period</small>
        </div>

        <div className="instructor-reports-stat">
          <span>Your Revenue</span>
          <strong>{inr(totals.revenue.total)}</strong>
          <small>Instructor share, in period</small>
        </div>

        <div className="instructor-reports-stat">
          <span>Course Sales</span>
          <strong>{inr(totals.salesTotal)}</strong>
          <small>Gross purchase value, in period</small>
        </div>

        <div className="instructor-reports-stat">
          <span>Avg Assessment Score</span>
          <strong>
            {overview.averageScore == null ? '—' : Number(overview.averageScore).toFixed(1)}
          </strong>
          <small>Raw average of graded scores, in period</small>
        </div>
      </div>

      <div className="instructor-reports-chart-section">
        <div className="instructor-reports-section-heading">
          <div>
            <h2>Learning Activity Overview</h2>
            <p>Paid purchases and assessment attempts over {periodLabel.toLowerCase()}.</p>
          </div>
          <span>{periodLabel}</span>
        </div>

        <div className="instructor-reports-chart-legend">
          <span>
            <i className="activity-legend-learners" />
            Purchases
          </span>
          <span>
            <i className="activity-legend-completions" />
            Assessment Attempts
          </span>
        </div>

        <div className="instructor-reports-bar-chart">
          {series.length === 0 ? (
            <p>No activity in this period.</p>
          ) : (
            series.map((item) => (
              <div className="instructor-reports-bar-group" key={item.label}>
                <div className="instructor-reports-bars">
                  <div
                    className="instructor-reports-bar learners-bar"
                    style={{ height: `${(item.purchases / maximumActivity) * 100}%` }}
                    title={`${item.purchases} purchases`}
                  />
                  <div
                    className="instructor-reports-bar completions-bar"
                    style={{ height: `${(item.attempts / maximumActivity) * 100}%` }}
                    title={`${item.attempts} assessment attempts`}
                  />
                </div>
                <span>{item.label}</span>
              </div>
            ))
          )}
        </div>

        <div className="instructor-reports-chart-note">
          <span>
            Chart shows real purchase and attempt timestamps for your courses.
          </span>
        </div>
      </div>

      <div className="instructor-reports-course-section">
        <div className="instructor-reports-section-heading">
          <div>
            <h2>Course Performance</h2>
            <p>Compare learners, sales and revenue across your courses.</p>
          </div>
          <span>{visibleCourses.length} courses</span>
        </div>

        <div className="instructor-reports-table-wrapper">
          <table className="instructor-reports-table">
            <thead>
              <tr>
                <th>Course</th>
                <th>Status</th>
                <th>Learners</th>
                <th>Sales (gross)</th>
                <th>Your Revenue</th>
                <th>Revenue Status</th>
                <th>Materials (all time)</th>
                <th>Assessments (all time)</th>
              </tr>
            </thead>

            <tbody>
              {visibleCourses.map((course) => {
                const revenue = course.revenue || {}
                const pending = (revenue.PENDING || 0) + (revenue.ALLOCATED || 0)
                return (
                  <tr key={course.id}>
                    <td>
                      <div className="instructor-report-course-name">
                        <strong>{course.title}</strong>
                        <span>Created {new Date(course.createdAt).toLocaleDateString('en-GB')}</span>
                      </div>
                    </td>
                    <td><span className={`instructor-status ${course.status.toLowerCase()}`}>{course.status}</span></td>
                    <td><strong className="instructor-report-number">{course.learnerCount}</strong></td>
                    <td><strong className="instructor-report-number">{inr(course.salesTotal)}</strong></td>
                    <td><strong className="instructor-report-number">{inr(revenue.total)}</strong></td>
                    <td>
                      <span style={{ fontSize: '0.85em', color: '#6d5a68' }}>
                        Paid {inr(revenue.PAID)}{pending > 0 ? ` · Pending ${inr(pending)}` : ''}
                      </span>
                    </td>
                    <td><strong className="instructor-report-number">{course.contentCount}</strong></td>
                    <td><strong className="instructor-report-number">{course.assessmentCount}</strong></td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {visibleCourses.length === 0 && (
            <div className="instructor-reports-empty">
              <h3>No course data available</h3>
              <p>No courses or records are currently available for this selection.</p>
            </div>
          )}
        </div>
      </div>

      <div className="instructor-reports-insights">
        <div className="instructor-reports-insight-card">
          <span>Revenue — Paid</span>
          <strong>{inr(totals.revenue.PAID)}</strong>
          <p>Instructor share already paid out via allocations.</p>
        </div>

        <div className="instructor-reports-insight-card">
          <span>Revenue — Pending</span>
          <strong>{inr(totals.revenue.PENDING + totals.revenue.ALLOCATED)}</strong>
          <p>Allocated but not yet paid to you.</p>
        </div>

        <div className="instructor-reports-insight-card">
          <span>Assessment Attempts</span>
          <strong>{overview.totalAttempts || 0}</strong>
          <p>{overview.gradedAttempts || 0} graded in this period.</p>
        </div>

        <div className="instructor-reports-insight-card">
          <span>Top Course by Revenue</span>
          <strong>{topCourse && topCourse.revenue?.total > 0 ? topCourse.title : 'No data'}</strong>
          <p>Based on your allocated share.</p>
        </div>
      </div>
    </div>
  )
}

export default InstructorReports
