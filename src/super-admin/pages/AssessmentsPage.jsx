
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Modal, PageHeader, StatusBadge } from '../components/UI.jsx'
import { apiRequest } from '../../services/api.js'

export default function AssessmentsPage() {
  const [assessments, setAssessments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [attempts, setAttempts] = useState(null)
  const [attemptsLoading, setAttemptsLoading] = useState(false)
  const [attemptsError, setAttemptsError] = useState('')

  const loadAssessments = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await apiRequest('/super-admin/assessments')
      setAssessments(Array.isArray(data.assessments) ? data.assessments : [])
    } catch (requestError) {
      setError(requestError.message || 'Unable to load assessments')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAssessments()
  }, [loadAssessments])

  const visibleAssessments = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return assessments
    return assessments.filter((assessment) =>
      `${assessment.title} ${assessment.course?.title || ''}`.toLowerCase().includes(term)
    )
  }, [assessments, search])

  const totalAttempts = assessments.reduce(
    (sum, assessment) => sum + (assessment._count?.attempts || 0),
    0
  )
  const publishedCount = assessments.filter(
    (assessment) => assessment.status === 'PUBLISHED'
  ).length
  const draftCount = assessments.filter(
    (assessment) => assessment.status === 'DRAFT'
  ).length

  async function loadAttempts(assessment) {
    setAttempts({ assessment, rows: [], loading: true })
    setAttemptsError('')
    setAttemptsLoading(true)
    try {
      const data = await apiRequest(`/super-admin/assessments/${assessment.id}/attempts`)
      setAttempts({
        assessment,
        rows: Array.isArray(data.attempts) ? data.attempts : [],
      })
    } catch (requestError) {
      setAttemptsError(requestError.message || 'Unable to load assessment attempts')
      setAttempts({ assessment, rows: [] })
    } finally {
      setAttemptsLoading(false)
    }
  }

  return (
    <div className="sa-dashboard sa-assessment-page">
      <PageHeader
        eyebrow="LEARNING OPERATIONS"
        title="Assessment Management"
        description="Monitor platform assessments and inspect learner submissions."
        status={loading ? 'Loading' : error ? 'Connection Error' : 'Live Data'}
      />

      {error && <p className="sa-form-error" role="alert">{error}</p>}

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
          <p>Published</p>
          <h2>{publishedCount}</h2>
          <span>Available to learners</span>
        </article>

        <article className="sa-metric-card">
          <p>Draft</p>
          <h2>{draftCount}</h2>
          <span>Not yet published</span>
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

          <div className="sa-toolbar-controls">
            <label className="sa-search-control">
              <span>Search</span>
              <input
                type="search"
                placeholder="Search assessments or courses..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <span className="sa-assessment-count">
              {visibleAssessments.length} Records
            </span>
          </div>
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
              {visibleAssessments.map((assessment, index) => (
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
                      {Array.isArray(assessment.questions) ? assessment.questions.length : 0}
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

              {!loading && !visibleAssessments.length && (
                <tr>
                  <td colSpan="6">
                    <div className="sa-empty-state">
                      {assessments.length
                        ? 'No assessments match your search.'
                        : 'No assessments have been created yet.'}
                    </div>
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td colSpan="6">
                    <div className="sa-empty-state">Loading assessments...</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="sa-assessment-footer">
          <span>Showing {visibleAssessments.length} assessment records</span>
          <span>Read only · Grading managed by teaching staff</span>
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

            {attemptsError && (
              <p className="sa-form-error" role="alert">{attemptsError}</p>
            )}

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
                          {attempt.score != null ? Number(attempt.score) : 'Not graded'}
                        </strong>
                      </td>

                      <td>
                        {new Date(attempt.startedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}

                  {!attemptsLoading && !attempts.rows.length && !attemptsError && (
                    <tr>
                      <td colSpan="4">
                        <div className="sa-empty-state">
                          No attempts have been submitted.
                        </div>
                      </td>
                    </tr>
                  )}

                  {attemptsLoading && (
                    <tr>
                      <td colSpan="4">
                        <div className="sa-empty-state">Loading attempts...</div>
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
