import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import { apiRequest } from '../services/api.js'

const PERIOD_MONTHS = { MONTH: 1, QUARTER: 3, YEAR: 12 }

function annualPrice(plan) {
  if (plan.customQuote || plan.price === null || plan.price === undefined) return null
  const price = Number(plan.price)
  if (!Number.isFinite(price) || price < 0) return null
  const months = PERIOD_MONTHS[plan.billingPeriod] || 12
  return price * (12 / months)
}

function formatINR(amount) {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}

function capacityLabel(plan) {
  return plan.maxSeats == null ? 'Unlimited students' : `Up to ${plan.maxSeats.toLocaleString('en-IN')} students`
}

// Lowest suitable plan = smallest student capacity that still fits, with
// unlimited-capacity plans considered last. Ties break on lower annual price.
function recommendPlan(plans, students) {
  const eligible = plans.filter((plan) => plan.maxSeats == null || plan.maxSeats >= students)
  if (!eligible.length) return null
  return [...eligible].sort((a, b) => {
    const capA = a.maxSeats ?? Number.POSITIVE_INFINITY
    const capB = b.maxSeats ?? Number.POSITIVE_INFINITY
    if (capA !== capB) return capA - capB
    return (annualPrice(a) ?? Number.POSITIVE_INFINITY) - (annualPrice(b) ?? Number.POSITIVE_INFINITY)
  })[0]
}

