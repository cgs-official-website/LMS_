import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { Link } from 'react-router-dom'

const solutions = [
  { id: 'institutions', number: '01', icon: 'building', label: 'For institutions', title: 'Bring learning to life on campus.', copy: 'Give schools, colleges, and universities a flexible home for course delivery, student development, and learning insights—alongside the teaching that makes a difference.', points: ['Support blended and online learning', 'Give learners clearer progress insights', 'Bring educators and students together'], link: 'Let’s talk education', tone: 'institution' },
  { id: 'business', number: '02', icon: 'briefcase', label: 'For business', title: 'Help your people grow with the work.', copy: 'Make employee development part of your everyday culture with relevant learning paths, practical skills, and a clearer view of your team’s growth.', points: ['Create role-relevant learning paths', 'Support onboarding and development', 'See skills grow across your team'], link: 'Explore team learning', tone: 'business' },
  { id: 'training', number: '03', icon: 'graduation', label: 'For training institutes', title: 'Make every cohort easier to manage.', copy: 'Bring batches, trainers, and courses into one organised place, so your team can spend less time coordinating and more time teaching.', points: ['Organise batches and course schedules', 'Keep trainers and learners in sync', 'Follow cohort progress in one place'], link: 'Plan a conversation', tone: 'training' },
]

function Solutions() {
  return (
    <section className="section section--solutions" id="solutions">
      <div className="container">
        <SectionHeading eyebrow="Learning works better together" title={<>Room for every kind<br />of <em>learning community.</em></>} description="Thoughtful tools for the people who make learning happen—wherever they are." />
        <div className="solutions-grid">
          {solutions.map((solution) => (
            <article className={`solution-card solution-card--${solution.tone}`} id={solution.id} key={solution.id}>
              <div className="solution-card__top"><span className="solution-card__icon"><Icon name={solution.icon} size={24} /></span><span className="solution-card__number">{solution.number}</span></div>
              <span className="eyebrow">{solution.label}</span>
              <h3>{solution.title}</h3>
              <p className="solution-card__copy">{solution.copy}</p>
              <ul>{solution.points.map((point) => <li key={point}><Icon name="check" size={16} />{point}</li>)}</ul>
              <Link className="text-link" to="/contact">{solution.link}<Icon name="arrow" size={17} /></Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Solutions
