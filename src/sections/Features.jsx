import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'

const features = [
  { icon: 'compass', number: '01', title: 'A path that fits you', description: 'Personalised learning plans shaped around your goals, interests, and the time you have.' },
  { icon: 'brain', number: '02', title: 'Your AI learning companion', description: 'Get helpful explanations, fresh perspectives, and a nudge in the right direction when you need it.' },
  { icon: 'chart', number: '03', title: 'Know where you can grow', description: 'See your strengths and skill gaps clearly, then turn insights into a practical next step.' },
  { icon: 'check', number: '04', title: 'Progress you can feel', description: 'Build confidence with meaningful assessments that show how far you’ve come.' },
  { icon: 'flask', number: '05', title: 'Practice in the real world', description: 'Put new knowledge to work with hands-on exercises, projects, and useful challenges.' },
  { icon: 'users', number: '06', title: 'A human in your corner', description: 'Connect with mentors and a community that helps you stay curious and keep moving.' },
  { icon: 'clock', number: '07', title: 'Your progress, at a glance', description: 'A simple view of your milestones, momentum, and what to focus on next.' },
]

function Features() {
  return (
    <section className="section section--features" id="features">
      <div className="container">
        <SectionHeading
          eyebrow="Designed around your growth"
          title={<>A better way to<br /><em>move forward.</em></>}
          description="Everything you need to make learning stick, brought together in one considered experience."
          centered
        />
        <div className="feature-grid">
          {features.map((feature) => (
            <article className="feature-card" key={feature.number}>
              <div className="feature-card__top"><span className="feature-card__icon"><Icon name={feature.icon} size={23} /></span><span className="feature-card__number">{feature.number}</span></div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              <span className="feature-card__rule" />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Features
