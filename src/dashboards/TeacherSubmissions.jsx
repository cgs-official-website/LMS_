
import { useEffect, useState } from 'react'

function TeacherSubmissions() {
  const [submissions, setSubmissions] = useState([])
  const [search, setSearch] = useState('')
  const [selectedSubmission, setSelectedSubmission] = useState(null)
  const [marks, setMarks] = useState('')
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    const fetchSubmissions = async () => {
      try {
        setLoading(true)
        setError('')

        const token = localStorage.getItem('nexora_token')

        if (!token) {
          throw new Error('Please login again.')
        }

        const response = await fetch('/api/teacher/submissions', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load submissions.')
        }

        setSubmissions(data.submissions || [])
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load submissions.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchSubmissions()

    return () => controller.abort()
  }, [])

  const handleReview = (submission) => {
    setSelectedSubmission(submission)
    setMarks(
      submission.obtainedMarks === null ||
      submission.obtainedMarks === undefined
        ? ''
        : String(submission.obtainedMarks)
    )
    setFeedback(submission.feedback || '')
  }

  const closeReview = () => {
    setSelectedSubmission(null)
    setMarks('')
    setFeedback('')
  }

  const handleSaveEvaluation = async (event) => {
    event.preventDefault()

    if (!selectedSubmission || saving || marks.trim() === '') return

    const obtainedMarks = Number(marks)

    if (
      !Number.isFinite(obtainedMarks) ||
      obtainedMarks < 0 ||
      obtainedMarks > selectedSubmission.totalMarks
    ) {
      alert(
        `Enter marks between 0 and ${selectedSubmission.totalMarks}.`
      )
      return
    }

    try {
      setSaving(true)

      const token = localStorage.getItem('nexora_token')

      if (!token) {
        throw new Error('Please login again.')
      }

      const response = await fetch(
        `/api/teacher/submissions/${selectedSubmission.id}/evaluation`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            obtainedMarks,
            feedback: feedback.trim(),
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save evaluation.')
      }

      const updatedSubmission = data.submission

      setSubmissions((previous) =>
        previous.map((item) =>
          item.id === updatedSubmission.id
            ? updatedSubmission
            : item
        )
      )

      closeReview()
      alert('Evaluation saved successfully!')
    } catch (err) {
      alert(err.message || 'Unable to save evaluation.')
    } finally {
      setSaving(false)
    }
  }

  const filteredSubmissions = submissions.filter((item) =>
    `${item.student || ''} ${item.assignment || ''} ${item.course || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const reviewedCount = submissions.filter(
    (item) => item.status === 'Reviewed'
  ).length

  const pendingCount = submissions.length - reviewedCount

  if (loading) {
    return (
      <div className="teacher-dashboard teacher-submissions-page">
        <header className="dashboard-header">
          <h1>Submission Management</h1>
          <p>Loading submissions...</p>
        </header>
      </div>
    )
  }

  if (error) {
    return (
      <div className="teacher-dashboard teacher-submissions-page">
        <header className="dashboard-header">
          <h1>Submission Management</h1>
          <p>{error}</p>
        </header>
      </div>
    )
  }

  if (selectedSubmission) {
    return (
      <div className="teacher-dashboard teacher-submissions-page">
        <button
          type="button"
          className="submission-back-btn"
          onClick={closeReview}
          disabled={saving}
        >
          ← Back
        </button>

        <header className="dashboard-header">
          <h1>Review Submission</h1>
          <p>{selectedSubmission.assignment}</p>
        </header>

        <section className="dashboard-card">
          <h3>Submission Details</h3>

          <p>Student: {selectedSubmission.student}</p>
          <p>Course: {selectedSubmission.course}</p>
          <p>Submitted On: {selectedSubmission.submittedOn}</p>
          <p>Status: {selectedSubmission.status}</p>
          <p>Maximum Marks: {selectedSubmission.totalMarks}</p>

          <form
            className="teacher-course-form"
            onSubmit={handleSaveEvaluation}
          >
            <h2>Evaluate Submission</h2>

            <label htmlFor="submission-marks">
              Obtained Marks
            </label>

            <input
              id="submission-marks"
              type="number"
              min="0"
              max={selectedSubmission.totalMarks}
              step="0.5"
              value={marks}
              onChange={(event) => setMarks(event.target.value)}
              placeholder="Enter obtained marks"
              required
              disabled={saving}
            />

            <label htmlFor="submission-feedback">
              Feedback
            </label>

            <textarea
              id="submission-feedback"
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
              placeholder="Enter feedback for the student..."
              rows="4"
              disabled={saving}
            />

            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Evaluation'}
            </button>

            <button
              type="button"
              onClick={closeReview}
              disabled={saving}
            >
              Cancel
            </button>
          </form>
        </section>
      </div>
    )
  }

  return (
    <div className="teacher-dashboard teacher-submissions-page">
      <header className="dashboard-header">
        <h1>Submission Management</h1>
        <p>Review and manage student assignment submissions.</p>
      </header>

      <section className="dashboard-overview">
        <div className="dashboard-card">
          <h3>{submissions.length}</h3>
          <p>Total Submissions</p>
        </div>

        <div className="dashboard-card">
          <h3>{pendingCount}</h3>
          <p>Pending Review</p>
        </div>

        <div className="dashboard-card">
          <h3>{reviewedCount}</h3>
          <p>Reviewed</p>
        </div>
      </section>

      <section className="teacher-courses-section">
        <div className="teacher-courses-toolbar">
          <h2>Student Submissions</h2>

          <input
            type="search"
            placeholder="Search student or assignment..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="teacher-course-list">
          {filteredSubmissions.length > 0 ? (
            filteredSubmissions.map((item) => (
              <article
                className="teacher-course-card submission-card"
                key={item.id}
              >
                <div className="submission-icon">
                  <span>📄</span>
                </div>

                <div className="submission-card-content">
                  <span
                    className={`submission-status submission-status-${(item.status || 'pending')
                      .toLowerCase()
                      .replaceAll(' ', '-')}`}
                  >
                    {item.status}
                  </span>

                  <h3>{item.assignment}</h3>

                  <p className="submission-student-name">
                    👤 {item.student}
                  </p>

                  <p className="submission-course-name">
                    📚 {item.course}
                  </p>

                  <div className="submission-meta">
                    <span>
                      Submitted: {item.submittedOn || 'Not available'}
                    </span>

                    <span>
                      Marks:{' '}
                      {item.obtainedMarks !== null &&
                      item.obtainedMarks !== undefined
                        ? `${item.obtainedMarks} / ${item.totalMarks}`
                        : `Not graded / ${item.totalMarks}`}
                    </span>
                  </div>
                </div>

                <div className="teacher-course-actions">
                  <button
                    type="button"
                    className="submission-review-btn"
                    onClick={() => handleReview(item)}
                  >
                    {item.status === 'Reviewed'
                      ? 'View Evaluation'
                      : 'Review'}
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p>No submissions found.</p>
          )}
        </div>
      </section>
    </div>
  )
}

export default TeacherSubmissions