function parsePositiveInt(value) {
  const trimmed = String(value ?? '').trim()
  if (!/^\d+$/.test(trimmed)) return null
  const parsed = Number(trimmed)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

function PlanCalculator() {
  const [plans, setPlans] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [studentsInput, setStudentsInput] = useState('')
  const [storageInput, setStorageInput] = useState('')
  const [touched, setTouched] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    apiRequest('/plans')
      .then((data) => {
        if (cancelled) return
        setPlans(Array.isArray(data.plans) ? data.plans : [])
      })
      .catch((error) => {
        if (cancelled) return
        setLoadError(error.message || 'Unable to load subscription plans right now.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const students = parsePositiveInt(studentsInput)
  const studentsInvalid = touched && studentsInput.trim() !== '' && students === null
  const studentsMissing = touched && studentsInput.trim() === ''
  const storageGb = storageInput.trim() === '' ? null : Number(storageInput)
  const storageValid = storageGb === null || (Number.isFinite(storageGb) && storageGb > 0)

  const result = useMemo(() => {
    if (!plans || students === null) return null
    const plan = recommendPlan(plans, students)
    if (!plan) return { plan: null }
    const annual = annualPrice(plan)

    let storage = null
    if (storageValid && storageGb !== null) {
      if (plan.storageLimitGb == null) {
        storage = { type: 'unknown' }
      } else if (storageGb > plan.storageLimitGb) {
        // Suggest the lowest-capacity alternative that fits both students and storage.
        const alternative = plans
          .filter((candidate) =>
            candidate.id !== plan.id &&
            (candidate.maxSeats == null || candidate.maxSeats >= students) &&
            candidate.storageLimitGb != null && candidate.storageLimitGb >= storageGb
          )
          .sort((a, b) => (a.maxSeats ?? Number.POSITIVE_INFINITY) - (b.maxSeats ?? Number.POSITIVE_INFINITY))[0] || null
        storage = { type: 'exceeds', required: storageGb, available: plan.storageLimitGb, alternative }
      } else {
        storage = { type: 'fits' }
      }
    }

    return {
      plan,
      annual,
      monthlyEquivalent: annual === null ? null : annual / 12,
      storage,
      headroom: plan.maxSeats == null ? null : plan.maxSeats - students,
    }
  }, [plans, students, storageGb, storageValid])

  const showResult = students !== null && result !== null

  // Comparison view: all ACTIVE plans sorted by student capacity, with the
  // minimum derived from the previous tier's ceiling (first tier starts at 1).
  const comparisonPlans = useMemo(() => {
    if (!plans || !plans.length) return []
    const sorted = [...plans].sort(
      (a, b) => (a.maxSeats ?? Number.POSITIVE_INFINITY) - (b.maxSeats ?? Number.POSITIVE_INFINITY)
    )
    let previousMax = 0
    return sorted.map((plan) => {
      const minStudents = previousMax + 1
      previousMax = plan.maxSeats ?? previousMax
      return { plan, minStudents }
    })
  }, [plans])

  // Personalised "why this plan" notes built only from real plan limits and
  // the user's actual inputs — no invented benefits.
  const whyNotes = useMemo(() => {
    if (!result?.plan || students === null) return null
    const notes = []
    const recommended = result.plan
    const smaller = comparisonPlans.filter(
      ({ plan }) => plan.id !== recommended.id && plan.maxSeats != null && plan.maxSeats < students
    )
    smaller.forEach(({ plan }) => {
      notes.push(
        `${plan.name} supports up to ${plan.maxSeats.toLocaleString('en-IN')} students — below your expected ${students.toLocaleString('en-IN')}.`
      )
    })
    const larger = comparisonPlans.filter(
      ({ plan }) =>
        plan.id !== recommended.id &&
        (plan.maxSeats == null || plan.maxSeats > (recommended.maxSeats ?? Number.POSITIVE_INFINITY))
    )
    larger.forEach(({ plan }) => {
      const capacityText = plan.maxSeats == null ? 'unlimited' : `up to ${plan.maxSeats.toLocaleString('en-IN')}`
      notes.push(
        `${plan.name} offers ${capacityText} students${annualPrice(plan) !== null ? ` at ${formatINR(annualPrice(plan))}/year` : ' with custom pricing'} — more capacity than your ${students.toLocaleString('en-IN')} students require.`
      )
    })
    if (result.storage?.type === 'exceeds') {
      const alt = result.storage.alternative
      notes.push(
        alt
          ? `Note: your ${result.storage.required.toLocaleString('en-IN')} GB storage requirement exceeds ${recommended.name}'s ${result.storage.available} GB — ${alt.name} is a suitable alternative.`
          : `Note: your ${result.storage.required.toLocaleString('en-IN')} GB storage requirement exceeds ${recommended.name}'s ${result.storage.available} GB allowance — please contact our team for a suitable arrangement.`
      )
    } else if (result.storage?.type === 'fits' && storageGb !== null && recommended.storageLimitGb != null) {
      notes.push(
        `Your ${storageGb.toLocaleString('en-IN')} GB storage requirement fits within ${recommended.name}'s ${recommended.storageLimitGb} GB allowance.`
      )
    }
    notes.unshift(
      `With ${students.toLocaleString('en-IN')} expected students, ${recommended.name} is the lowest-capacity plan that accommodates your institution.`
    )
    return notes
  }, [result, students, storageGb, comparisonPlans])

  return (
    <section className="section plan-calculator" id="plan-calculator">
      <div className="container">
        <div className="section-heading">
          <span className="eyebrow">Plan calculator</span>
          <h2>Estimate your institution's plan</h2>
          <p>
            Enter your expected student count and we'll recommend the most
            suitable NEXORA subscription plan with a clear cost estimate.
          </p>
        </div>

        <div className="pc-panel">
          <div className="pc-inputs">
            <label className="pc-field">
              <span className="pc-field__label">Expected number of students</span>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                placeholder="e.g. 350"
                value={studentsInput}
                onChange={(event) => {
                  setStudentsInput(event.target.value)
                  setTouched(true)
                }}
                aria-invalid={studentsInvalid || studentsMissing}
              />
              {studentsInvalid && (
                <small className="pc-field__error">Please enter a positive whole number.</small>
              )}
              {studentsMissing && touched && (
                <small className="pc-field__error">Student count is required.</small>
              )}
            </label>

            <label className="pc-field">
              <span className="pc-field__label">Expected storage need (GB) <em>optional</em></span>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                placeholder="e.g. 40"
                value={storageInput}
                onChange={(event) => setStorageInput(event.target.value)}
              />
              {!storageValid && (
                <small className="pc-field__error">Enter a positive number or leave blank.</small>
              )}
            </label>

            <p className="pc-note">
              Pricing reflects each plan's configured billing period. The monthly
              figure is an estimate only — billing follows the plan's period.
              Final terms are confirmed during onboarding.
            </p>
          </div>

          <div className="pc-result" aria-live="polite">
            {plans === null && !loadError && (
              <div className="pc-state">Loading plans…</div>
            )}

            {loadError && (
              <div className="pc-state pc-state--error">
                <Icon name="close" size={20} />
                <p>{loadError}</p>
              </div>
            )}

            {plans !== null && !loadError && plans.length === 0 && (
              <div className="pc-state">
                <p>Plans are being finalised. Talk to our team and we'll help you find the right fit.</p>
                <Link className="button button--small" to="/contact">
                  Talk to our team <Icon name="arrow" size={16} />
                </Link>
              </div>
            )}

            {plans !== null && !loadError && plans.length > 0 && students === null && (
              <div className="pc-state">
                <Icon name="compass" size={26} />
                <p>Enter your expected student count to see the recommended plan and estimated cost.</p>
                <button
                  type="button"
                  className="button button--ghost button--small"
                  onClick={() => setCompareOpen((value) => !value)}
                >
                  {compareOpen ? 'Show less' : 'Compare all plans'} <Icon name={compareOpen ? 'close' : 'arrow'} size={16} />
                </button>
              </div>
            )}

            {showResult && result.plan === null && (
              <div className="pc-state pc-state--error">
                <Icon name="close" size={20} />
                <p>
                  We couldn't match {students.toLocaleString('en-IN')} students to a published
                  plan capacity. Please contact our team for a custom arrangement.
                </p>
                <Link className="button button--small" to="/contact">
                  Contact NEXORA <Icon name="arrow" size={16} />
                </Link>
                <button
                  type="button"
                  className="button button--ghost button--small"
                  onClick={() => setCompareOpen((value) => !value)}
                >
                  {compareOpen ? 'Show less' : 'Compare all plans'} <Icon name={compareOpen ? 'close' : 'arrow'} size={16} />
                </button>
              </div>
            )}

            {showResult && result.plan && (
              <div className="pc-card">
                <span className="pc-card__badge">Recommended for you</span>
                <h3 className="pc-card__name">{result.plan.name}</h3>
                {result.plan.description && <p className="pc-card__desc">{result.plan.description}</p>}

                <dl className="pc-card__facts">
                  <div><dt>Students</dt><dd>{students.toLocaleString('en-IN')}</dd></div>
                  <div><dt>Capacity</dt><dd>{capacityLabel(result.plan)}</dd></div>
                  <div><dt>Storage</dt><dd>{result.plan.storageLimitGb ? `${result.plan.storageLimitGb} GB` : 'Custom'}</dd></div>
                </dl>

                <div className="pc-card__price">
                  {result.annual === null ? (
                    <>
                      <span className="pc-card__amount">Custom quote</span>
                      <span className="pc-card__period">talk to our team</span>
                    </>
                  ) : (
                    <>
                      <span className="pc-card__amount">{formatINR(result.annual)}</span>
                      <span className="pc-card__period">estimated per year</span>
                      <span className="pc-card__monthly">
                        ≈ {formatINR(result.monthlyEquivalent)} estimated monthly equivalent
                      </span>
                    </>
                  )}
                </div>

                {result.storage?.type === 'exceeds' && (
                  <div className="pc-card__warning" role="alert">
                    <Icon name="close" size={16} />
                    <div>
                      <strong>Storage may not be sufficient.</strong>
                      <p>
                        Your institution requires {result.storage.required.toLocaleString('en-IN')} GB,
                        but the recommended {result.plan.name} plan provides only{' '}
                        {result.storage.available.toLocaleString('en-IN')} GB. Consider a plan with
                        higher storage capacity or contact our team.
                      </p>
                      {result.storage.alternative && (
                        <p>
                          <strong>{result.storage.alternative.name}</strong> supports{' '}
                          {result.storage.alternative.maxSeats == null
                            ? 'your student count'
                            : `up to ${result.storage.alternative.maxSeats.toLocaleString('en-IN')} students`}{' '}
                          and includes {result.storage.alternative.storageLimitGb.toLocaleString('en-IN')} GB storage.
                        </p>
                      )}
                    </div>
                  </div>
                )}
                {result.storage?.type === 'unknown' && (
                  <p className="pc-card__warning pc-card__warning--info">
                    This plan's storage allowance isn't specified. Please contact our team to
                    confirm it fits your {storageGb.toLocaleString('en-IN')} GB requirement.
                  </p>
                )}

                {result.headroom !== null && result.headroom > 0 && (
                  <p className="pc-card__headroom">
                    Leaves room for {result.headroom.toLocaleString('en-IN')} more students before an upgrade.
                  </p>
                )}

                {(result.plan.features?.length > 0 || result.plan.aiFeatures?.length > 0) && (
                  <ul className="pc-card__features">
                    {(result.plan.features || []).map((feature) => (
                      <li key={feature}><Icon name="check" size={13} /><span>{feature}</span></li>
                    ))}
                    {(result.plan.aiFeatures || []).map((feature) => (
                      <li key={`ai-${feature}`} className="pc-card__feature--ai"><Icon name="spark" size={13} /><span>AI: {feature}</span></li>
                    ))}
                  </ul>
                )}

                <div className="pc-card__actions">
                  <Link className="button button--small" to={`/organisation-application?plan=${encodeURIComponent(result.plan.id)}`}>
                    Apply with this plan <Icon name="arrow" size={16} />
                  </Link>
                  <button
                    type="button"
                    className="button button--ghost button--small"
                    onClick={() => setCompareOpen((value) => !value)}
                    aria-expanded={compareOpen}
                  >
                    {compareOpen ? 'Show less' : 'Compare all plans'} <Icon name={compareOpen ? 'close' : 'arrow'} size={16} />
                  </button>
                </div>
                {result.annual === null && (
                  <div className="pc-card__actions">
                    <Link className="button button--ghost button--small" to="/contact">
                      Talk to our team <Icon name="arrow" size={16} />
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {compareOpen && plans !== null && !loadError && plans.length > 0 && (
          <div className="pc-compare">
            <div className="pc-compare__head">
              <div>
                <h3>Compare all plans</h3>
                <p>Every active NEXORA subscription plan at a glance — live from our plan catalogue.</p>
              </div>
              <button
                type="button"
                className="pc-compare__close"
                onClick={() => setCompareOpen(false)}
              >
                Show less <Icon name="close" size={15} />
              </button>
            </div>

            {whyNotes && result?.plan && (
              <div className="pc-why">
                <h4>Why {result.plan.name} suits your institution</h4>
                <ul>
                  {whyNotes.map((note, index) => (
                    <li key={index}><Icon name="check" size={14} /><span>{note}</span></li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pc-compare__grid">
              {comparisonPlans.map(({ plan, minStudents }) => {
                const annual = annualPrice(plan)
                const isRecommended = result?.plan?.id === plan.id
                const period = { MONTH: 'month', QUARTER: 'quarter', YEAR: 'year' }[plan.billingPeriod] || 'period'
                return (
                  <article
                    key={plan.id}
                    className={`pc-compare__card${isRecommended ? ' pc-compare__card--recommended' : ''}`}
                  >
                    {isRecommended && <span className="pc-compare__badge"><Icon name="spark" size={12} /> Recommended for you</span>}
                    <h4>{plan.name}</h4>
                    {plan.description && <p className="pc-compare__desc">{plan.description}</p>}

                    <div className="pc-compare__price">
                      {annual === null ? (
                        <>
                          <strong>Custom quote</strong>
                          <span>talk to our team</span>
                        </>
                      ) : (
                        <>
                          <strong>{formatINR(Number(plan.price))}</strong>
                          <span>per {period} · ≈ {formatINR(annual)}/year</span>
                        </>
                      )}
                    </div>

                    <dl className="pc-compare__facts">
                      <div>
                        <dt>Students</dt>
                        <dd>
                          {plan.maxSeats == null
                            ? `${minStudents.toLocaleString('en-IN')}+ students`
                            : `${minStudents.toLocaleString('en-IN')}–${plan.maxSeats.toLocaleString('en-IN')} students`}
                        </dd>
                      </div>
                      <div>
                        <dt>Storage</dt>
                        <dd>{plan.storageLimitGb != null ? `${plan.storageLimitGb} GB` : 'Custom'}</dd>
                      </div>
                    </dl>

                    {(plan.features?.length > 0 || plan.aiFeatures?.length > 0) && (
                      <ul className="pc-compare__features">
                        {(plan.features || []).map((feature) => (
                          <li key={feature}><Icon name="check" size={13} /><span>{feature}</span></li>
                        ))}
                        {(plan.aiFeatures || []).map((feature) => (
                          <li key={`ai-${feature}`} className="pc-compare__feature--ai"><Icon name="spark" size={13} /><span>AI: {feature}</span></li>
                        ))}
                      </ul>
                    )}

                    <Link
                      className={`pc-compare__cta${isRecommended ? ' pc-compare__cta--recommended' : ''}`}
                      to={`/organisation-application?plan=${encodeURIComponent(plan.id)}`}
                    >
                      {isRecommended ? 'Apply with this plan' : `Choose ${plan.name}`} <Icon name="arrow" size={15} />
                    </Link>
                  </article>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default PlanCalculator
