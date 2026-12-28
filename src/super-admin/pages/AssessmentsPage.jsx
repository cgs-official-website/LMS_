
import { useEffect, useState } from 'react'
import { Modal, PageHeader, StatusBadge } from '../components/UI.jsx'
import {
  getDemoAssessments,
  getDemoAssessmentAttempts,
} from '../data/demoLearningData.js'

export default function AssessmentsPage() {
  const [assessments, setAssessments] = useState([])
  const [attempts, setAttempts] = useState(null)
  const [allAttempts, setAllAttempts] = useState([])

  useEffect(() => {
    const records = getDemoAssessments()
    setAssessments(records)

    const attemptRecords = records.flatMap((item) =>
      getDemoAssessmentAttempts(item.id)
    )
    setAllAttempts(attemptRecords)
  }, [])

  const totalAttempts = allAttempts.length
  const gradedAttempts = allAttempts.filter(
    (item) => item.status === 'GRADED'
  ).length
  const pendingAttempts = allAttempts.filter(
    (item) => item.status === 'SUBMITTED'
  ).length

  function loadAttempts(assessment) {
    setAttempts({
      assessment,
      rows: getDemoAssessmentAttempts(assessment.id),
    })
  }

  return (
    <div className="sa-dashboard sa-assessment-page">
      <PageHeader
        eyebrow="LEARNING OPERATIONS"
        title="Assessment Management"
        description="Monitor platform assessments and inspect learner submissions."
        status="Demo Data"
      />

      <div className="sa-metrics sa-assessment-metrics">
        <article className="sa-metric-card">
          <p>Total Assessments</p>
          <h2>{assessments.length}</h2>
          <span>Across platform courses</span>
        </article>

        <article className="sa-metric-card">
          <p>Total Attempts</p>
          <h2>{totalAttempts}</h2>
          <span>Learner assessment activity</span>
        </article>

        <article className="sa-metric-card">
          <p>Graded Attempts</p>
          <h2>{gradedAttempts}</h2>
          <span>Evaluation completed</span>
        </article>

        <article className="sa-metric-card">
          <p>Awaiting Evaluation</p>
          <h2>{pendingAttempts}</h2>
          <span>Submitted by learners</span>
        </article>
      </div>

      <section className="sa-dashboard-section sa-assessment-section">
        <div className="sa-assessment-heading">
          <div>
            <span className="sa-assessment-kicker">ASSESSMENT OVERVIEW</span>
            <h2>Platform Assessments</h2>
            <p>
              Review assessment activity across published learning programmes.
            </p>
          </div>

          <span className="sa-assessment-count">
            {assessments.length} Records
          </span>
        </div>

        <div className="sa-assessment-table-wrap">
          <table className="sa-assessment-table">
            <thead>
              <tr>
                <th>Assessment Details</th>
                <th>Course</th>
                <th>Questions</th>
                <th>Attempts</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {assessments.map((assessment, index) => (
                <tr key={assessment.id}>
                  <td>
                    <div className="sa-assessment-title-cell">
                      <span className="sa-assessment-index">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <strong>{assessment.title}</strong>
                    </div>
                  </td>

                  <td>
                    <span className="sa-assessment-course">
                      {assessment.course?.title || 'Unknown course'}
                    </span>
                  </td>

                  <td>
                    <span className="sa-assessment-number">
                      {assessment.questions?.length || 0}
                    </span>
                  </td>

                  <td>
                    <span className="sa-assessment-number">
                      {assessment._count?.attempts || 0}
                    </span>
                  </td>

                  <td>
                    <StatusBadge value={assessment.status} />
                  </td>

                  <td>
                    <button
                      type="button"
                      className="sa-assessment-view-button"
                      onClick={() => loadAttempts(assessment)}
                    >
                      View Attempts
                      <span aria-hidden="true">→</span>
                    </button>
                  </td>
                </tr>
              ))}

              {!assessments.length && (
                <tr>
                  <td colSpan="6">
                    <div className="sa-empty-state">
                      No assessments available.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="sa-assessment-footer">
          <span>Showing {assessments.length} assessment records</span>
          <span>Browser demo mode · Read only</span>
        </div>
      </section>

      <Modal
        open={Boolean(attempts)}
        title={attempts?.assessment.title || 'Assessment attempts'}
        eyebrow="LEARNER SUBMISSIONS"
        onClose={() => setAttempts(null)}
        size="wide"
      >
        {attempts && (
          <div className="sa-assessment-modal">
            <p className="sa-assessment-modal-description">
              Learner activity and submission records for this assessment.
            </p>

            <div className="sa-assessment-table-wrap">
              <table className="sa-assessment-table sa-attempt-table">
                <thead>
                  <tr>
                    <th>Learner</th>
                    <th>Status</th>
                    <th>Score</th>
                    <th>Started</th>
                  </tr>
                </thead>

                <tbody>
                  {attempts.rows.map((attempt) => (
                    <tr key={attempt.id}>
                      <td>
                        <div className="sa-attempt-learner">
                          <strong>
                            {attempt.user?.name ||
                              attempt.user?.email ||
                              'Learner'}
                          </strong>
                          <span>{attempt.user?.email || ''}</span>
                        </div>
                      </td>

                      <td>
                        <StatusBadge value={attempt.status} />
                      </td>

                      <td>
                        <strong className="sa-attempt-score">
                          {attempt.score ?? 'Not graded'}
                        </strong>
                      </td>

                      <td>
                        {new Date(attempt.startedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}

                  {!attempts.rows.length && (
                    <tr>
                      <td colSpan="4">
                        <div className="sa-empty-state">
                          No attempts have been submitted.
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="sa-assessment-readonly-note">
              Submission records are displayed for monitoring only.
              Grading is managed by the appropriate teaching staff.
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
