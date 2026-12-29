import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'

const OPTIONS = [
  {
    icon: 'book',
    title: 'I Want to Learn',
    description: 'Explore professional courses, develop your skills and follow your own learning journey.',
    cta: 'Explore Courses',
    to: '/courses',
    tone: 'learner',
  },
  {
    icon: 'users',
    title: 'I Want to Teach',
    description: 'Share your knowledge, publish courses and earn through your expertise.',
    cta: 'Become an Instructor',
    to: '/become-an-instructor',
    tone: 'instructor',
  },
  {
    icon: 'building',
    title: 'I Represent an Organisation',
    description: 'Bring your institution into NEXORA and provide structured digital learning to your students.',
    cta: 'Register Your Organisation',
    to: '/organisation-application',
    tone: 'organisation',
  },
]

function JoinOptions() {
  return (
    <section className="section section--join" id="join">
      <div className="container">
        <SectionHeading
          eyebrow="Choose your path"
          title={<>How would you like to<br /><em>join NEXORA?</em></>}
          description="Three ways in — pick the journey that fits you."
          centered
        />
        <div className="join-options">
          {OPTIONS.map((option) => (
            <article className={`join-card join-card--${option.tone}`} key={option.title}>
              <span className="join-card__icon"><Icon name={option.icon} size={24} /></span>
              <h3>{option.title}</h3>
              <p>{option.description}</p>
              <Link className="join-card__cta" to={option.to}>
                {option.cta} <Icon name="arrow" size={16} />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default JoinOptions
