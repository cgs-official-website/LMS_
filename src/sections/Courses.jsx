import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { Link } from 'react-router-dom'

const courses = [
  { category: 'Technology', title: 'The foundations of data storytelling', description: 'Turn raw numbers into clear, thoughtful narratives people can act on.', length: '6 lessons', tone: 'sage', mark: '01' },
  { category: 'Leadership', title: 'Lead with clarity and empathy', description: 'Build the everyday habits that help teams do their best work together.', length: '8 lessons', tone: 'rose', mark: '02' },
  { category: 'Creative practice', title: 'Design thinking, made practical', description: 'A human-centred approach to untangling problems and finding fresh ideas.', length: '5 lessons', tone: 'sand', mark: '03' },
]

function Courses() {
  return (
    <section className="section section--courses" id="courses">
      <div className="container">
        <div className="courses__heading">
          <SectionHeading eyebrow="Learn something that matters" title={<>Curiosity, meet<br /><em>your next course.</em></>} description="A few places to begin. Each course is built to take useful ideas beyond the screen." />
          <Link className="text-link" to="/courses">Explore all courses <Icon name="arrow" size={18} /></Link>
        </div>
        <div className="course-grid">
          {courses.map((course) => (
            <article className={`course-card course-card--${course.tone}`} key={course.mark}>
              <div className="course-card__visual">
                <span className="course-card__category">{course.category}</span>
                <div className={`course-art course-art--${course.mark}`}>
                  <span className="course-art__shape course-art__shape--one" />
                  <span className="course-art__shape course-art__shape--two" />
                  <span className="course-art__shape course-art__shape--three" />
                  <span className="course-art__number">{course.mark}</span>
                </div>
                <span className="course-card__bookmark" aria-hidden="true"><Icon name="book" size={18} /></span>
              </div>
              <div className="course-card__body">
                <span className="course-card__length">{course.length} <i /> Beginner friendly</span>
                <h3>{course.title}</h3>
                <p>{course.description}</p>
                <Link className="course-card__link" to="/courses" aria-label={`Learn more about ${course.title}`}><span>Discover course</span><Icon name="arrow" size={17} /></Link>
              </div>
            </article>
          ))}
        </div>
        <div className="courses__footnote"><span className="footnote__line" /> Thoughtfully made for the work, and life, ahead.</div>
      </div>
    </section>
  )
}

export default Courses
