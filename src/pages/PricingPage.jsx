import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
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
  if (plan.customQuote || plan.price === null || plan.price === undefined) return null
  return `₹${Number(plan.price).toLocaleString('en-IN')}`
}

function billingLabel(plan) {
  const period = PERIOD_LABELS[plan.billingPeriod] || String(plan.billingPeriod || '').toLowerCase()
  return period ? `per ${period}` : 'billing'
}

function pickFeaturedPlan(plans) {
  const priced = plans.filter((plan) => !plan.customQuote && plan.price !== null && plan.price !== undefined)
  if (!priced.length) return null
  return priced.reduce((best, plan) => (Number(plan.price) > Number(best.price) ? plan : best))
}

function PlanCard({ plan, featured }) {
  const price = formatPrice(plan)
  const panels = (plan.includedPanels || []).map((key) => PANEL_LABELS[key] || key)
  const features = [
    ...(plan.features || []),
    ...(plan.aiFeatures || []).map((item) => `AI: ${item}`),
  ]

  return (
    <article className={`pp-card${featured ? ' pp-card--featured' : ''}`}>
      {featured && <span className="pp-card__badge"><Icon name="spark" size={12} /> Most popular</span>}

      <div className="pp-card__head">
        <h3>{plan.name}</h3>
        {plan.description && <p className="pp-card__desc">{plan.description}</p>}
      </div>

      <div className="pp-card__price">
        {price ? (
          <>
            <span className="pp-card__amount">{price}</span>
            <span className="pp-card__period">{billingLabel(plan)}</span>
          </>
        ) : (
          <span className="pp-card__amount pp-card__amount--quote">Custom quote</span>
        )}
      </div>

      <ul className="pp-card__meta">
        {plan.maxSeats ? <li><Icon name="users" size={15} /><span>Up to {plan.maxSeats.toLocaleString('en-IN')} students</span></li> : null}
        {plan.storageLimitGb ? <li><Icon name="book" size={15} /><span>{plan.storageLimitGb} GB storage</span></li> : null}
        {plan.aiEnabled ? <li className="pp-card__meta--ai"><Icon name="spark" size={15} /><span>AI features included</span></li> : null}
      </ul>

      {features.length > 0 && (
        <ul className="pp-card__features">
          {features.map((feature) => (
            <li key={feature}><Icon name="check" size={14} /><span>{feature}</span></li>
          ))}
        </ul>
      )}

      {(panels.length > 0 || plan.courses?.length > 0) && (
        <div className="pp-card__entitlements">
          {panels.length > 0 && <p>Includes {panels.join(' · ')}</p>}
          {plan.courses?.length > 0 && (
            <p>{plan.courses.length} course{plan.courses.length === 1 ? '' : 's'} included</p>
          )}
        </div>
      )}

      {plan.customQuote ? (
        <Link className="pp-card__cta pp-card__cta--ghost" to="/contact">
          Talk to our team <Icon name="arrow" size={16} />
        </Link>
      ) : (
        <Link className={`pp-card__cta${featured ? ' pp-card__cta--featured' : ''}`} to="/organisation-application">
          Choose {plan.name} <Icon name="arrow" size={16} />
        </Link>
      )}
    </article>
  )
}

function PricingPage() {
  const [plans, setPlans] = useState([])
  const [status, setStatus] = useState('loading')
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

  const featured = useMemo(() => pickFeaturedPlan(plans), [plans])

  return (
    <div className="page-shell pricing-page">
      <section className="pricing-page__hero">
        <div className="container">
          <span className="eyebrow">Subscription plans</span>
          <h1>Choose the Right Plan for Your Institution</h1>
          <p>
            Flexible plans for schools, colleges and training organisations.
            Compare capacities, storage and features, then apply online —
            our team will guide you through activation.
          </p>
        </div>
      </section>

      <section className="pricing-page__plans section">
        <div className="container">
          {status === 'loading' && (
            <div className="pp-state" role="status">
              <p>Loading plans…</p>
              <div className="pp-skeleton-grid" aria-hidden="true">
                {[0, 1, 2, 3].map((item) => <div className="pp-skeleton" key={item} />)}
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="pp-state pp-state--error" role="alert">
              <Icon name="close" size={22} />
              <p>{errorMessage}</p>
              <button className="button button--small" type="button" onClick={loadPlans}>
                Try again <Icon name="arrow" size={16} />
              </button>
            </div>
          )}

          {status === 'ready' && plans.length === 0 && (
            <div className="pp-state">
              <p>Plans are being finalised. Talk to our team and we’ll help you find the right fit.</p>
              <Link className="button button--small" to="/contact">
                Talk to our team <Icon name="arrow" size={16} />
              </Link>
            </div>
          )}

          {status === 'ready' && plans.length > 0 && (
            <div className="pp-grid">
              {plans.map((plan) => (
                <PlanCard key={plan.id} plan={plan} featured={featured?.id === plan.id} />
              ))}
            </div>
          )}

          <p className="pricing-page__footnote">
            Plans and entitlements are configured by NEXORA. Final pricing and
            onboarding details are confirmed during organisation onboarding.
          </p>
        </div>
      </section>
    </div>
  )
}

export default PricingPage
