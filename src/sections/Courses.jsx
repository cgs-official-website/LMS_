import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api.js'

const TONES = ['sage', 'rose', 'sand']

function courseMeta(course, index) {
  if (course.durationWeeks) return `${course.durationWeeks} week${course.durationWeeks === 1 ? '' : 's'}`
  return course.level || 'Self-paced'
}

function Courses() {
  const [courses, setCourses] = useState([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    apiRequest('/courses')
      .then((data) => {
        if (cancelled) return
        setCourses((Array.isArray(data.courses) ? data.courses : []).slice(0, 3))
      })
      .catch(() => { if (!cancelled) setCourses([]) })
      .finally(() => { if (!cancelled) setLoaded(true) })
    return () => { cancelled = true }
  }, [])

  return (
    <section className="section section--courses" id="courses">
      <div className="container">
        <div className="courses__heading">
          <SectionHeading eyebrow="Learn something that matters" title={<>Curiosity, meet<br /><em>your next course.</em></>} description="A few places to begin. Each course is built to take useful ideas beyond the screen." />
          <Link className="text-link" to="/courses">Explore all courses <Icon name="arrow" size={18} /></Link>
        </div>
        {loaded && courses.length === 0 ? (
          <div className="courses__empty">
            <p>New courses are on the way — check back soon.</p>
          </div>
        ) : (
          <div className="course-grid">
            {courses.map((course, index) => (
              <article className={`course-card course-card--${TONES[index % TONES.length]}`} key={course.id}>
                <div className="course-card__visual">
                  <span className="course-card__category">{course.category || 'Course'}</span>
                  <div className={`course-art course-art--0${index + 1}`}>
                    <span className="course-art__shape course-art__shape--one" />
                    <span className="course-art__shape course-art__shape--two" />
                    <span className="course-art__shape course-art__shape--three" />
                    <span className="course-art__number">{String(index + 1).padStart(2, '0')}</span>
                  </div>
                  <span className="course-card__bookmark" aria-hidden="true"><Icon name="book" size={18} /></span>
                </div>
                <div className="course-card__body">
                  <span className="course-card__length">{courseMeta(course, index)}{course.instructor?.name ? ` · ${course.instructor.name}` : ''}</span>
                  <h3>{course.title}</h3>
                  <p>{course.description || 'Practical learning designed to build useful, real-world skills.'}</p>
                  <Link className="course-card__link" to={`/courses/${course.id}`} aria-label={`Learn more about ${course.title}`}><span>Discover course</span><Icon name="arrow" size={17} /></Link>
                </div>
              </article>
            ))}
          </div>
        )}
        <div className="courses__footnote"><span className="footnote__line" /> Thoughtfully made for the work, and life, ahead.</div>
      </div>
    </section>
  )
}

export default Courses
