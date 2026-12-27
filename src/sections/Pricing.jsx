import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'

function Pricing() {
  return (
    <section className="section section--pricing" id="pricing">
      <div className="container pricing-panel pricing-panel--intro">
        <div className="pricing-panel__copy">
          <SectionHeading
            eyebrow="Subscription plans"
            title={<>Learning that fits<br /><em>your kind of growth.</em></>}
            description="Whether you're investing in yourself or bringing learning to a whole team, there's a NEXORA plan shaped for it. Compare capacities, storage and features in detail."
          />
          <div className="pricing-panel__actions">
            <Link className="button" to="/pricing">Explore Plans <Icon name="arrow" size={18} /></Link>
            <Link className="button button--ghost-light" to="/organisation-application">Apply as an organisation <Icon name="arrow" size={17} /></Link>
          </div>
          <span className="pricing-panel__note"><Icon name="check" size={16} /> No pricing surprises. Just a good conversation.</span>
        </div>
      </div>
    </section>
  )
}

export default Pricing
