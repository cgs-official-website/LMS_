
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import './LearnerContinueLearning.css'

function LearnerContinueLearning() {
  const navigate = useNavigate()

  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchCourses()
  }, [])

  const fetchCourses = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/learner-continue-learning')

      setCourses(response.data.courses || [])
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load your learning courses.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleContinue = (course) => {
    if (course.lastLessonId) {
      navigate(`/learner/learn/${course.courseId}`, {
        state: {
          lessonId: course.lastLessonId,
        },
      })
    } else {
      navigate(`/learner/courses/${course.courseId}`)
    }
  }

  if (loading) {
    return <div className="continue-loading">Loading your courses...</div>
  }

  return (
    <div className="continue-learning-page">
      <div className="continue-header">
        <div>
          <span className="continue-eyebrow">NEXORA LEARNER PORTAL</span>
          <h1>Continue Learning</h1>
          <p>Pick up where you left off and keep making progress.</p>
        </div>

        <button
          className="continue-explore-btn"
          onClick={() => navigate('/learner/courses')}
        >
          Explore Courses
        </button>
      </div>

      {error && (
        <div className="continue-error">
          {error}
          <button onClick={fetchCourses}>Retry</button>
        </div>
      )}

      {!error && courses.length === 0 && (
        <div className="continue-empty">
          <h2>No enrolled courses yet</h2>
          <p>Enroll in a course to see your learning progress here.</p>
          <button onClick={() => navigate('/learner/courses')}>
            Explore Courses
          </button>
        </div>
      )}

      <div className="continue-course-grid">
        {courses.map((course) => (
          <div className="continue-course-card" key={course.enrolmentId}>
            {course.thumbnailUrl ? (
              <img
                src={course.thumbnailUrl}
                alt={course.title}
                className="continue-course-image"
              />
            ) : (
              <div className="continue-course-placeholder">
                NEXORA
              </div>
            )}

            <div className="continue-course-content">
              <h2>{course.title}</h2>

              <p className="continue-course-description">
                {course.description || 'Continue your learning journey.'}
              </p>

              <div className="continue-progress-info">
                <span>Course Progress</span>
                <strong>{course.completionPercentage}%</strong>
              </div>

              <div className="continue-progress-track">
                <div
                  className="continue-progress-fill"
                  style={{
                    width: `${course.completionPercentage}%`,
                  }}
                />
              </div>

              <p className="continue-lesson-info">
                {course.completedLessons} of {course.totalLessons} lessons completed
              </p>

              <p className="continue-next-lesson">
                Next lesson: {course.lastLessonTitle}
              </p>

              <button
                className="continue-course-btn"
                onClick={() => handleContinue(course)}
              >
                {course.completionPercentage === 100
                  ? 'Review Course'
                  : 'Continue Learning'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default LearnerContinueLearning
