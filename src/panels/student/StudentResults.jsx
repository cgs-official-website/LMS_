
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './StudentResults.css'

function StudentResults() {
  const [results, setResults] = useState([])
  const [summary, setSummary] = useState({
    totalExaminations: 0,
    passedExaminations: 0,
    failedExaminations: 0,
    averagePercentage: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const response = await api.get('/student/results')
        setResults(response.data.results || [])
        setSummary(response.data.summary || summary)
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load results.')
      } finally {
        setLoading(false)
      }
    }

    fetchResults()
  }, [])

  if (loading) return <div className="student-results-page">Loading results...</div>

  if (error) {
    return <div className="student-results-page">
      <p className="results-error">{error}</p>
    </div>
  }

  return (
    <div className="student-results-page">
      <div className="results-header">
        <div>
          <h1>Results & Performance</h1>
          <p>View your examination results and academic performance.</p>
        </div>
      </div>

      <div className="results-summary">
        <div className="result-stat">
          <span>Total Examinations</span>
          <h2>{summary.totalExaminations}</h2>
        </div>
        <div className="result-stat">
          <span>Passed</span>
          <h2>{summary.passedExaminations}</h2>
        </div>
        <div className="result-stat">
          <span>Failed</span>
          <h2>{summary.failedExaminations}</h2>
        </div>
        <div className="result-stat">
          <span>Average Percentage</span>
          <h2>{summary.averagePercentage}%</h2>
        </div>
      </div>

      <div className="results-section">
        <h2>Examination Results</h2>

        {results.length === 0 ? (
          <div className="results-empty">
            <h3>No published results yet</h3>
            <p>Your examination results will appear here once they are published.</p>
          </div>
        ) : (
          <div className="results-list">
            {results.map((result) => (
              <div className="result-card" key={result.id}>
                <div className="result-card-top">
                  <div>
                    <h3>{result.examinationTitle}</h3>
                    <p>{result.subject?.name || 'Subject not specified'}</p>
                  </div>
                  <span className={result.isPassed ? 'result-status passed' : 'result-status failed'}>
                    {result.isPassed ? 'Passed' : 'Failed'}
                  </span>
                </div>

                <div className="result-details">
                  <div>
                    <span>Marks Obtained</span>
                    <strong>{result.obtainedMarks} / {result.totalMarks}</strong>
                  </div>
                  <div>
                    <span>Percentage</span>
                    <strong>{result.percentage}%</strong>
                  </div>
                  <div>
                    <span>Passing Marks</span>
                    <strong>{result.passingMarks}</strong>
                  </div>
                  <div>
                    <span>Attempt</span>
                    <strong>{result.attemptNumber}</strong>
                  </div>
                </div>

                <div className="result-progress">
                  <div style={{ width: `${Math.min(100, Math.max(0, result.percentage))}%` }} />
                </div>

                <p className="result-date">
                  Published: {result.publishedAt
                    ? new Date(result.publishedAt).toLocaleDateString()
                    : 'Date unavailable'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default StudentResults
