
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import './MyLearning.css'

function MyLearning() {
  const navigate = useNavigate()

  const [enrolments, setEnrolments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('ALL')

  useEffect(() => {
    const fetchMyLearning = async () => {
      try {
        setLoading(true)
        setError('')

        const token = localStorage.getItem('nexoraToken')

        const response = await api.get('/learner-enrolments', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        setEnrolments(response.data.enrolments || [])
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load your enrolled courses.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchMyLearning()
  }, [])

  const filteredEnrolments = enrolments.filter((item) => {
    if (filter === 'ALL') return true
    return item.status === filter
  })

  if (loading) {
    return (
      <div className="my-learning-message">
        <div className="course-loader"></div>
        Loading your learning courses...
      </div>
    )
  }

  return (
    <div className="my-learning-page">

      <div className="my-learning-header">
        <div>
          <span className="learning-eyebrow">YOUR LEARNING SPACE</span>
          <h1>My Learning</h1>
          <p>Access and continue all your enrolled courses.</p>
        </div>

        <button
          className="explore-learning-btn"
          onClick={() => navigate('/learner/courses')}
        >
          Explore Courses →
        </button>
      </div>

      <div className="learning-summary">
        <div className="learning-summary-card">
          <span>Total Enrolments</span>
          <strong>{enrolments.length}</strong>
        </div>

        <div className="learning-summary-card">
          <span>Active Courses</span>
          <strong>
            {enrolments.filter(item => item.status === 'ACTIVE').length}
          </strong>
        </div>

        <div className="learning-summary-card">
          <span>Completed Courses</span>
          <strong>
            {enrolments.filter(item => item.status === 'COMPLETED').length}
          </strong>
        </div>
      </div>

      <div className="learning-filter-section">
        <h2>Your Enrolled Courses</h2>

        <div className="learning-filters">
          {['ALL', 'ACTIVE', 'COMPLETED', 'CANCELLED'].map((item) => (
            <button
              key={item}
              className={filter === item ? 'active' : ''}
              onClick={() => setFilter(item)}
            >
              {item === 'ALL'
                ? 'All Courses'
                : item.charAt(0) + item.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="my-learning-empty">
          <h3>Unable to load courses</h3>
          <p>{error}</p>
        </div>
      ) : filteredEnrolments.length === 0 ? (
        <div className="my-learning-empty">
          <div className="learning-empty-icon">✦</div>
          <h3>
            {filter === 'ALL'
              ? 'You have not enrolled in any courses yet.'
              : `No ${filter.toLowerCase()} courses found.`}
          </h3>
          <p>Explore available courses and start your learning journey.</p>

          <button
            className="explore-learning-btn"
            onClick={() => navigate('/learner/courses')}
          >
            Explore Courses
          </button>
        </div>
      ) : (
        <div className="my-learning-grid">
          {filteredEnrolments.map((item) => (
            <div className="my-learning-card" key={item.id}>

              <div className="my-learning-thumbnail">
                {item.course.thumbnailUrl ? (
                  <img
                    src={item.course.thumbnailUrl}
                    alt={item.course.title}
                  />
                ) : (
                  <div className="learning-thumbnail-placeholder">
                    NEXORA
                  </div>
                )}

                <span className={`learning-status ${item.status.toLowerCase()}`}>
                  {item.status}
                </span>
              </div>

              <div className="my-learning-card-content">
                <span className="learning-card-category">
                  {item.course.category?.name || 'General'}
                </span>

                <h3>{item.course.title}</h3>

                <p className="learning-card-description">
                  {item.course.description || 'Start learning this course.'}
                </p>

                <div className="learning-card-meta">
                  <span>{item.course.level || 'All Levels'}</span>
                  <span>
                    {new Date(item.enrolledAt).toLocaleDateString('en-IN')}
                  </span>
                </div>

                {item.status === 'ACTIVE' && (
                  <button
                    className="continue-learning-btn"
                    onClick={() =>
                      navigate(`/learner/learn/${item.course.id}`)
                    }
                  >
                    Start Learning →
                  </button>
                )}

                {item.status === 'COMPLETED' && (
                  <button
                    className="continue-learning-btn"
                    onClick={() => navigate('/learner/certificates')}
                  >
                    View Certificates →
                  </button>
                )}

                {item.status === 'CANCELLED' && (
                  <button
                    className="continue-learning-btn"
                    disabled
                  >
                    Enrolment Cancelled
                  </button>
                )}

              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  )
}

export default MyLearning
