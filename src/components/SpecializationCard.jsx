import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import { getSpecializationCourses } from '../data/courses.js'

function SpecializationCard({ specialization }) {
  const sequence = getSpecializationCourses(specialization)

  return (
    <article className="specialization-card">
      <div className="specialization-card__header">
        <span className="specialization-card__icon"><Icon name="graduation" size={23} /></span>
        <span className="specialization-card__category">{specialization.category}</span>
      </div>
      <h3>{specialization.title}</h3>
      <p>{specialization.description}</p>
      <div className="specialization-card__sequence">
        <h4>Recommended sequence <span>{sequence.length} courses</span></h4>
        <ol>
          {sequence.map((course) => (
            <li key={course.slug}>
              <span>{course.title}</span>
              <span className="specialization-card__level">{course.level}</span>
            </li>
          ))}
        </ol>
      </div>
      <Link className="text-link" to={`/courses/${sequence[0]?.slug ?? ''}`}>
        Start this specialization <Icon name="arrow" size={17} />
      </Link>
    </article>
  )
}

export default SpecializationCard
