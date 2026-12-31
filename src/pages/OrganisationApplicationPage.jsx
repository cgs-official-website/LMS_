import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { apiRequest } from '../services/api.js'

const ORG_TYPES = [
  ['SCHOOL', 'School'],
  ['COLLEGE', 'College'],
  ['UNIVERSITY', 'University'],
  ['TRAINING_INSTITUTE', 'Training Institute'],
  ['CORPORATE', 'Corporate / Business'],
  ['OTHER', 'Other'],
]

const EMPTY_FORM = {
  organisationName: '',
  organisationType: '',
  registrationNumber: '',
  website: '',
  country: '',
  address: '',
  contactName: '',
  designation: '',
  email: '',
  phone: '',
  expectedStudents: '',
  expectedTeachers: '',
  interestedPlanId: '',
  message: '',
}

function formatPlanPrice(plan) {
  if (plan.customQuote || plan.price === null || plan.price === undefined) return 'Custom quote'
  const period = { MONTH: 'month', QUARTER: 'quarter', YEAR: 'year' }[plan.billingPeriod] || 'period'
  return `₹${Number(plan.price).toLocaleString('en-IN')} per ${period}`
}

export default function OrganisationApplicationPage() {
  const [searchParams] = useSearchParams()
  const [form, setForm] = useState(EMPTY_FORM)
  const [plans, setPlans] = useState([])
  const [preselectedPlan, setPreselectedPlan] = useState(null)
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [applicationNumber, setApplicationNumber] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    apiRequest('/plans')
      .then((data) => {
        const list = Array.isArray(data.plans) ? data.plans : []
        setPlans(list)
        // Preselect a plan when arriving from the plan calculator. The id is
        // validated against the currently active plans before applying.
        const wanted = searchParams.get('plan')
        if (wanted) {
          const match = list.find((plan) => plan.id === wanted)
          if (match) {
            setForm((current) => ({ ...current, interestedPlanId: match.id }))
            setPreselectedPlan(match)
          }
        }
      })
      .catch(() => setPlans([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setStatus('sending')
    setErrorMessage('')

    try {
      const result = await apiRequest('/organisation-applications', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          expectedStudents: form.expectedStudents === '' ? null : Number(form.expectedStudents),
          expectedTeachers: form.expectedTeachers === '' ? null : Number(form.expectedTeachers),
          interestedPlanId: form.interestedPlanId || null,
        }),
      })
      setApplicationNumber(result.application?.applicationNumber || '')
      setStatus('sent')
      setForm(EMPTY_FORM)
    } catch (error) {
      setErrorMessage(error.message || 'Unable to submit your application right now.')
      setStatus('error')
    }
  }

  return (
    <main className="section section--contact org-application-page">
      <div className="container contact-layout">
        <div className="contact__copy">
          <SectionHeading
            eyebrow="For institutions"
            title={<>Bring your institution<br />to <em>NEXORA.</em></>}
            description="Tell us about your school, college or organisation. Our team will review your application and guide you through plan selection, subscription and activation."
          />
          <div className="contact__details">
            <div><span><Icon name="check" size={19} /></span><div><small>What happens next</small><strong>Review, plan selection, verified payment, then activation</strong></div></div>
            <div><span><Icon name="clock" size={19} /></span><div><small>Timeline</small><strong>Our team responds after reviewing your application</strong></div></div>
          </div>
          <span className="contact__note">No account is created by this form — activation happens after approval and payment verification.</span>
        </div>

        <form className="contact-form org-application-form" onSubmit={handleSubmit}>
          <div className="contact-form__heading"><span>ORGANISATION APPLICATION</span><span>Usually takes 5 minutes</span></div>
          {status === 'sent' ? (
            <div className="form-success" role="status">
              <span><Icon name="check" size={25} /></span>
              <h3>Application received.</h3>
              <p>
                Thank you — your organisation application has been submitted
                {applicationNumber ? <> — reference <strong>{applicationNumber}</strong></> : null}.
                Our team will review it and contact you at the email address you provided.
              </p>
              <a className="text-link" href="/#pricing">Back to plans <Icon name="arrow" size={17} /></a>
            </div>
          ) : (
            <>
              <label htmlFor="org-name">Organisation name *</label>
              <input id="org-name" name="organisationName" type="text" placeholder="Official organisation name" autoComplete="organization" required value={form.organisationName} onChange={handleChange} />

              <label htmlFor="org-type">Organisation type *</label>
              <select id="org-type" name="organisationType" required value={form.organisationType} onChange={handleChange}>
                <option value="" disabled>Choose organisation type</option>
                {ORG_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>

              <label htmlFor="org-reg">Registration number <span>(if applicable)</span></label>
              <input id="org-reg" name="registrationNumber" type="text" placeholder="e.g. UGC/AICTE registration number" value={form.registrationNumber} onChange={handleChange} />

              <label htmlFor="org-website">Website <span>(if available)</span></label>
              <input id="org-website" name="website" type="url" placeholder="https://" value={form.website} onChange={handleChange} />

              <label htmlFor="org-country">Country</label>
              <input id="org-country" name="country" type="text" placeholder="Country" autoComplete="country-name" value={form.country} onChange={handleChange} />

              <label htmlFor="org-address">Address</label>
              <input id="org-address" name="address" type="text" placeholder="Street, city, state" autoComplete="street-address" value={form.address} onChange={handleChange} />

              <label htmlFor="org-contact">Contact person full name *</label>
              <input id="org-contact" name="contactName" type="text" placeholder="Person who will manage the account" autoComplete="name" required value={form.contactName} onChange={handleChange} />

              <label htmlFor="org-designation">Designation</label>
              <input id="org-designation" name="designation" type="text" placeholder="e.g. Principal, HR Head, Training Manager" value={form.designation} onChange={handleChange} />

              <label htmlFor="org-email">Official email *</label>
              <input id="org-email" name="email" type="email" placeholder="official@organisation.edu" autoComplete="email" required value={form.email} onChange={handleChange} />

              <label htmlFor="org-phone">Phone number</label>
              <input id="org-phone" name="phone" type="tel" placeholder="+91 ..." autoComplete="tel" value={form.phone} onChange={handleChange} />

              <label htmlFor="org-students">Expected student count</label>
              <input id="org-students" name="expectedStudents" type="number" min="0" placeholder="e.g. 500" value={form.expectedStudents} onChange={handleChange} />

              <label htmlFor="org-teachers">Expected teacher / faculty count <span>(if applicable)</span></label>
              <input id="org-teachers" name="expectedTeachers" type="number" min="0" placeholder="e.g. 40" value={form.expectedTeachers} onChange={handleChange} />

              {preselectedPlan && form.interestedPlanId === preselectedPlan.id && (
                <div className="org-plan-banner" role="status">
                  <span className="org-plan-banner__icon"><Icon name="spark" size={18} /></span>
                  <div className="org-plan-banner__body">
                    <strong>{preselectedPlan.name} preselected</strong>
                    <p>
                      {formatPlanPrice(preselectedPlan)}
                      {preselectedPlan.maxSeats != null && ` · up to ${preselectedPlan.maxSeats.toLocaleString('en-IN')} students`}
                      {preselectedPlan.storageLimitGb != null && ` · ${preselectedPlan.storageLimitGb} GB storage`}
                      {' '}— chosen from the plan calculator. Review and change it below if needed.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="org-plan-banner__dismiss"
                    onClick={() => setPreselectedPlan(null)}
                    aria-label="Dismiss plan suggestion"
                  >
                    <Icon name="close" size={14} />
                  </button>
                </div>
              )}

              <label htmlFor="org-plan">Interested subscription plan <span>(optional)</span></label>
              <select id="org-plan" name="interestedPlanId" value={form.interestedPlanId} onChange={handleChange}>
                <option value="">Not sure yet — advise me</option>
                {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
              </select>

              <label htmlFor="org-message">Additional requirements or message</label>
              <textarea id="org-message" name="message" rows="4" placeholder="Anything else we should know — cohorts, languages, integrations..." value={form.message} onChange={handleChange} />

              {status === 'error' && (
                <p className="sa-form-error" role="alert" style={{ color: '#b42318', fontSize: '13px' }}>{errorMessage}</p>
              )}
              <button className="button contact-form__submit" type="submit" disabled={status === 'sending'}>
                {status === 'sending' ? 'Submitting...' : 'Submit organisation application'} <Icon name="arrow" size={18} />
              </button>
              <p className="contact-form__privacy">By submitting, you agree to be contacted about your organisation application.</p>
            </>
          )}
        </form>
      </div>
    </main>
  )
}
