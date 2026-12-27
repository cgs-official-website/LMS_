import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { apiRequest } from '../services/api.js'

function getLearningDestination() {
  try {
    const token = localStorage.getItem('nexora_token')
    const storedUser = localStorage.getItem('nexora_user')

    if (!token || !storedUser) {
      return {
        path: '/register',
        label: 'Start learning',
      }
    }

    const user = JSON.parse(storedUser)
    const roles = Array.isArray(user.roles)
      ? user.roles
      : user.role
        ? [user.role]
        : []

    if (roles.includes('LEARNER')) {
      return {
        path: '/learner',
        label: 'Go to Learner Panel',
      }
    }

    return {
      path: '/',
      label: 'Explore learning',
    }
  } catch {
    return {
      path: '/register',
      label: 'Start learning',
    }
  }
}

function isAuthenticated() {
  return Boolean(localStorage.getItem('nexora_token'))
}

function CourseDetailPage() {
  const { courseSlug: courseId } = useParams()
  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [purchase, setPurchase] = useState({ state: 'idle', message: '' })
  const [purchasing, setPurchasing] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    apiRequest(`/courses/${courseId}`)
      .then((data) => { if (!cancelled) setCourse(data.course || null) })
      .catch((requestError) => { if (!cancelled) setError(requestError.message || 'Unable to load this course.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [courseId])

  const learningDestination = getLearningDestination()
  const purchasable = course?.individualPurchaseEnabled && course?.price != null && Number(course.price) > 0
  const priceLabel = purchasable ? `₹${Number(course.price).toLocaleString('en-IN')}` : null

  async function handlePurchase() {
    if (!isAuthenticated()) return
    try {
      setPurchasing(true)
      setPurchase({ state: 'idle', message: '' })
      await apiRequest(`/courses/${course.id}/purchase`, { method: 'POST' })
      setPurchase({ state: 'pending', message: 'Purchase recorded. Your course access will be activated once the payment is verified.' })
    } catch (requestError) {
      const message = requestError.message || 'Unable to start the purchase.'
      setPurchase({ state: message.toLowerCase().includes('already') ? 'owned' : 'error', message })
    } finally {
      setPurchasing(false)
    }
  }

  if (loading) {
    return (
      <section className="course-detail section">
        <div className="container empty-results"><p>Loading course…</p></div>
      </section>
    )
  }

  if (error || !course) {
    return (
      <section className="course-detail section">
        <div className="container empty-results">
          <h1>We couldn’t find that course.</h1>
          <p>
            {error || 'It may have moved. Browse the catalogue to discover another place to start.'}
          </p>
          <Link className="button" to="/courses">
            Browse courses <Icon name="arrow" size={17} />
          </Link>
        </div>
      </section>
    )
  }

  return (
    <div className="course-detail">
      <section className="course-detail__hero">
        <div className="course-detail__hero-art" aria-hidden="true">{course.category || 'NEXORA'}</div>
        <div className="course-detail__scrim" />

        <div className="container course-detail__content">
          <Link className="course-detail__back" to="/courses">
            <Icon name="arrow" size={16} /> Explore courses
          </Link>

          <span className="eyebrow">{course.category || 'Course'}</span>
          <h1>{course.title}</h1>
          <p>{course.description || 'Practical learning designed to build useful, real-world skills.'}</p>

          <div className="course-detail__meta">
            {course.level && <span>{course.level} level</span>}
            {course.durationWeeks && <span>{course.durationWeeks} week{course.durationWeeks === 1 ? '' : 's'}</span>}
            {course.instructor?.name && <span>By {course.instructor.name}</span>}
          </div>

          {purchasable ? (
            <div className="course-detail__purchase">
              {isAuthenticated() ? (
                <>
                  <button
                    type="button"
                    className="button course-detail__cta"
                    onClick={handlePurchase}
                    disabled={purchasing || purchase.state === 'pending' || purchase.state === 'owned'}
                  >
                    {purchasing ? 'Processing…' : purchase.state === 'pending' ? 'Payment pending verification' : purchase.state === 'owned' ? 'Already enrolled' : `Purchase course — ${priceLabel}`}
                  </button>
                  {purchase.message && <p className="course-detail__purchase-note" role="status">{purchase.message}</p>}
                </>
              ) : (
                <>
                  <Link className="button course-detail__cta" to="/register">
                    Register to purchase — {priceLabel} <Icon name="arrow" size={18} />
                  </Link>
                  <p className="course-detail__purchase-note">Create a free learner account, then purchase this course individually.</p>
                </>
              )}
            </div>
          ) : (
            <Link
              className="button course-detail__cta"
              to={learningDestination.path}
            >
              {learningDestination.label}
              <Icon name="arrow" size={18} />
            </Link>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container course-detail__overview">
          <div>
            <span className="eyebrow">What you’ll explore</span>
            <h2>
              A practical next step{course.category ? ` in ${course.category.toLowerCase()}` : ''}.
            </h2>
            <p>
              {course.description || 'This course is designed to help you build useful knowledge at a comfortable pace. Learn the foundations, put ideas into practice, and connect your new skills to real-world work.'}
            </p>
            {purchasable && (
              <p className="course-detail__price-line">Individual purchase: <strong>{priceLabel}</strong> {course.currency && course.currency !== 'INR' ? course.currency : ''}</p>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

export default CourseDetailPage
