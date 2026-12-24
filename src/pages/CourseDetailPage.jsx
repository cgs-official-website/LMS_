
import { Link, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { courses, specializations } from '../data/courses.js'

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

function CourseDetailPage() {
  const { courseSlug } = useParams()
  const course = courses.find((item) => item.slug === courseSlug)

  const relatedSpecializations = specializations.filter(
    (item) => item.courseSlugs.includes(courseSlug)
  )

  const learningDestination = getLearningDestination()

  if (!course) {
    return (
      <section className="course-detail section">
        <div className="container empty-results">
          <h1>We couldn’t find that course.</h1>
          <p>
            It may have moved. Browse the catalogue to discover another place
            to start.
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
        <img src={course.image} alt="" />
        <div className="course-detail__scrim" />

        <div className="container course-detail__content">
          <Link className="course-detail__back" to="/courses">
            <Icon name="arrow" size={16} /> Explore courses
          </Link>

          <span className="eyebrow">{course.category}</span>
          <h1>{course.title}</h1>
          <p>{course.description}</p>

          <div className="course-detail__meta">
            <span>{course.level} level</span>
            <span>Self-paced learning</span>
            <span>Practical projects</span>
          </div>

          <Link
            className="button course-detail__cta"
            to={learningDestination.path}
          >
            {learningDestination.label}
            <Icon name="arrow" size={18} />
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="container course-detail__overview">
          <div>
            <span className="eyebrow">What you’ll explore</span>
            <h2>
              A practical next step in {course.category.toLowerCase()}.
            </h2>
            <p>
              This course is designed to help you build useful knowledge at a
              comfortable pace. Learn the foundations, put ideas into practice,
              and connect your new skills to real-world work.
            </p>
          </div>

          {relatedSpecializations.length > 0 && (
            <aside className="course-detail__related">
              <span className="eyebrow">Keep exploring</span>
              <h3>Part of a guided specialization</h3>

              {relatedSpecializations.map((specialization) => (
                <Link
                  to={`/courses?type=specialization&category=${encodeURIComponent(
                    specialization.category
                  )}`}
                  key={specialization.slug}
                >
                  {specialization.title}
                  <Icon name="arrow" size={16} />
                </Link>
              ))}
            </aside>
          )}
        </div>
      </section>
    </div>
  )
}

export default CourseDetailPage
