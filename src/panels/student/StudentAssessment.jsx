
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import './StudentAssessment.css'

function StudentAssessment() {
  const navigate = useNavigate()

  const [assignments, setAssignments] = useState([])
  const [examinations, setExaminations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchAssessments = useCallback(async () => {
    setLoading(true)
    setError('')

    const [assignmentResult, examinationResult] =
      await Promise.allSettled([
        api.get('/student/assignments'),
        api.get('/student/examinations'),
      ])

    let hasError = false

    if (assignmentResult.status === 'fulfilled') {
      setAssignments(
        assignmentResult.value.data?.assignments || []
      )
    } else {
      console.error(
        'Student assignments error:',
        assignmentResult.reason
      )
      setAssignments([])
      hasError = true
    }

    if (examinationResult.status === 'fulfilled') {
      setExaminations(
        examinationResult.value.data?.examinations || []
      )
    } else {
      console.error(
        'Student examinations error:',
        examinationResult.reason
      )
      setExaminations([])
      hasError = true
    }

    if (hasError) {
      setError(
        'Some assessment information could not be loaded. Please refresh.'
      )
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    fetchAssessments()
  }, [fetchAssessments])

  const getAssignmentStatus = (assignment) => {
    return String(
      assignment.studentStatus ||
      assignment.submission?.status ||
      assignment.status ||
      'PENDING'
    ).toUpperCase()
  }

  const isAssignmentSubmitted = (assignment) => {
    const status = getAssignmentStatus(assignment)

    return [
      'SUBMITTED',
      'RESUBMITTED',
      'LATE_SUBMITTED',
      'GRADED',
      'EVALUATED',
      'COMPLETED',
    ].includes(status) ||
      Boolean(assignment.submittedAt) ||
      Boolean(assignment.submission?.submittedAt)
  }

  const isAssignmentEvaluated = (assignment) => {
    const status = getAssignmentStatus(assignment)

    return [
      'GRADED',
      'EVALUATED',
    ].includes(status) ||
      Boolean(assignment.gradedAt) ||
      Boolean(assignment.submission?.gradedAt) ||
      assignment.marks != null ||
      assignment.submission?.marks != null
  }

  const getExamStatus = (exam) => {
    return String(
      exam.studentStatus ||
      exam.registrationStatus ||
      exam.latestAttempt?.status ||
      exam.status ||
      'PENDING'
    ).toUpperCase()
  }

  const isExamCompleted = (exam) => {
    const status = getExamStatus(exam)

    return [
      'COMPLETED',
      'SUBMITTED',
      'EVALUATED',
      'GRADED',
      'PASSED',
      'FAILED',
    ].includes(status) ||
      Boolean(exam.result) ||
      Boolean(exam.latestAttempt?.submittedAt)
  }

  const summary = useMemo(() => {
    const total = assignments.length + examinations.length

    const submittedAssignments = assignments.filter(
      isAssignmentSubmitted
    )

    const evaluatedAssignments = assignments.filter(
      isAssignmentEvaluated
    )

    const completedExaminations = examinations.filter(
      isExamCompleted
    )

    const evaluatedExaminations = examinations.filter(
      (exam) =>
        Boolean(exam.result) ||
        Boolean(exam.latestAttempt?.result) ||
        Boolean(exam.obtainedMarks != null) ||
        ['EVALUATED', 'GRADED', 'PASSED', 'FAILED'].includes(
          getExamStatus(exam)
        )
    )

    const submitted = submittedAssignments.length +
      completedExaminations.length

    const evaluated = evaluatedAssignments.length +
      evaluatedExaminations.length

    return {
      total,
      pending: Math.max(total - submitted, 0),
      submitted,
      evaluated,
    }
  }, [assignments, examinations])

  const upcomingAssignments = useMemo(() => {
    const now = new Date()

    return assignments
      .filter((assignment) => {
        if (isAssignmentSubmitted(assignment)) return false
        if (!assignment.dueDate) return false

        const dueDate = new Date(assignment.dueDate)

        return !Number.isNaN(dueDate.getTime()) &&
          dueDate >= now
      })
      .sort(
        (a, b) =>
          new Date(a.dueDate) - new Date(b.dueDate)
      )
      .slice(0, 5)
  }, [assignments])

  const upcomingExaminations = useMemo(() => {
    const now = new Date()

    return examinations
      .filter((exam) => {
        if (isExamCompleted(exam)) return false
        if (!exam.startTime) return false

        const startTime = new Date(exam.startTime)

        return !Number.isNaN(startTime.getTime()) &&
          startTime >= now
      })
      .sort(
        (a, b) =>
          new Date(a.startTime) - new Date(b.startTime)
      )
      .slice(0, 5)
  }, [examinations])

  const recentActivity = useMemo(() => {
    const assignmentActivities = assignments
      .filter((assignment) =>
        isAssignmentSubmitted(assignment)
      )
      .map((assignment) => ({
        id: `assignment-${assignment.id}`,
        title: assignment.title || 'Assignment',
        subject: assignment.subject?.name || 'Assignment',
        type: 'Assignment',
        date:
          assignment.submittedAt ||
          assignment.submission?.submittedAt ||
          assignment.gradedAt ||
          assignment.dueDate,
        status: getAssignmentStatus(assignment),
      }))

    const examinationActivities = examinations
      .filter((exam) => isExamCompleted(exam))
      .map((exam) => ({
        id: `exam-${exam.id}`,
        title: exam.title || 'Examination',
        subject: exam.subject?.name || 'Examination',
        type: 'Examination',
        date:
          exam.latestAttempt?.submittedAt ||
          exam.submittedAt ||
          exam.endTime,
        status: getExamStatus(exam),
      }))

    return [...assignmentActivities, ...examinationActivities]
      .filter((activity) => activity.date)
      .sort(
        (a, b) =>
          new Date(b.date) - new Date(a.date)
      )
      .slice(0, 6)
  }, [assignments, examinations])

  const formatDate = (dateValue) => {
    if (!dateValue) return 'Date not available'

    const date = new Date(dateValue)

    if (Number.isNaN(date.getTime())) {
      return 'Date not available'
    }

    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const getStatusClass = (status) => {
    const normalized = String(status || 'PENDING')
      .toLowerCase()
      .replaceAll('_', '-')

    return `assessment-status assessment-status-${normalized}`
  }

  if (loading) {
    return (
      <div className="student-assessment-loading">
        <div className="assessment-loader"></div>
        <p>Loading assessment overview...</p>
      </div>
    )
  }

  return (
    <div className="student-assessment-page">
      <div className="student-assessment-header">
        <div>
          <span className="assessment-eyebrow">
            STUDENT ACADEMICS
          </span>

          <h1>Assessment Overview</h1>

          <p>
            Track your assignments, examinations and assessment
            activities in one place.
          </p>
        </div>

        <button
          type="button"
          className="assessment-refresh-button"
          onClick={fetchAssessments}
        >
          ↻ Refresh
        </button>
      </div>

      {error && (
        <div className="assessment-error">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchAssessments}
          >
            Try Again
          </button>
        </div>
      )}

      <section className="assessment-summary-grid">
        <div className="assessment-summary-card">
          <div className="assessment-card-icon total-icon">
            ▤
          </div>
          <div>
            <p>Total Assessments</p>
            <h2>{summary.total}</h2>
            <span>Assignments and examinations</span>
          </div>
        </div>

        <div className="assessment-summary-card">
          <div className="assessment-card-icon pending-icon">
            ◷
          </div>
          <div>
            <p>Pending</p>
            <h2>{summary.pending}</h2>
            <span>Awaiting completion</span>
          </div>
        </div>

        <div className="assessment-summary-card">
          <div className="assessment-card-icon submitted-icon">
            ✓
          </div>
          <div>
            <p>Submitted / Completed</p>
            <h2>{summary.submitted}</h2>
            <span>Completed assessment activities</span>
          </div>
        </div>

        <div className="assessment-summary-card">
          <div className="assessment-card-icon evaluated-icon">
            ★
          </div>
          <div>
            <p>Evaluated</p>
            <h2>{summary.evaluated}</h2>
            <span>Assessed by your teachers</span>
          </div>
        </div>
      </section>

      <section className="assessment-quick-actions">
        <div>
          <h2>Manage Your Assessments</h2>
          <p>
            Open the relevant section to view details and complete
            your academic activities.
          </p>
        </div>

        <div className="assessment-action-buttons">
          <button
            type="button"
            onClick={() => navigate('/student/assignments')}
          >
            <span>✎</span>
            View Assignments
            <span>→</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/student/examinations')}
          >
            <span>✐</span>
            View Examinations
            <span>→</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/student/results')}
          >
            <span>▥</span>
            View Results
            <span>→</span>
          </button>
        </div>
      </section>

      <div className="assessment-content-grid">
        <section className="assessment-list-section">
          <div className="assessment-section-heading">
            <div>
              <h2>Upcoming Assignments</h2>
              <p>Your pending assignments and due dates</p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/student/assignments')}
            >
              View All →
            </button>
          </div>

          {upcomingAssignments.length === 0 ? (
            <div className="assessment-empty-state">
              <span>✓</span>
              <h3>No Upcoming Assignments</h3>
              <p>
                You do not have any pending assignments with a
                future due date.
              </p>
            </div>
          ) : (
            <div className="assessment-item-list">
              {upcomingAssignments.map((assignment) => (
                <div
                  className="assessment-item"
                  key={assignment.id}
                >
                  <div className="assessment-item-icon assignment-item-icon">
                    ✎
                  </div>

                  <div className="assessment-item-details">
                    <h3>{assignment.title}</h3>
                    <p>
                      {assignment.subject?.name ||
                        'General Subject'}
                    </p>
                    <span>
                      Due: {formatDate(assignment.dueDate)}
                    </span>
                  </div>

                  <span className={getStatusClass(
                    getAssignmentStatus(assignment)
                  )}>
                    {getAssignmentStatus(assignment).replaceAll(
                      '_',
                      ' '
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="assessment-list-section">
          <div className="assessment-section-heading">
            <div>
              <h2>Upcoming Examinations</h2>
              <p>Your scheduled examinations</p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/student/examinations')}
            >
              View All →
            </button>
          </div>

          {upcomingExaminations.length === 0 ? (
            <div className="assessment-empty-state">
              <span>▣</span>
              <h3>No Upcoming Examinations</h3>
              <p>
                Your upcoming examinations will appear here
                when they are scheduled.
              </p>
            </div>
          ) : (
            <div className="assessment-item-list">
              {upcomingExaminations.map((exam) => (
                <div
                  className="assessment-item"
                  key={exam.id}
                >
                  <div className="assessment-item-icon exam-item-icon">
                    ✐
                  </div>

                  <div className="assessment-item-details">
                    <h3>{exam.title}</h3>
                    <p>
                      {exam.subject?.name || 'General Subject'}
                    </p>
                    <span>
                      Starts: {formatDate(exam.startTime)}
                    </span>
                  </div>

                  <span className={getStatusClass(
                    getExamStatus(exam)
                  )}>
                    {getExamStatus(exam).replaceAll('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="assessment-recent-section">
        <div className="assessment-section-heading">
          <div>
            <h2>Recent Assessment Activity</h2>
            <p>Your latest submitted assignments and completed exams</p>
          </div>
        </div>

        {recentActivity.length === 0 ? (
          <div className="assessment-empty-state recent-empty">
            <span>◷</span>
            <h3>No Recent Activity</h3>
            <p>
              Your submitted assignments and completed examinations
              will appear here.
            </p>
          </div>
        ) : (
          <div className="assessment-activity-list">
            {recentActivity.map((activity) => (
              <div
                className="assessment-activity-item"
                key={activity.id}
              >
                <div className="activity-indicator">
                  {activity.type === 'Assignment' ? '✎' : '✐'}
                </div>

                <div className="activity-details">
                  <h3>{activity.title}</h3>
                  <p>
                    {activity.type} · {activity.subject}
                  </p>
                </div>

                <div className="activity-meta">
                  <span className={getStatusClass(activity.status)}>
                    {activity.status.replaceAll('_', ' ')}
                  </span>
                  <small>{formatDate(activity.date)}</small>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default StudentAssessment
