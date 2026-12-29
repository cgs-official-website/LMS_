
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './StudentFeedback.css'

function StudentFeedback() {
  const [subjects, setSubjects] = useState([])
  const [selectedSubject, setSelectedSubject] = useState(null)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const fetchFeedback = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/student/feedback')
      setSubjects(response.data.subjects || [])
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load subjects.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFeedback()
  }, [])

  const handleSubjectSelect = (subject) => {
    if (subject.submitted) return

    setSelectedSubject(subject)
    setRating(0)
    setComment('')
    setSuccess('')
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!selectedSubject) {
      setError('Please select a subject.')
      return
    }

    if (rating < 1 || rating > 5) {
      setError('Please select a rating.')
      return
    }

    try {
      setSubmitting(true)
      setError('')
      setSuccess('')

      await api.post('/student/feedback', {
        subjectId: selectedSubject.id,
        rating,
        comment: comment.trim(),
      })

      setSuccess('Your feedback was submitted successfully.')
      setSelectedSubject(null)
      setRating(0)
      setComment('')

      await fetchFeedback()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to submit feedback.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="student-feedback-page">
        <p className="feedback-loading">Loading subjects...</p>
      </div>
    )
  }

  return (
    <div className="student-feedback-page">
      <div className="feedback-header">
        <div>
          <h1>Course Feedback</h1>
          <p>
            Share your feedback about the subjects assigned to your class.
          </p>
        </div>
        <div className="feedback-header-icon">★</div>
      </div>

      {error && <div className="feedback-alert error">{error}</div>}
      {success && <div className="feedback-alert success">{success}</div>}

      {subjects.length === 0 ? (
        <div className="feedback-empty">
          <div className="feedback-empty-icon">☆</div>
          <h3>No subjects available</h3>
          <p>
            Subjects assigned to your class will appear here.
          </p>
        </div>
      ) : (
        <div className="feedback-content">
          <div className="feedback-subject-section">
            <div className="feedback-section-heading">
              <h2>Your Subjects</h2>
              <span>{subjects.length} subjects</span>
            </div>

            <div className="feedback-subject-list">
              {subjects.map((subject) => (
                <button
                  type="button"
                  key={subject.id}
                  className={`feedback-subject-card ${
                    selectedSubject?.id === subject.id ? 'active' : ''
                  } ${subject.submitted ? 'completed' : ''}`}
                  onClick={() => handleSubjectSelect(subject)}
                  disabled={subject.submitted}
                >
                  <div className="feedback-subject-icon">📘</div>

                  <div className="feedback-subject-info">
                    <h3>{subject.name}</h3>
                    <p>{subject.code || 'Subject'}</p>
                  </div>

                  {subject.submitted ? (
                    <span className="feedback-status submitted">
                      Submitted
                    </span>
                  ) : (
                    <span className="feedback-status pending">
                      Give feedback
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="feedback-form-section">
            {selectedSubject ? (
              <>
                <div className="feedback-section-heading">
                  <h2>Write Your Feedback</h2>
                </div>

                <div className="feedback-selected-subject">
                  <span>Selected Subject</span>
                  <h3>{selectedSubject.name}</h3>
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="feedback-rating-group">
                    <label>How would you rate this subject?</label>

                    <div className="feedback-stars">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          type="button"
                          key={star}
                          className={star <= rating ? 'selected' : ''}
                          onClick={() => setRating(star)}
                          aria-label={`Rate ${star} out of 5`}
                        >
                          ★
                        </button>
                      ))}
                    </div>

                    <p>
                      {rating === 0
                        ? 'Select your rating'
                        : `${rating} out of 5 stars`}
                    </p>
                  </div>

                  <div className="feedback-comment-group">
                    <label htmlFor="student-feedback-comment">
                      Your Comments (Optional)
                    </label>

                    <textarea
                      id="student-feedback-comment"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share your thoughts about this subject..."
                      maxLength={2000}
                      rows={5}
                    />

                    <small>{comment.length}/2000 characters</small>
                  </div>

                  <button
                    type="submit"
                    className="feedback-submit-button"
                    disabled={submitting}
                  >
                    {submitting ? 'Submitting...' : 'Submit Feedback'}
                  </button>
                </form>
              </>
            ) : (
              <div className="feedback-form-placeholder">
                <div>☆</div>
                <h3>Select a Subject</h3>
                <p>
                  Choose a subject from the list to share your feedback.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="feedback-note">
        <strong>Note:</strong> You can submit feedback only once for each
        assigned subject.
      </div>
    </div>
  )
}

export default StudentFeedback
