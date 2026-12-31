import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import './ExploreCourses.css'

function ExploreCourses() {
  const navigate = useNavigate()

  const [courses, setCourses] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [level, setLevel] = useState('')
  const [accessType, setAccessType] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [wishlistIds, setWishlistIds] = useState([])
  const [wishlistLoading, setWishlistLoading] = useState({})

  const fetchCourses = async () => {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('nexoraToken')

      const response = await api.get('/learner-courses', {
        params: {
          search,
          category,
          level,
          accessType,
          page,
          limit: 12
        },
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      setCourses(response.data.courses || [])
      setCategories(response.data.categories || [])
      setPagination(response.data.pagination || {})
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load courses. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const fetchWishlist = async () => {
    try {
      const response = await api.get('/learner-wishlist')

      const ids = (response.data.wishlist || []).map(
        item => item.courseId
      )

      setWishlistIds(ids)
    } catch (err) {
      console.error('Unable to fetch wishlist:', err)
    }
  }

  const toggleWishlist = async (courseId) => {
    try {
      setWishlistLoading(prev => ({
        ...prev,
        [courseId]: true
      }))

      if (wishlistIds.includes(courseId)) {
        await api.delete(`/learner-wishlist/${courseId}`)

        setWishlistIds(prev =>
          prev.filter(id => id !== courseId)
        )
      } else {
        await api.post(`/learner-wishlist/${courseId}`)

        setWishlistIds(prev => [...prev, courseId])
      }
    } catch (err) {
      alert(
        err.response?.data?.message ||
        'Unable to update wishlist'
      )
    } finally {
      setWishlistLoading(prev => ({
        ...prev,
        [courseId]: false
      }))
    }
  }

  useEffect(() => {
    fetchCourses()
  }, [search, category, level, accessType, page])

  useEffect(() => {
    fetchWishlist()
  }, [])

  const clearFilters = () => {
    setSearch('')
    setCategory('')
    setLevel('')
    setAccessType('')
    setPage(1)
  }

  const formatPrice = (price) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(price)

  return (
    <div className="explore-page">

      <div className="explore-heading">
        <div>
          <p className="explore-eyebrow">
            LEARN • GROW • ACHIEVE
          </p>

          <h1>Explore Courses</h1>

          <p>
            Discover courses and build skills at your own pace.
          </p>
        </div>

        <div className="course-count">
          <strong>{pagination.totalCourses || 0}</strong>
          <span>Available Courses</span>
        </div>
      </div>

      <div className="course-filter-panel">

        <div className="course-search">
          <span>⌕</span>

          <input
            type="text"
            placeholder="Search courses..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All Categories</option>

          {categories.map(item => (
            <option key={item.id} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>

        <select
          value={level}
          onChange={(e) => {
            setLevel(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All Levels</option>
          <option value="BEGINNER">Beginner</option>
          <option value="INTERMEDIATE">Intermediate</option>
          <option value="ADVANCED">Advanced</option>
        </select>

        <select
          value={accessType}
          onChange={(e) => {
            setAccessType(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All Prices</option>
          <option value="FREE">Free</option>
          <option value="PAID">Paid</option>
        </select>

        <button
          className="clear-filter-btn"
          onClick={clearFilters}
        >
          Clear
        </button>

      </div>

      {loading ? (

        <div className="course-message">
          <div className="course-loader"></div>
          <p>Finding courses for you...</p>
        </div>

      ) : error ? (

        <div className="course-message course-error">
          <h3>Something went wrong</h3>
          <p>{error}</p>

          <button onClick={fetchCourses}>
            Try Again
          </button>
        </div>

      ) : courses.length === 0 ? (

        <div className="course-empty">
          <div className="empty-icon">◇</div>

          <h2>No courses available yet</h2>

          <p>
            We couldn't find any published courses matching your filters.
            Please check back later.
          </p>

          <button onClick={clearFilters}>
            Clear Filters
          </button>
        </div>

      ) : (

        <>
          <div className="course-results-heading">
            <h2>Available for Learning</h2>

            <span>
              {pagination.totalCourses} courses found
            </span>
          </div>

          <div className="course-grid">

            {courses.map(course => {

              const lowestPrice = course.packages?.length
                ? Math.min(
                    ...course.packages.map(pkg => Number(pkg.price))
                  )
                : null

              const isWishlisted = wishlistIds.includes(course.id)

              return (
                <article
                  className="explore-course-card"
                  key={course.id}
                >

                  <div className="course-thumbnail">

                    {course.thumbnailUrl ? (
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                      />
                    ) : (
                      <div className="course-thumbnail-placeholder">
                        <span>✦</span>
                        <small>NEXORA LEARNING</small>
                      </div>
                    )}

                    <span
                      className={`course-price-tag ${
                        course.accessType === 'FREE'
                          ? 'free-tag'
                          : 'paid-tag'
                      }`}
                    >
                      {course.accessType === 'FREE' ? 'FREE' : 'PAID'}
                    </span>

                  </div>

                  <div className="course-card-content">

                    <div className="course-category">
                      {course.category?.name || 'General'}
                    </div>

                    <h3>{course.title}</h3>

                    <button
                      className="wishlist-toggle-btn"
                      onClick={() => toggleWishlist(course.id)}
                      disabled={!!wishlistLoading[course.id]}
                    >
                      {wishlistLoading[course.id]
                        ? 'Please wait...'
                        : isWishlisted
                          ? '♥ Remove from Wishlist'
                          : '♡ Add to Wishlist'}
                    </button>

                    <p className="course-description">
                      {course.description}
                    </p>

                    <div className="course-card-meta">

                      <span>
                        ◷ {course.level?.toLowerCase()}
                      </span>

                      <span>
                        ♙ {course.instructorNames?.length
                          ? course.instructorNames.join(', ')
                          : 'Instructor'}
                      </span>

                    </div>

                    <div className="course-card-bottom">

                      <div className="course-card-price">
                        {course.accessType === 'FREE'
                          ? 'Free'
                          : lowestPrice !== null
                            ? `From ${formatPrice(lowestPrice)}`
                            : 'Package unavailable'}
                      </div>

                      <button
                        className="view-course-btn"
                        disabled={
                          course.accessType === 'PAID' &&
                          lowestPrice === null
                        }
                        onClick={() =>
                          navigate(`/learner/courses/${course.id}`)
                        }
                      >
                        View Course →
                      </button>

                    </div>

                  </div>

                </article>
              )
            })}

          </div>

          <div className="course-pagination">

            <button
              disabled={page <= 1}
              onClick={() => setPage(current => current - 1)}
            >
              ← Previous
            </button>

            <span>
              Page {pagination.currentPage || page} of{' '}
              {pagination.totalPages || 1}
            </span>

            <button
              disabled={page >= (pagination.totalPages || 1)}
              onClick={() => setPage(current => current + 1)}
            >
              Next →
            </button>

          </div>
        </>

      )}

    </div>
  )
}

export default ExploreCourses