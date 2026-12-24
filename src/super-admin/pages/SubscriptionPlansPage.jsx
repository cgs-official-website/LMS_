import { useEffect, useMemo, useState } from 'react'
import { EmptyState, Modal, PageHeader, StatusBadge, Toast } from '../components/UI.jsx'
import { apiRequest } from '../../services/api.js'
import { PANEL_OPTIONS } from '../data/subscriptions.js'
import { getCapacityTier } from '../data/subscriptionCapacity.js'

function createPlanForm() {
  return {
    name: '',
    description: '',
    price: '',
    period: 'year',
    maxSeats: '',
    storageLimitGb: '',
    ai: 'Not included',
    features: '',
    panels: ['student'],
    status: 'Active',
  }
}

function mapPlan(plan) {
  const planCourses = Array.isArray(plan.courses) ? plan.courses : []
  const aiFeatures = Array.isArray(plan.aiFeatures) ? plan.aiFeatures : []
  const period = { MONTH: 'month', QUARTER: 'quarter', YEAR: 'year' }[plan.billingPeriod] || 'year'
  const capacityTier = getCapacityTier(plan.maxSeats)
  return {
    ...plan,
    price: plan.customQuote ? 'Custom' : `₹${Number(plan.price || 0).toLocaleString('en-IN')}`,
    period,
    courseNames: planCourses.map((item) => item.course?.title).filter(Boolean),
    legacyCourseCount: planCourses.length,
    capacityTier,
    panels: Array.isArray(plan.includedPanels) ? plan.includedPanels : [],
    features: Array.isArray(plan.features) ? plan.features : [],
    ai: aiFeatures.length ? aiFeatures.join(', ') : 'Not included',
    status: plan.status === 'ACTIVE' ? 'Active' : 'Inactive',
  }
}

