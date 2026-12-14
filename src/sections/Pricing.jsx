import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { Link } from 'react-router-dom'

function Pricing() {
  return (
    <section className="section section--pricing" id="pricing">
      <div className="container pricing-panel">
        <div className="pricing-panel__copy">
          <SectionHeading eyebrow="A plan for your next chapter" title={<>Learning that fits<br /><em>your kind of growth.</em></>} description="Whether you’re investing in yourself or bringing learning to a whole team, we’ll help you find the right fit." />
          <Link className="button" to="/contact">Talk to our team <Icon name="arrow" size={18} /></Link>
          <span className="pricing-panel__note"><Icon name="check" size={16} /> No pricing surprises. Just a good conversation.</span>
        </div>
        <div className="pricing-options">
          <article className="pricing-option">
            <span className="pricing-option__icon"><Icon name="spark" size={21} /></span>
            <div><span className="eyebrow">For individuals</span><h3>Your learning, your way.</h3><p>Explore flexible access to learning paths, practical courses, and personal progress insights.</p><span className="pricing-option__cta">Plans designed around your goals <Icon name="arrow" size={16} /></span></div>
          </article>
          <article className="pricing-option">
            <span className="pricing-option__icon"><Icon name="users" size={21} /></span>
            <div><span className="eyebrow">For organisations</span><h3>Learning that brings teams along.</h3><p>Find a plan that supports your learners, trainers, and the way your organisation works.</p><span className="pricing-option__cta">Let’s find your team’s fit <Icon name="arrow" size={16} /></span></div>
          </article>
          <p className="pricing-options__disclaimer">Plans and features are tailored to each learner and organisation. Get in touch for details.</p>
        </div>
      </div>
    </section>
  )
}

export default Pricing
