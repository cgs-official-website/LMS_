import { useCallback, useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api.js'

const PERIOD_LABELS = { MONTH: 'month', QUARTER: 'quarter', YEAR: 'year' }
const PANEL_LABELS = {
  student: 'Students',
  learner: 'Learners',
  teacher: 'Teachers',
  instructor: 'Instructors',
  organisation_admin: 'Organisation admin',
}

function formatPrice(plan) {
  if (plan.customQuote || plan.price === null || plan.price === undefined) return 'Custom quote'
  const amount = Number(plan.price).toLocaleString('en-IN')
  const period = PERIOD_LABELS[plan.billingPeriod] || plan.billingPeriod?.toLowerCase()
  return `₹${amount}${period ? ` / ${period}` : ''}`
}

function PlanCard({ plan, featured }) {
  const panels = (plan.includedPanels || []).map((key) => PANEL_LABELS[key] || key)
  const features = [...(plan.features || []), ...(plan.aiFeatures || []).map((item) => `AI: ${item}`)]
  const limits = [
    plan.maxSeats ? { icon: 'users', label: `${plan.maxSeats} seats` } : null,
    plan.storageLimitGb ? { icon: 'book', label: `${plan.storageLimitGb} GB storage` } : null,
  ].filter(Boolean)

  return (
    <article className={`pricing-card${featured ? ' pricing-card--featured' : ''}`}>
      {featured && <span className="pricing-card__badge">Most comprehensive</span>}
      <span className="pricing-card__icon"><Icon name="spark" size={21} /></span>
      <div className="pricing-card__body">
        <span className="eyebrow">{formatPrice(plan)}</span>
        <h3>{plan.name}</h3>
        {plan.description && <p>{plan.description}</p>}
        {limits.length > 0 && (
          <ul className="pricing-card__limits">
            {limits.map((limit) => <li key={limit.label}><Icon name={limit.icon} size={14} /> {limit.label}</li>)}
          </ul>
        )}
        {panels.length > 0 && <p className="pricing-card__meta">Includes {panels.join(' · ')}</p>}
        {plan.courses?.length > 0 && (
          <p className="pricing-card__meta">{plan.courses.length} course{plan.courses.length === 1 ? '' : 's'} included</p>
        )}
        {features.length > 0 && (
          <ul className="pricing-card__features">
            {features.map((feature) => <li key={feature}><Icon name="check" size={14} /> {feature}</li>)}
          </ul>
        )}
        <Link className={`pricing-card__cta${featured ? ' pricing-card__cta--featured' : ''}`} to="/contact">
          Choose {plan.name} <Icon name="arrow" size={16} />
        </Link>
      </div>
    </article>
  )
}

function Pricing() {
  const [plans, setPlans] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [errorMessage, setErrorMessage] = useState('')

  const loadPlans = useCallback(async () => {
    setStatus('loading')
    setErrorMessage('')
    try {
      const data = await apiRequest('/plans')
      setPlans(Array.isArray(data.plans) ? data.plans : [])
      setStatus('ready')
    } catch (error) {
      setErrorMessage(error.message || 'Unable to load plans right now.')
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    loadPlans()
  }, [loadPlans])

  return (
    <section className="section section--pricing" id="pricing">
      <div className="container pricing-panel">
        <div className="pricing-panel__copy">
          <SectionHeading eyebrow="A plan for your next chapter" title={<>Learning that fits<br /><em>your kind of growth.</em></>} description="Whether you’re investing in yourself or bringing learning to a whole team, we’ll help you find the right fit." />
          <Link className="button" to="/contact">Talk to our team <Icon name="arrow" size={18} /></Link>
          <span className="pricing-panel__note"><Icon name="check" size={16} /> No pricing surprises. Just a good conversation.</span>
        </div>
        <div className="pricing-options">
          {status === 'loading' && (
            <p className="pricing-options__disclaimer" role="status">Loading plans…</p>
          )}
          {status === 'error' && (
            <div className="pricing-options__empty" role="alert">
              <p className="pricing-options__disclaimer">{errorMessage}</p>
              <button className="text-link" type="button" onClick={loadPlans}>Try again <Icon name="arrow" size={16} /></button>
            </div>
          )}
          {status === 'ready' && plans.length === 0 && (
            <div className="pricing-options__empty">
              <p className="pricing-options__disclaimer">Plans are being finalised. Talk to our team and we’ll help you find the right fit.</p>
              <Link className="pricing-card__cta" to="/contact">Talk to our team <Icon name="arrow" size={16} /></Link>
            </div>
          )}
          {status === 'ready' && plans.length > 0 && (() => {
            const scores = plans.map((plan) => (plan.includedPanels?.length || 0) + (plan.courses?.length || 0))
            const topScore = Math.max(...scores)
            const topCount = scores.filter((score) => score === topScore).length
            const featuredId = topCount === 1 && topScore > 0 ? plans[scores.indexOf(topScore)].id : null
            return (
              <div className="pricing-cards">
                {plans.map((plan) => (
                  <PlanCard key={plan.id} plan={plan} featured={plan.id === featuredId} />
                ))}
              </div>
            )
          })()}
          <p className="pricing-options__disclaimer">Plans and features are tailored to each learner and organisation. Get in touch for details.</p>
          <div className="pricing-org-cta">
            <div className="pricing-org-cta__copy">
              <span className="eyebrow">For institutions</span>
              <h3>Are you representing a school, college or institution?</h3>
              <p>Bring your institution to NEXORA. Explore institutional learning solutions and get started with a plan designed for your organisation.</p>
            </div>
            <Link className="pricing-org-cta__button" to="/organisation-application">
              Approach NEXORA <Icon name="arrow" size={17} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Pricing