export default function SubscriptionPlansPage() {
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [details, setDetails] = useState(null)
  const [editing, setEditing] = useState(null)
  const [toast, setToast] = useState('')
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState(createPlanForm)

  async function loadData() {
    try {
      setLoading(true)
      setLoadError('')
      const data = await apiRequest('/super-admin/subscription-plans')
      if (!Array.isArray(data.plans)) throw new Error('The subscription plans response was invalid.')
      setPlans(data.plans.map(mapPlan))
    } catch (error) {
      setLoadError(error.message || 'Unable to load subscription plans.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])
  const organisationPlans = useMemo(() => plans, [plans])
  const hasLoadError = Boolean(loadError)

  function openCreate() {
    setEditing(null)
    setFormError('')
    setForm(createPlanForm())
    setFormOpen(true)
  }

  function openEdit(plan) {
    setEditing(plan)
    setFormError('')
    setForm({
      ...plan,
      description: plan.description || '',
      features: Array.isArray(plan.features) ? plan.features.join('\n') : '',
      panels: Array.isArray(plan.panels) ? [...plan.panels] : [],
      maxSeats: plan.maxSeats === null ? '' : plan.maxSeats,
      storageLimitGb: plan.storageLimitGb ?? '',
    })
    setDetails(null)
    setFormOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const rawPrice = String(form.price || '').trim()
    const customQuote = rawPrice.toLowerCase() === 'custom'
    const price = customQuote ? null : Number(rawPrice.replace(/[₹,\s]/g, ''))
    const maxSeats = Number(form.maxSeats)
    const storageLimitGb = Number(form.storageLimitGb)
    const features = typeof form.features === 'string'
      ? form.features.split('\n').map((item) => item.trim()).filter(Boolean)
      : form.features

    if (!form.name.trim() || !form.description.trim()) {
      setFormError('Enter a plan name and description.')
      return
    }
    if (!customQuote && (!Number.isFinite(price) || price <= 0)) {
      setFormError('Enter a positive subscription price, or enter Custom.')
      return
    }
    if (!Number.isInteger(maxSeats) || maxSeats < 1) {
      setFormError('Enter a finite student capacity of at least one seat.')
      return
    }
    if (!Number.isInteger(storageLimitGb) || storageLimitGb < 1) {
      setFormError('Enter a storage allowance of at least 1 GB.')
      return
    }
    if (!form.panels.length) {
      setFormError('Select at least one panel entitlement for this organisation plan.')
      return
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      customQuote,
      price,
      currency: 'INR',
      billingPeriod: { month: 'MONTH', quarter: 'QUARTER', year: 'YEAR' }[form.period],
      maxSeats,
      storageLimitGb,
      features,
      includedPanels: [...form.panels],
      aiFeatures: form.ai === 'Not included' ? [] : [form.ai],
      aiEnabled: form.ai !== 'Not included',
      status: form.status === 'Active' ? 'ACTIVE' : 'INACTIVE',
    }

    setFormError('')
    setSaving(true)
    try {
      if (editing) {
        await apiRequest(`/super-admin/subscription-plans/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
      } else {
        await apiRequest('/super-admin/subscription-plans', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
      }
      setFormOpen(false)
      setToast(`${payload.name} ${editing ? 'updated' : 'created'}`)
      await loadData()
    } catch (error) {
      setFormError(error.message || 'Unable to save plan')
    } finally {
      setSaving(false)
    }
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target
    if (type === 'checkbox' && name === 'panels') {
      setFormError('')
      setForm((previous) => {
        const selected = new Set(previous[name] || [])
        if (checked) selected.add(value)
        else selected.delete(value)
        return { ...previous, [name]: [...selected] }
      })
      return
    }
    setFormError('')
    setForm((previous) => ({
      ...previous,
      [name]: ['maxSeats', 'storageLimitGb'].includes(name) && value !== ''
        ? Number(value)
        : type === 'checkbox' ? checked : value,
    }))
  }

  return (
    <div className="sa-dashboard">
      <PageHeader
        eyebrow="PLATFORM MANAGEMENT"
        title="Subscription Plans"
        description="Configure institutional plans by student capacity, storage allowance and enabled platform entitlements."
        status={loading ? 'Loading' : hasLoadError ? 'Connection Error' : 'Live Data'}
        action={<button type="button" className="sa-primary-button" onClick={openCreate}>+ Create Plan</button>}
      />
      <div className="sa-plan-business-note">
        <strong>Institutional subscriptions are capacity-based</strong>
        <p>Plans define student capacity, storage allowance, duration and platform entitlements. Course access is managed separately from plan selection. Individual learner purchases remain separate.</p>
      </div>
      {loadError && <p className="sa-form-error" role="alert">{loadError}</p>}
      {loading && <p>Loading organisation plans...</p>}

      <section className="sa-plan-grid" aria-label="Organisation subscription plans">
        {organisationPlans.map((plan) => (
            <article className="sa-plan-card" key={plan.id}>
              <div className="sa-plan-card-heading">
                <div>
                  <p>{plan.capacityTier ? `${plan.capacityTier.label} · ${plan.capacityTier.range}` : 'Capacity needs configuration'}</p>
                  <h2>{plan.name}</h2>
                </div>
                <StatusBadge value={plan.status} />
              </div>
              <p>{plan.description || 'No description configured.'}</p>
              <div className="sa-plan-price">
                <strong>{plan.price}</strong>
                {plan.price !== 'Custom' && <span> / {plan.period}</span>}
              </div>
              <div className="sa-plan-limits">
                <span>Maximum student capacity</span>
                <strong>{plan.maxSeats == null ? 'Not configured' : Number(plan.maxSeats).toLocaleString()}</strong>
              </div>
              <div className="sa-plan-limits">
                <span>Storage allowance</span>
                <strong>{plan.storageLimitGb == null ? 'Not configured' : `${Number(plan.storageLimitGb).toLocaleString()} GB`}</strong>
              </div>
              <div className="sa-plan-ai">
                <span>AI availability</span>
                <strong>{plan.ai}</strong>
              </div>
              <div className="sa-plan-entitlements">
                <span>Included panels</span>
                <strong>{PANEL_OPTIONS.filter((panel) => plan.panels?.includes(panel.key)).map((panel) => panel.label).join(', ') || 'None'}</strong>
              </div>
              <ul className="sa-plan-features">
                {(plan.features || []).map((feature) => <li key={feature}>{feature}</li>)}
              </ul>
              {plan.legacyCourseCount > 0 && (
                <p className="sa-plan-card-note">Legacy course links retained for existing access: {plan.legacyCourseCount}. New plan entitlements are not course-bundled.</p>
              )}
              <div className="sa-plan-actions">
                <button type="button" className="sa-modal-cancel" onClick={() => setDetails(plan)}>View</button>
                <button type="button" className="sa-primary-button" onClick={() => openEdit(plan)}>Edit</button>
              </div>
            </article>
        ))}
      </section>
      {!loading && !loadError && !organisationPlans.length && (
        <EmptyState
          title="No subscription plans yet"
          description="Create an organisation plan to make it available for assignment."
        />
      )}

      <Modal open={formOpen} title={editing ? 'Edit Organisation Plan' : 'Create Organisation Plan'} eyebrow="PLAN MANAGEMENT" onClose={() => setFormOpen(false)} size="wide">
        <form className="sa-org-form" onSubmit={handleSubmit}>
          <p className="sa-plan-form-note sa-form-field-full">Plans configure organisation entitlements only. Individual learners purchase courses separately.</p>
          {formError && <p className="sa-form-error sa-form-field-full" role="alert">{formError}</p>}
          <label>Plan Name<input name="name" value={form.name} onChange={updateField} required /></label>
          <label className="sa-form-field-full">Plan Description<textarea name="description" value={form.description} onChange={updateField} maxLength={1000} rows={3} required /></label>
          <label>Subscription Price<input name="price" value={form.price} onChange={updateField} required placeholder="e.g. ₹18,999 or Custom" /></label>
          <label>Billing Duration<select name="period" value={form.period} onChange={updateField}><option value="month">Monthly</option><option value="quarter">Quarterly</option><option value="year">Yearly</option></select></label>
          <label>Maximum Student Capacity
            <input name="maxSeats" type="number" min="1" step="1" value={form.maxSeats} onChange={updateField} required />
            <small>{getCapacityTier(Number(form.maxSeats))?.range || 'Enter a finite capacity to determine the plan category.'}</small>
          </label>
          <label>Storage Allowance (GB)
            <input name="storageLimitGb" type="number" min="1" step="1" value={form.storageLimitGb} onChange={updateField} required />
          </label>
          <label>AI Availability<select name="ai" value={form.ai} onChange={updateField}><option>Not included</option><option>AI tutor included</option><option>AI tutor and analytics included</option><option>Full AI suite included</option></select></label>
          <label>Plan Status<select name="status" value={form.status} onChange={updateField}><option>Active</option><option>Inactive</option></select></label>
          <label className="sa-form-field-full">Features<textarea name="features" value={Array.isArray(form.features) ? form.features.join('\n') : form.features} onChange={updateField} placeholder="One feature per line" /></label>

          {editing?.courses?.length > 0 && (
            <p className="sa-plan-form-note sa-form-field-full">
              This plan has {editing.courses.length} legacy course link{editing.courses.length === 1 ? '' : 's'}. They are preserved and will not be changed by this form.
            </p>
          )}

          <fieldset className="sa-panel-fieldset sa-form-field-full">
            <legend>Features and panel access</legend>
            <p>Choose the panels enabled by this organisation plan.</p>
            <div className="sa-panel-options">
              {PANEL_OPTIONS.map((panel) => (
                <label key={panel.key}>
                  <input type="checkbox" name="panels" value={panel.key} checked={form.panels?.includes(panel.key) || false} onChange={updateField} />
                  {panel.label}
                </label>
              ))}
            </div>
          </fieldset>

          <p className="sa-plan-form-note sa-form-field-full">Categories are derived from capacity: Basic up to 199; Standard 200-499; Professional 500-1,499; Premium 1,500+. Every Premium plan has a finite capacity.</p>
          <div className="sa-org-modal-actions">
            <button type="button" className="sa-modal-cancel" onClick={() => setFormOpen(false)}>Cancel</button>
            <button type="submit" className="sa-primary-button" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Plan'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(details)} title={details?.name || 'Plan Details'} eyebrow="ORGANISATION SUBSCRIPTION" onClose={() => setDetails(null)} size="wide">
        {details && (
          <div className="sa-plan-details">
            <div><span>Category</span><strong>{details.capacityTier ? `${details.capacityTier.label} · ${details.capacityTier.range}` : 'Capacity needs configuration'}</strong></div>
            <div><span>Status</span><StatusBadge value={details.status} /></div>
            <div><span>Subscription Price</span><strong>{details.price}{details.price !== 'Custom' ? ` / ${details.period}` : ''}</strong></div>
            <div><span>Billing Duration</span><strong>{details.period}</strong></div>
            <div><span>Maximum Student Capacity</span><strong>{details.maxSeats == null ? 'Not configured' : Number(details.maxSeats).toLocaleString()}</strong></div>
            <div><span>Storage Allowance</span><strong>{details.storageLimitGb == null ? 'Not configured' : `${Number(details.storageLimitGb).toLocaleString()} GB`}</strong></div>
            <div className="sa-form-field-full"><span>Description</span><strong>{details.description || 'No description configured.'}</strong></div>
            <div><span>AI Availability</span><strong>{details.ai}</strong></div>
            {details.legacyCourseCount > 0 && <div><span>Legacy course links</span><strong>{details.legacyCourseCount} retained for existing access</strong></div>}
            <div><span>Panel Access</span><strong>{PANEL_OPTIONS.filter((panel) => details.panels?.includes(panel.key)).map((panel) => panel.label).join(', ') || 'None'}</strong></div>
            <div className="sa-form-field-full"><span>Features</span><ul>{(details.features || []).map((feature) => <li key={feature}>{feature}</li>)}</ul></div>
            <p className="sa-plan-access-note sa-form-field-full">Storage allowance is saved as plan metadata. Actual storage usage is not currently measured or enforced.</p>
            <div className="sa-org-modal-actions">
              <button type="button" className="sa-modal-cancel" onClick={() => setDetails(null)}>Close</button>
              <button type="button" className="sa-primary-button" onClick={() => openEdit(details)}>Edit Plan</button>
            </div>
          </div>
        )}
      </Modal>

      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
