import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'

function formatPrice(course) {
  if (!course.individualPurchaseEnabled || course.price == null) return null
  const amount = Number(course.price).toLocaleString('en-IN')
  return `₹${amount}`
}

function CourseCard({ course }) {
  const price = formatPrice(course)
  const level = course.level || 'Open to all'
  return (
    <article className="discovery-card">
      <Link className="discovery-card__image-link" to={`/courses/${course.id}`} aria-label={`View ${course.title}`}>
        {course.image
          ? <img className="discovery-card__image" src={course.image} alt="" loading="lazy" />
          : <span className="discovery-card__image discovery-card__image--placeholder" aria-hidden="true">{course.category || 'NEXORA'}</span>}
        {course.category && <span className="discovery-card__category">{course.category}</span>}
      </Link>
      <div className="discovery-card__body">
        <div className="discovery-card__meta">
          <span><Icon name="book" size={15} /> Course</span>
          <span className={`level-badge level-badge--${String(level).toLowerCase().replace(/\s+/g, '-')}`}>{level}</span>
        </div>
        <h3><Link to={`/courses/${course.id}`}>{course.title}</Link></h3>
        {course.description && <p>{course.description}</p>}
        <div className="discovery-card__facts">
          {course.instructor?.name && <span><Icon name="users" size={14} /> {course.instructor.name}</span>}
          {course.durationWeeks && <span>{course.durationWeeks} week{course.durationWeeks === 1 ? '' : 's'}</span>}
          {price && <span className="discovery-card__price">{price}</span>}
        </div>
        <Link className="button button--small discovery-card__button" to={`/courses/${course.id}`}>
          View Course <Icon name="arrow" size={16} />
        </Link>
      </div>
    </article>
  )
}

export default CourseCard
