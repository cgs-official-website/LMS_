
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import './LearnerWishlist.css'

function LearnerWishlist() {
  const navigate = useNavigate()

  const [wishlist, setWishlist] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removingId, setRemovingId] = useState(null)

  useEffect(() => {
    fetchWishlist()
  }, [])

  const fetchWishlist = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await api.get('/learner-wishlist')
      setWishlist(response.data.wishlist || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load wishlist')
    } finally {
      setLoading(false)
    }
  }

  const handleRemove = async (courseId) => {
    if (!window.confirm('Remove this course from your wishlist?')) return

    setRemovingId(courseId)
    setError('')

    try {
      await api.delete(`/learner-wishlist/${courseId}`)

      setWishlist((previous) =>
        previous.filter((item) => item.courseId !== courseId)
      )
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to remove course')
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <div className="wishlist-page">
      <div className="wishlist-header">
        <div>
          <h1>My Wishlist</h1>
          <p>Courses you have saved for learning later.</p>
        </div>

        <span className="wishlist-count">
          {wishlist.length} Courses
        </span>
      </div>

      {error && <div className="wishlist-error">{error}</div>}

      {loading ? (
        <div className="wishlist-loading">Loading wishlist...</div>
      ) : wishlist.length === 0 ? (
        <div className="wishlist-empty">
          <div className="wishlist-empty-icon">♡</div>
          <h2>Your Wishlist is Empty</h2>
          <p>Save interesting courses and access them here.</p>

          <button
            className="wishlist-browse-btn"
            onClick={() => navigate('/learner/explore-courses')}
          >
            Explore Courses
          </button>
        </div>
      ) : (
        <div className="wishlist-grid">
          {wishlist.map((item) => (
            <div className="wishlist-card" key={item.id}>
              <div>
                <span className="wishlist-label">Saved Course</span>

                <h3>{item.course?.title || 'Untitled Course'}</h3>

                <p>
                  {item.course?.description ||
                    'No course description available.'}
                </p>
              </div>

              <div className="wishlist-card-actions">
                <button
                  className="wishlist-view-btn"
                  onClick={() =>
                    navigate(`/learner/courses/${item.courseId}`)
                  }
                >
                  View Course
                </button>

                <button
                  className="wishlist-remove-btn"
                  onClick={() => handleRemove(item.courseId)}
                  disabled={removingId === item.courseId}
                >
                  {removingId === item.courseId ? 'Removing...' : 'Remove'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default LearnerWishlist
