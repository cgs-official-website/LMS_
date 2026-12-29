
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../services/api'
import './CourseDetails.css'

function CourseDetails() {
  const { courseId } = useParams()
  const navigate = useNavigate()

  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [enrolling, setEnrolling] = useState(false)
  const [enrolled, setEnrolled] = useState(false)
  const [enrolmentMessage, setEnrolmentMessage] = useState('')

  // Review states
  const [reviews, setReviews] = useState([])
  const [averageRating, setAverageRating] = useState(0)
  const [totalReviews, setTotalReviews] = useState(0)
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [reviewError, setReviewError] = useState('')
  const [reviewMessage, setReviewMessage] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const [rating, setRating] = useState(5)
  const [reviewTitle, setReviewTitle] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [editingReviewId, setEditingReviewId] = useState(null)

  const token = localStorage.getItem('nexoraToken')

  const getCurrentUserId = () => {
    try {
      if (!token) return null

      const payload = JSON.parse(
        atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
      )

      return payload.userId || payload.id || null
    } catch {
      return null
    }
  }

  const currentUserId = getCurrentUserId()

  // Fetch course details
  useEffect(() => {
    const fetchCourse = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await api.get(
          `/learner-courses/${courseId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        )

        setCourse(response.data.course)
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load course details.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchCourse()
  }, [courseId])

  // Fetch course reviews
  const fetchReviews = async () => {
    try {
      setReviewsLoading(true)
      setReviewError('')

      const response = await api.get(
        `/course-reviews/${courseId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      setReviews(response.data.reviews || [])
      setAverageRating(response.data.averageRating || 0)
      setTotalReviews(response.data.totalReviews || 0)
    } catch (err) {
      setReviewError(
        err.response?.data?.message ||
        'Unable to load course reviews.'
      )
    } finally {
      setReviewsLoading(false)
    }
  }

  useEffect(() => {
    fetchReviews()
  }, [courseId])

  // Free enrolment
  const handleFreeEnrolment = async () => {
    try {
      setEnrolling(true)
      setEnrolmentMessage('')

      const response = await api.post(
        `/learner-enrolments/${courseId}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      setEnrolled(true)
      setEnrolmentMessage(
        response.data.message || 'Successfully enrolled!'
      )
    } catch (err) {
      const responseData = err.response?.data

      if (
        err.response?.status === 409 &&
        responseData?.enrolment?.status === 'ACTIVE'
      ) {
        setEnrolled(true)
      }

      setEnrolmentMessage(
        responseData?.message ||
        'Unable to enrol in this course. Please try again.'
      )
    } finally {
      setEnrolling(false)
    }
  }

  // Submit or update review
  const handleReviewSubmit = async (e) => {
    e.preventDefault()

    try {
      setSubmittingReview(true)
      setReviewError('')
      setReviewMessage('')

      const reviewData = {
        rating,
        title: reviewTitle,
        comment: reviewComment
      }

      let response

      if (editingReviewId) {
        response = await api.put(
          `/course-reviews/${editingReviewId}`,
          reviewData,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        )
      } else {
        response = await api.post(
          `/course-reviews/${courseId}`,
          reviewData,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        )
      }

      setReviewMessage(
        response.data.message || 'Review saved successfully!'
      )

      setRating(5)
      setReviewTitle('')
      setReviewComment('')
      setEditingReviewId(null)

      await fetchReviews()
    } catch (err) {
      setReviewError(
        err.response?.data?.message ||
        'Unable to save your review.'
      )
    } finally {
      setSubmittingReview(false)
    }
  }

  // Edit own review
  const handleEditReview = (review) => {
    setEditingReviewId(review.id)
    setRating(review.rating)
    setReviewTitle(review.title || '')
    setReviewComment(review.comment || '')
    setReviewMessage('')
    setReviewError('')

    document.getElementById('course-review-form')?.scrollIntoView({
      behavior: 'smooth'
    })
  }

  // Delete own review
  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete this review?')) {
      return
    }

    try {
      setReviewError('')
      setReviewMessage('')

      const response = await api.delete(
        `/course-reviews/${reviewId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      setReviewMessage(
        response.data.message || 'Review deleted successfully!'
      )

      if (editingReviewId === reviewId) {
        resetReviewForm()
      }

      await fetchReviews()
    } catch (err) {
      setReviewError(
        err.response?.data?.message ||
        'Unable to delete review.'
      )
    }
  }

  const resetReviewForm = () => {
    setEditingReviewId(null)
    setRating(5)
    setReviewTitle('')
    setReviewComment('')
  }

  const formatPrice = (price) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(price)

  const renderStars = (value) => (
    <span className="review-stars">
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          className={star <= value ? 'star-filled' : 'star-empty'}
        >
          ★
        </span>
      ))}
    </span>
  )

  if (loading) {
    return (
      <div className="course-detail-message">
        <div className="course-loader"></div>
        Loading course details...
      </div>
    )
  }

  if (error || !course) {
    return (
      <div className="course-detail-message">
        <h2>Course unavailable</h2>
        <p>{error || 'Course details could not be found.'}</p>
        <button onClick={() => navigate('/learner/courses')}>
          Back to Courses
        </button>
      </div>
    )
  }

  return (
    <div className="course-detail-page">

      <button
        className="course-back-btn"
        onClick={() => navigate('/learner/courses')}
      >
        ← Back to Courses
      </button>

      {/* COURSE DETAILS */}
      <div className="course-detail-hero">

        <div className="course-detail-info">
          <span className="detail-category">
            {course.category?.name || 'General'}
          </span>

          <h1>{course.title}</h1>

          <p className="detail-description">
            {course.description}
          </p>

          <div className="detail-meta">
            <span>{course.level}</span>
            <span>
              {course.accessType === 'FREE'
                ? 'Free Course'
                : 'Paid Course'}
            </span>
          </div>

          <div className="detail-instructors">
            <strong>Instructor(s)</strong>
            <p>
              {course.instructorNames?.length
                ? course.instructorNames.join(', ')
                : 'Instructor details not available'}
            </p>
          </div>
        </div>

        <div className="course-detail-image">
          {course.thumbnailUrl ? (
            <img src={course.thumbnailUrl} alt={course.title} />
          ) : (
            <div className="detail-image-placeholder">
              <span>✦</span>
              <p>NEXORA LEARNING</p>
            </div>
          )}
        </div>

      </div>

      {/* COURSE PURCHASE / ACCESS */}
      <section className="course-package-section">

        {course.accessType === 'FREE' ? (
          <>
            <h2>Course Access</h2>

            <div className="detail-package-card">
              <h3>Free Course</h3>
              <p>Course learning access is free.</p>
              <strong>FREE</strong>
            </div>
          </>
        ) : (
          <div className="course-checkout-panel">

            <div className="checkout-panel-header">
              <span>NEXORA COURSE ENROLLMENT</span>

              <h2>Start Learning Today</h2>

              <p>
                Get access to this course with a one-time purchase.
              </p>
            </div>

            {course.packages?.length > 0 ? (
              course.packages.map((pkg) => (
                <div
                  className="checkout-panel-content"
                  key={pkg.id}
                >

                  <div className="checkout-course-summary">

                    <div className="checkout-course-icon">
                      <span>✦</span>
                    </div>

                    <div>
                      <h3>{course.title}</h3>
                      <p>{pkg.name || 'Paid Course'}</p>
                    </div>

                  </div>

                  {pkg.description && (
                    <p className="checkout-package-description">
                      {pkg.description}
                    </p>
                  )}

                  <div className="checkout-details">

                    <div>
                      <span>Course price</span>
                      <strong>{formatPrice(pkg.price)}</strong>
                    </div>

                    <div>
                      <span>Payment type</span>
                      <strong>One-time payment</strong>
                    </div>

                    <div>
                      <span>Access duration</span>
                      <strong>
                        {pkg.durationDays
                          ? `${pkg.durationDays} Days`
                          : 'As specified'}
                      </strong>
                    </div>

                  </div>

                  <button
                    type="button"
                    className="checkout-buy-btn"
                    onClick={() =>
                      navigate('/learner/packages', {
                        state: {
                          courseId: course.id,
                          packageId: pkg.id
                        }
                      })
                    }
                  >
                    Buy Course <span>→</span>
                  </button>

                  <p className="checkout-footer">
                    No subscription · No recurring payment
                  </p>

                </div>
              ))
            ) : (
              <div className="no-package-message">
                No active packages are available for this course yet.
              </div>
            )}

          </div>
        )}

      </section>

      {/* FREE COURSE ENROLMENT */}
      {course.accessType === 'FREE' && (
        <div className="course-enrolment-section">

          <strong>Ready to start learning?</strong>

          <p>
            Enrol in this free course to access your learning materials.
          </p>

          {enrolmentMessage && (
            <p className="enrolment-feedback" role="status">
              {enrolmentMessage}
            </p>
          )}

          {enrolled ? (
            <button
              className="enrol-now-btn"
              onClick={() => navigate('/learner/my-learning')}
            >
              Go to My Learning →
            </button>
          ) : (
            <button
              className="enrol-now-btn"
              onClick={handleFreeEnrolment}
              disabled={enrolling}
            >
              {enrolling ? 'Enrolling...' : 'Enrol Now'}
            </button>
          )}

        </div>
      )}

      {/* COURSE REVIEWS AND RATINGS */}
      <section className="course-reviews-section">

        <div className="reviews-heading">

          <div>
            <h2>Course Reviews & Ratings</h2>
            <p>See what learners think about this course.</p>
          </div>

          <div className="average-rating-box">
            <strong>{Number(averageRating).toFixed(1)}</strong>
            {renderStars(Math.round(averageRating))}
            <span>{totalReviews} reviews</span>
          </div>

        </div>

        {/* REVIEW FORM */}
        <form
          id="course-review-form"
          className="course-review-form"
          onSubmit={handleReviewSubmit}
        >

          <h3>
            {editingReviewId
              ? 'Edit Your Review'
              : 'Write a Review'}
          </h3>

          <label>Your Rating</label>

          <div className="rating-selector">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                className={star <= rating ? 'selected-star' : ''}
                onClick={() => setRating(star)}
                aria-label={`Rate ${star} stars`}
              >
                ★
              </button>
            ))}
          </div>

          <label htmlFor="review-title">Review Title</label>

          <input
            id="review-title"
            type="text"
            placeholder="Enter review title (optional)"
            value={reviewTitle}
            onChange={(e) => setReviewTitle(e.target.value)}
            maxLength={100}
          />

          <label htmlFor="review-comment">Your Feedback</label>

          <textarea
            id="review-comment"
            placeholder="Share your learning experience..."
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            rows="4"
            maxLength={1000}
          />

          {reviewError && (
            <p className="review-error" role="alert">
              {reviewError}
            </p>
          )}

          {reviewMessage && (
            <p className="review-success" role="status">
              {reviewMessage}
            </p>
          )}

          <div className="review-form-actions">

            <button
              type="submit"
              className="submit-review-btn"
              disabled={submittingReview}
            >
              {submittingReview
                ? 'Saving...'
                : editingReviewId
                  ? 'Update Review'
                  : 'Submit Review'}
            </button>

            {editingReviewId && (
              <button
                type="button"
                className="cancel-review-btn"
                onClick={resetReviewForm}
              >
                Cancel
              </button>
            )}

          </div>

        </form>

        {/* REVIEW LIST */}
        <div className="reviews-list">

          <h3>Learner Feedback ({totalReviews})</h3>

          {reviewsLoading ? (
            <p>Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <div className="no-reviews-message">
              <span>☆</span>
              <h4>No reviews yet</h4>
              <p>Be the first learner to review this course!</p>
            </div>
          ) : (
            reviews.map((review) => (
              <article
                className="course-review-card"
                key={review.id}
              >

                <div className="review-card-top">

                  <div>
                    <strong>
                      {review.user?.name || 'Learner'}
                    </strong>

                    <div>{renderStars(review.rating)}</div>
                  </div>

                  <span className="review-date">
                    {new Date(review.createdAt).toLocaleDateString('en-IN')}
                  </span>

                </div>

                {review.title && <h4>{review.title}</h4>}

                {review.comment && <p>{review.comment}</p>}

                {currentUserId && review.userId === currentUserId && (
                  <div className="review-owner-actions">

                    <button
                      type="button"
                      onClick={() => handleEditReview(review)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteReview(review.id)}
                    >
                      Delete
                    </button>

                  </div>
                )}

              </article>
            ))
          )}

        </div>

      </section>

    </div>
  )
}

export default CourseDetails
