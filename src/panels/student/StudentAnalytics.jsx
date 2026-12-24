import { useEffect, useMemo, useState } from 'react'
import api from '../../services/api'
import './StudentAnalytics.css'

function StudentAnalytics() {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadAnalytics = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/student/analytics')
      setAnalytics(response.data.data)
    } catch (err) {
      console.error('Analytics error:', err)
      setError(
        err.response?.data?.message ||
        'Unable to load performance analytics.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAnalytics()
  }, [])

  const subjects = analytics?.subjects || []
  const summary = analytics?.summary || {}

  const examResults = useMemo(() => {
    return subjects
      .flatMap((subject) =>
        (subject.examinations || []).map((exam) => ({
          ...exam,
          subjectName: subject.name,
        }))
      )
      .sort(
        (a, b) =>
          new Date(a.publishedAt || 0) -
          new Date(b.publishedAt || 0)
      )
  }, [subjects])

  const evaluatedSubjects = subjects.filter(
    (subject) => subject.average !== null
  )

  const highestSubject = [...evaluatedSubjects].sort(
    (a, b) => b.average - a.average
  )[0]

  const lowestSubject = [...evaluatedSubjects].sort(
    (a, b) => a.average - b.average
  )[0]

  if (loading) {
    return (
      <div className="student-analytics-page">
        <div className="analytics-loading">
          <div className="analytics-spinner" />
          <h3>Loading performance analytics</h3>
          <p>Fetching your academic records...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="student-analytics-page">
        <div className="analytics-error">
          <h2>Unable to load analytics</h2>
          <p>{error}</p>
          <button onClick={loadAnalytics}>
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="student-analytics-page">

      <div className="analytics-header">
        <div>
          <span className="analytics-eyebrow">
            ACADEMIC INSIGHTS
          </span>
          <h1>Performance Analytics</h1>
          <p>
            Track your performance using staff-evaluated academic records.
          </p>
          {analytics?.student?.className && (
            <span className="analytics-class-label">
              Class: {analytics.student.className}
            </span>
          )}
        </div>

        <button
          className="analytics-refresh-button"
          onClick={loadAnalytics}
        >
          ↻ Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="analytics-stat-grid">

        <div className="analytics-stat-card">
          <span className="analytics-stat-caption">
            Overall Average
          </span>
          <h2>
            {summary.overallAverage !== null &&
            summary.overallAverage !== undefined
              ? `${summary.overallAverage}%`
              : '--'}
          </h2>
          <p>Based on evaluated marks</p>
        </div>

        <div className="analytics-stat-card">
          <span className="analytics-stat-caption">
            Assigned Subjects
          </span>
          <h2>{summary.totalSubjects || 0}</h2>
          <p>Subjects assigned to your class</p>
        </div>

        <div className="analytics-stat-card">
          <span className="analytics-stat-caption">
            Evaluated Assessments
          </span>
          <h2>{summary.evaluatedAssessments || 0}</h2>
          <p>Assignments and published exam results</p>
        </div>

        <div className="analytics-stat-card">
          <span className="analytics-stat-caption">
            Assignment Completion
          </span>
          <h2>
            {summary.totalAssignments > 0
              ? `${Math.round(
                  (summary.completedAssignments /
                    summary.totalAssignments) *
                    100
                )}%`
              : '--'}
          </h2>
          <p>
            {summary.completedAssignments || 0} of{' '}
            {summary.totalAssignments || 0} submitted
          </p>
        </div>

      </div>

      {/* Subject Performance */}
      <section className="analytics-panel">
        <div className="analytics-panel-heading">
          <div>
            <h2>Subject-wise Performance</h2>
            <p>
              Marks evaluated and published by your institution
            </p>
          </div>
          <span className="analytics-panel-label">
            LIVE ACADEMIC DATA
          </span>
        </div>

        {subjects.length === 0 ? (
          <div className="analytics-empty">
            <div className="analytics-empty-icon">📚</div>
            <h3>No subjects assigned yet</h3>
            <p>
              Subjects will appear here when your institution
              assigns them to your class.
            </p>
          </div>
        ) : (
          <div className="subject-performance-list">
            {subjects.map((subject) => (
              <div
                className="subject-performance-item"
                key={subject.id}
              >
                <div className="subject-performance-info">
                  <div>
                    <h3>{subject.name}</h3>
                    <span>{subject.code || 'Subject'}</span>
                  </div>

                  <strong>
                    {subject.average !== null
                      ? `${subject.average}%`
                      : 'Not Evaluated'}
                  </strong>
                </div>

                <div className="subject-performance-track">
                  <span
                    style={{
                      width: `${Math.min(
                        subject.average || 0,
                        100
                      )}%`,
                    }}
                  />
                </div>

                <div className="subject-performance-meta">
                  <span>
                    {subject.evaluatedCount} evaluated assessment(s)
                  </span>
                  <span>
                    {subject.average !== null
                      ? `${subject.obtainedMarks} / ${subject.totalMarks} marks`
                      : 'Marks will appear after evaluation'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Assignment Details */}
      <section className="analytics-panel">
        <div className="analytics-panel-heading">
          <div>
            <h2>Assignment Performance</h2>
            <p>
              Assignment submissions and staff evaluation status
            </p>
          </div>
        </div>

        {subjects.every(
          (subject) => !subject.assignments?.length
        ) ? (
          <div className="analytics-empty compact">
            <h3>No assignments available</h3>
            <p>
              Staff-published assignments will appear here.
            </p>
          </div>
        ) : (
          <div className="analytics-table-wrapper">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Assignment</th>
                  <th>Marks</th>
                  <th>Submission</th>
                  <th>Evaluation</th>
                </tr>
              </thead>

              <tbody>
                {subjects.flatMap((subject) =>
                  (subject.assignments || []).map((assignment) => (
                    <tr key={assignment.id}>
                      <td>{subject.name}</td>
                      <td>{assignment.title}</td>
                      <td>
                        {assignment.obtainedMarks !== null
                          ? `${assignment.obtainedMarks} / ${assignment.totalMarks}`
                          : `-- / ${assignment.totalMarks}`}
                      </td>
                      <td>
                        <span className="analytics-status">
                          {assignment.status.replaceAll('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <span
                          className={
                            assignment.evaluationStatus === 'EVALUATED'
                              ? 'analytics-badge evaluated'
                              : 'analytics-badge pending'
                          }
                        >
                          {assignment.evaluationStatus === 'EVALUATED'
                            ? 'Evaluated'
                            : 'Not Evaluated'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Examination Results */}
      <section className="analytics-panel">
        <div className="analytics-panel-heading">
          <div>
            <h2>Examination Performance</h2>
            <p>Results published by your institution</p>
          </div>
        </div>

        {examResults.length === 0 ? (
          <div className="analytics-empty compact">
            <h3>No published examination results</h3>
            <p>
              Your examination marks will appear after staff publishes
              the results.
            </p>
          </div>
        ) : (
          <div className="analytics-table-wrapper">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Examination</th>
                  <th>Obtained Marks</th>
                  <th>Percentage</th>
                  <th>Result</th>
                </tr>
              </thead>

              <tbody>
                {examResults.map((exam) => (
                  <tr key={exam.id}>
                    <td>{exam.subjectName}</td>
                    <td>{exam.title}</td>
                    <td>
                      {exam.obtainedMarks} / {exam.totalMarks}
                    </td>
                    <td>{exam.percentage}%</td>
                    <td>
                      <span
                        className={
                          exam.isPassed
                            ? 'analytics-badge evaluated'
                            : 'analytics-badge pending'
                        }
                      >
                        {exam.isPassed ? 'Passed' : 'Not Passed'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Insights */}
      <section className="analytics-panel">
        <div className="analytics-panel-heading">
          <div>
            <h2>Performance Insights</h2>
            <p>Based on your evaluated academic records</p>
          </div>
        </div>

        {evaluatedSubjects.length === 0 ? (
          <div className="analytics-empty compact">
            <h3>Insights are not available yet</h3>
            <p>
              Your insights will appear after your assessments
              are evaluated.
            </p>
          </div>
        ) : (
          <div className="analytics-insights-grid">
            <div className="insight-card">
              <span className="insight-symbol">★</span>
              <div>
                <h3>Strongest Subject</h3>
                <p>
                  {highestSubject.name} – {highestSubject.average}%
                </p>
              </div>
            </div>

            <div className="insight-card">
              <span className="insight-symbol">◎</span>
              <div>
                <h3>Needs More Attention</h3>
                <p>
                  {lowestSubject.name} – {lowestSubject.average}%
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      <p className="analytics-footer-note">
        Performance information is based on academic records
        evaluated and published by your institution.
      </p>

    </div>
  )
}

export default StudentAnalytics