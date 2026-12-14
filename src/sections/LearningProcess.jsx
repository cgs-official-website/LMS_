import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'

const steps = [
  { number: '01', title: 'Understand your starting point', copy: 'A gentle skills check helps you recognise what you already know and where you’d like to go.', icon: 'compass' },
  { number: '02', title: 'Follow a path that makes sense', copy: 'Get a focused learning path with useful milestones, not an endless list of things to complete.', icon: 'book' },
  { number: '03', title: 'Learn by doing', copy: 'Turn ideas into ability through practical exercises, reflection, and real-world projects.', icon: 'flask' },
  { number: '04', title: 'See your progress take shape', copy: 'Track your growth, celebrate small wins, and decide what your next step should be.', icon: 'chart' },
]

function LearningProcess() {
  return (
    <section className="section section--process" id="process">
      <div className="container process-layout">
        <div className="process__intro">
          <SectionHeading eyebrow="Small steps. Real momentum." title={<>A learning journey<br />with <em>a little more you.</em></>} description="A clear, supportive rhythm helps turn good intentions into progress you can actually see." />
          <div className="process-quote">
            <span className="process-quote__mark">“</span>
            <p>You don’t need to have it all figured out. You just need a place to begin.</p>
            <span className="process-quote__byline">The Learnova approach</span>
          </div>
        </div>
        <ol className="process-list">
          {steps.map((step) => (
            <li className="process-step" key={step.number}>
              <div className="process-step__marker"><span>{step.number}</span><Icon name={step.icon} size={22} /></div>
              <div className="process-step__content"><h3>{step.title}</h3><p>{step.copy}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default LearningProcess
