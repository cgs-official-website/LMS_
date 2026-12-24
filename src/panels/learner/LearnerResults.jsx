
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerResults.css'

function LearnerResults() {
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const token = localStorage.getItem('token')

        const response = await api.get('/learner-results', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        setResults(response.data.results || [])
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load examination results.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchResults()
  }, [])

  if (loading) {
    return <div className="results-loading">Loading results...</div>
  }

  return (
    <div className="learner-results">

      <div className="results-header">
        <div>
          <h2>Examination Results</h2>
          <p>View your published examination results and performance.</p>
        </div>

        <span className="results-count">
          {results.length} Results
        </span>
      </div>

      {error && (
        <div className="results-error">{error}</div>
      )}

      {!error && results.length === 0 ? (
        <div className="results-empty">
          <h3>No Results Available</h3>
          <p>
            Your published examination results will appear here.
          </p>
        </div>
      ) : (
        <div className="results-grid">
          {results.map(result => (
            <div className="result-card" key={result.id}>

              <div className="result-card-header">
                <span className="result-course">
                  {result.examination?.course?.title || 'Course'}
                </span>

                <span className={`result-status ${
                  result.isPassed ? 'passed' : 'failed'
                }`}>
                  {result.isPassed ? 'Passed' : 'Failed'}
                </span>
              </div>

              <h3>{result.examination?.title || 'Examination'}</h3>

              <div className="result-marks">
                <div>
                  <span>Obtained Marks</span>
                  <strong>
                    {result.obtainedMarks} / {result.totalMarks}
                  </strong>
                </div>

                <div>
                  <span>Percentage</span>
                  <strong>
                    {Number(result.percentage).toFixed(2)}%
                  </strong>
                </div>
              </div>

              <div className="result-progress">
                <div
                  className="result-progress-fill"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, Number(result.percentage) || 0)
                    )}%`
                  }}
                />
              </div>

              <div className="result-extra">
                <p>
                  <strong>Attempt:</strong>{' '}
                  {result.attempt?.attemptNumber || '-'}
                </p>

                <p>
                  <strong>Published:</strong>{' '}
                  {result.publishedAt
                    ? new Date(result.publishedAt).toLocaleDateString()
                    : 'Not available'}
                </p>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  )
}

export default LearnerResults
