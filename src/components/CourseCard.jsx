import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'

function CourseCard({ course }) {
  return (
    <article className="discovery-card">
      <Link className="discovery-card__image-link" to={`/courses/${course.slug}`} aria-label={`View ${course.title}`}>
        <img className="discovery-card__image" src={course.image} alt="" loading="lazy" />
        <span className="discovery-card__category">{course.category}</span>
      </Link>
      <div className="discovery-card__body">
        <div className="discovery-card__meta">
          <span><Icon name="book" size={15} /> Course</span>
          <span className={`level-badge level-badge--${course.level.toLowerCase()}`}>{course.level}</span>
        </div>
        <h3><Link to={`/courses/${course.slug}`}>{course.title}</Link></h3>
        <p>{course.description}</p>
        <Link className="button button--small discovery-card__button" to={`/courses/${course.slug}`}>
          View Course <Icon name="arrow" size={16} />
        </Link>
      </div>
    </article>
  )
}

export default CourseCard
