import { useEffect, useMemo, useState } from 'react'
import DataTable from '../components/DataTable.jsx'
import { Modal, PageHeader, StatCard, StatusBadge, Toast } from '../components/UI.jsx'
import { apiRequest } from '../../services/api.js'
import { getStudentTier } from '../data/subscriptionCapacity.js'
const today = () => new Date().toISOString().slice(0, 10)
const statusNames = {
  ACTIVE: 'Active',
  PENDING: 'Pending',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
  SUSPENDED: 'Suspended',
}
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : 'Not set'

function blankForm() {
  return {
    organisationId: '',
    planId: '',
    startsAt: today(),
    endsAt: '',
    seatsAllocated: '',
    status: 'PENDING',
  }
}

function getErrorMessage(reason, fallback) {
  return reason instanceof Error ? reason.message : fallback
}

function toRow(subscription) {
  const paid = subscription.payments?.some((payment) => payment.status === 'SUCCEEDED')
  const failed = subscription.payments?.some((payment) => payment.status === 'FAILED')
  return {
    ...subscription,
    owner: subscription.organisation?.name || 'Organisation unavailable',
    planName: subscription.plan?.name || 'Plan unavailable',
    startDate: subscription.startsAt,
    expiryDate: subscription.endsAt,
    statusLabel: statusNames[subscription.status] || subscription.status,
    paymentStatus: paid ? 'Paid' : failed ? 'Failed' : 'Pending',
  }
}

function getOrganisationStudentCount(organisation) {
  return organisation.memberships?.filter((membership) =>
    membership.roleAssignments?.some((assignment) => assignment.role === 'STUDENT'),
  ).length || 0
}

function planPrice(plan) {
  return plan && plan.price !== null && plan.price !== undefined ? Number(plan.price) : null
}

function formatMoney(value, currency = 'INR') {
  return value === null ? 'Custom quote' : `${currency} ${Number(value).toLocaleString('en-IN')}`
}

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState([])
  const [plans, setPlans] = useState([])
  const [organisations, setOrganisations] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [details, setDetails] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blankForm)

  async function loadData() {
    try {
      setLoading(true)
      setLoadError('')
      const [subscriptionResult, planResult, organisationResult, paymentResult] = await Promise.allSettled([
        apiRequest('/super-admin/subscriptions'),
        apiRequest('/super-admin/subscription-plans'),
        apiRequest('/organisations'),
        apiRequest('/super-admin/payments'),
      ])

      const errors = []
      if (subscriptionResult.status === 'fulfilled') {
        if (Array.isArray(subscriptionResult.value?.subscriptions)) {
          setSubscriptions(subscriptionResult.value.subscriptions)
        } else {
          errors.push('The subscriptions response was invalid.')
        }
      } else {
        errors.push(getErrorMessage(subscriptionResult.reason, 'Unable to load subscriptions.'))
      }

      if (planResult.status === 'fulfilled') {
        if (Array.isArray(planResult.value?.plans)) {
          setPlans(planResult.value.plans.filter((plan) => plan.status === 'ACTIVE'))
        } else {
          errors.push('The subscription plans response was invalid.')
        }
      } else {
        errors.push(getErrorMessage(planResult.reason, 'Unable to load active plans.'))
      }

      if (organisationResult.status === 'fulfilled') {
        if (Array.isArray(organisationResult.value?.organisations)) {
          setOrganisations(organisationResult.value.organisations)
        } else {
          errors.push('The organisations response was invalid.')
        }
      } else {
        errors.push(getErrorMessage(organisationResult.reason, 'Unable to load organisations.'))
      }

      if (paymentResult.status === 'fulfilled') {
        if (Array.isArray(paymentResult.value?.payments)) {
          setPayments(paymentResult.value.payments)
        }
      }
      setLoadError(errors.join(' '))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const rows = useMemo(() => subscriptions.map(toRow), [subscriptions])
  const availablePlans = useMemo(() => plans.filter((plan) =>
    Number.isInteger(plan.maxSeats) && plan.maxSeats > 0
      && Number.isInteger(plan.storageLimitGb) && plan.storageLimitGb > 0,
  ), [plans])
  const selectedOrganisation = organisations.find((organisation) => organisation.id === form.organisationId)
  const selectedStudentCount = selectedOrganisation ? getOrganisationStudentCount(selectedOrganisation) : 0
  const selectedStudentTier = getStudentTier(selectedStudentCount)
 const suitablePlans = availablePlans.filter(
  (plan) => plan.maxSeats >= selectedStudentCount,
)
  const selectedPlan = plans.find((plan) => plan.id === form.planId)
  const changeTargetPlan = editing && form.changePlanId
    ? plans.find((plan) => plan.id === form.changePlanId)
    : null
  const changeCurrentPlan = editing ? (plans.find((plan) => plan.id === editing.planId) || editing.plan) : null
  const changeOldPrice = planPrice(changeCurrentPlan)
  const changeNewPrice = planPrice(changeTargetPlan)
  const changeIsCostlier = changeTargetPlan
    ? !(changeOldPrice !== null && changeNewPrice !== null && changeNewPrice <= changeOldPrice)
    : false
  const changeIsDowngrade = changeTargetPlan
    ? changeOldPrice !== null && changeNewPrice !== null && changeNewPrice < changeOldPrice
    : false
  const needsAgreedAmount = changeIsCostlier && (changeOldPrice === null || changeNewPrice === null)
  const upgradePayments = editing
    ? payments.filter((payment) =>
        payment.subscriptionId === editing.id
        && payment.status === 'SUCCEEDED'
        && payment.type === 'ORGANISATION_SUBSCRIPTION')
    : []
  const visible = useMemo(() => rows
    .filter((item) => filter === 'All' || item.statusLabel === filter)
    .filter((item) => !search.trim() || `${item.owner} ${item.planName} ${item.paymentStatus}`.toLowerCase().includes(search.trim().toLowerCase())),
  [rows, filter, search])

  const columns = [
    { key: 'owner', label: 'Organisation', sortable: true },
    { key: 'planName', label: 'Plan', sortable: true },
    { key: 'startDate', label: 'Start Date', sortable: true, render: (row) => formatDate(row.startDate) },
    { key: 'expiryDate', label: 'Expiry Date', sortable: true, render: (row) => formatDate(row.expiryDate) },
    { key: 'statusLabel', label: 'Status', status: true },
    { key: 'paymentStatus', label: 'Payment', sortable: true },
  ]

  function getExpiryDate(start, period) {
    const months = { MONTH: 1, QUARTER: 3, YEAR: 12 }[period] || 12
    const [year, month, day] = start.split('-').map(Number)
    const targetMonth = month - 1 + months
    const targetYear = year + Math.floor(targetMonth / 12)
    const normalizedMonth = targetMonth % 12
    const lastDay = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate()
    const date = new Date(Date.UTC(targetYear, normalizedMonth, Math.min(day, lastDay)))
    return date.toISOString().slice(0, 10)
  }

  function openAssign(subscription = null) {
    setEditing(subscription)
    setError('')
    if (subscription) {
      setForm({
        organisationId: subscription.organisationId,
        planId: subscription.planId,
        changePlanId: '',
        upgradePaymentId: '',
        upgradePaymentAmount: '',
        complimentary: false,
        reason: '',
        startsAt: subscription.startsAt.slice(0, 10),
        endsAt: subscription.endsAt.slice(0, 10),
        seatsAllocated: subscription.seatsAllocated ?? subscription.plan?.maxSeats ?? '',
        status: subscription.status,
      })
    } else {
      const firstOrganisation = organisations[0]
      const start = today()
      const firstStudentCount = firstOrganisation ? getOrganisationStudentCount(firstOrganisation) : 0
      const firstTier = getStudentTier(firstStudentCount)
      const matchingPlan = availablePlans.find((plan) =>
       plan.maxSeats >= firstStudentCount,
      )
      setForm({
        ...blankForm(),
        organisationId: firstOrganisation?.id || '',
        planId: matchingPlan?.id || '',
        endsAt: matchingPlan ? getExpiryDate(start, matchingPlan.billingPeriod) : '',
        seatsAllocated: matchingPlan?.maxSeats ? String(matchingPlan.maxSeats) : '',
      })
    }
    setFormOpen(true)
  }

  function updateField(event) {
    const { name, value } = event.target
    setError('')
    setForm((previous) => {
      const next = { ...previous, [name]: value }
      if (name === 'organisationId' && !editing) {
        const organisation = organisations.find((item) => item.id === value)
        const studentCount = organisation ? getOrganisationStudentCount(organisation) : 0
        const tier = getStudentTier(studentCount)
        const matchingPlan = availablePlans.find((plan) =>
          plan.maxSeats >= studentCount,
        )
        next.planId = matchingPlan?.id || ''
        next.seatsAllocated = matchingPlan ? String(matchingPlan.maxSeats) : ''
        if (matchingPlan) next.endsAt = getExpiryDate(next.startsAt, matchingPlan.billingPeriod)
      }
      if (name === 'planId' || name === 'startsAt') {
        const selected = availablePlans.find((plan) => plan.id === next.planId)
        if (selected) next.endsAt = getExpiryDate(next.startsAt, selected.billingPeriod)
      }
      if (name === 'planId' && !editing) {
        const selected = availablePlans.find((plan) => plan.id === value)
        next.seatsAllocated = selected?.maxSeats ? String(selected.maxSeats) : ''
      }
      return next
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!editing && !form.organisationId) {
      setError('Choose an organisation.')
      return
    }
    if (!editing && !suitablePlans.some((plan) => plan.id === form.planId)) {
      setError('Choose an active plan with enough student capacity.')
      return
    }
    if (!form.startsAt || !form.endsAt) {
      setError('Choose an organisation, plan and valid subscription dates.')
      return
    }
    const startsAt = new Date(`${form.startsAt}T00:00:00.000Z`)
    const endsAt = new Date(`${form.endsAt}T23:59:59.999Z`)
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt) {
      setError('The expiry date must be after the start date.')
      return
    }
    const seatsAllocated = Number(form.seatsAllocated)
    if (!Number.isInteger(seatsAllocated) || seatsAllocated < 1) {
      setError('Enter a finite whole-number seat allocation greater than zero.')
      return
    }
    if (!editing && seatsAllocated < selectedStudentCount) {
      setError(`Allocated seats cannot be below the organisation's ${selectedStudentCount} active students.`)
      return
    }
    if (selectedPlan?.maxSeats != null && seatsAllocated > selectedPlan.maxSeats) {
      setError(`Allocated seats cannot exceed this plan's limit of ${selectedPlan.maxSeats}.`)
      return
    }
    setSaving(true)
    setError('')
    try {
      if (editing) {
        const payload = {
          status: form.status,
          endsAt: endsAt.toISOString(),
          seatsAllocated,
        }

        if (form.changePlanId) {
          payload.planId = form.changePlanId
          const currentPlan = plans.find((plan) => plan.id === editing.planId) || editing.plan
          const targetPlan = plans.find((plan) => plan.id === form.changePlanId)
          const oldPrice = planPrice(currentPlan)
          const newPrice = planPrice(targetPlan)
          const costlier = !(oldPrice !== null && newPrice !== null && newPrice <= oldPrice)

          if (costlier) {
            if (form.complimentary) {
              if (!form.reason.trim()) {
                setError('A reason is required for a complimentary plan change.')
                setSaving(false)
                return
              }
              payload.complimentary = true
              payload.reason = form.reason.trim()
            } else {
              if (!form.upgradePaymentId) {
                setError('Costlier plan changes require a verified subscription payment or complimentary authorization with a reason.')
                setSaving(false)
                return
              }
              payload.upgradePaymentId = form.upgradePaymentId
              if (oldPrice === null || newPrice === null) {
                const agreed = Number(form.upgradePaymentAmount)
                if (!Number.isFinite(agreed) || agreed <= 0) {
                  setError('Enter the agreed upgrade amount for custom-quote plans.')
                  setSaving(false)
                  return
                }
                payload.upgradePaymentAmount = agreed
              }
            }
          }
        }

        await apiRequest(`/super-admin/subscriptions/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      } else {
        await apiRequest('/super-admin/subscriptions', {
          method: 'POST',
          body: JSON.stringify({
            organisationId: form.organisationId,
            planId: form.planId,
            startsAt: startsAt.toISOString(),
            endsAt: endsAt.toISOString(),
            seatsAllocated,
          }),
        })
      }
      setFormOpen(false)
      const assignedOrganisation = organisations.find((organisation) => organisation.id === form.organisationId)
      setToast(editing
        ? 'Subscription updated'
        : `${selectedPlan.name} assigned to ${assignedOrganisation?.name || 'organisation'}; subscription is pending verified payment.`)
      await loadData()
    } catch (requestError) {
      setError(requestError.message || 'Unable to save subscription')
    } finally {
      setSaving(false)
    }
  }

  async function cancelScheduledDowngrade(subscription) {
    setError('')
    try {
      await apiRequest(`/super-admin/subscriptions/${subscription.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ planId: subscription.planId }),
      })
      setToast('Scheduled plan change cancelled')
      setDetails(null)
      await loadData()
    } catch (requestError) {
      setError(requestError.message || 'Unable to cancel the scheduled plan change')
    }
  }

  const activeCount = subscriptions.filter((item) => item.status === 'ACTIVE').length
  const pendingCount = subscriptions.filter((item) => item.status === 'PENDING').length
  const expiredCount = subscriptions.filter((item) => item.status === 'EXPIRED').length

  return (
    <div className="sa-dashboard">
      <PageHeader
        eyebrow="SUBSCRIPTION ENTITLEMENTS"
        title="Subscriptions"
        description="Manage organisation plans, dates, seat allocations and verified payment-dependent status."
        status={loading ? 'Loading' : loadError ? 'Connection Error' : 'Live Data'}
        action={<button type="button" className="sa-primary-button" onClick={() => openAssign()} disabled={loading || !availablePlans.length || !organisations.length}>+ Assign Organisation Plan</button>}
      />
      <div className="sa-plan-business-note">
        <strong>Organisation subscriptions only</strong>
        <p>Individual learners purchase courses separately. A subscription stays pending until payment is verified by a configured provider; only active, date-valid plans grant organisation entitlements.</p>
      </div>
      {loadError && <p className="sa-form-error" role="alert">{loadError}</p>}
      {!loading && !loadError && (!plans.length || !organisations.length) && (
        <p className="sa-preview-notice">
          {!plans.length
            ? 'Create or activate an organisation plan before assigning a subscription.'
            : 'Create an organisation before assigning a subscription.'}
        </p>
      )}
      {!loading && !loadError && plans.length > 0 && availablePlans.length === 0 && (
        <p className="sa-preview-notice">Active plans need a finite student capacity and storage allowance before they can be assigned.</p>
      )}
      <section className="sa-metrics sa-metrics--preview">
        <StatCard label="Total subscriptions" value={subscriptions.length} note="Database records" />
        <StatCard label="Active" value={activeCount} note="Current organisation plans" />
        <StatCard label="Pending" value={pendingCount} note="Awaiting verified payment" />
        <StatCard label="Expired" value={expiredCount} note="Past subscriptions" />
      </section>

      <section className="sa-dashboard-section sa-data-section">
        <div className="sa-table-toolbar">
          <div><h2>Organisation subscriptions</h2><p>{visible.length} records · PostgreSQL-backed</p></div>
          <div className="sa-toolbar-controls">
            <label className="sa-search-control"><span>Search</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Organisation or plan..." /></label>
          </div>
        </div>
        <div className="sa-tabs" role="tablist" aria-label="Subscription status">
          {['All', 'Active', 'Pending', 'Expired', 'Cancelled', 'Suspended'].map((status) => (
            <button type="button" role="tab" aria-selected={filter === status} key={status} className={filter === status ? 'sa-tab sa-tab--active' : 'sa-tab'} onClick={() => setFilter(status)}>{status}</button>
          ))}
        </div>
        {loading && <p>Loading subscriptions...</p>}
        <DataTable columns={columns} rows={visible} onView={(row) => setDetails(subscriptions.find((item) => item.id === row.id))} getStatus={(value) => <StatusBadge value={value} />} />
      </section>

      <Modal open={Boolean(details)} title={details?.organisation?.name || 'Subscription details'} eyebrow="ORGANISATION SUBSCRIPTION" onClose={() => setDetails(null)} size="wide">
        {details && (
          <div className="sa-subscription-detail">
            <div className="sa-details-grid">
              <div><span>Plan</span><strong>{details.plan?.name}</strong></div>
              <div><span>Scheduled plan</span><strong>{details.pendingPlan ? `${details.pendingPlan.name} (from ${formatDate(details.endsAt)})` : 'None'}</strong></div>
              <div><span>Status</span><StatusBadge value={statusNames[details.status] || details.status} /></div>
              <div><span>Validity</span><strong>{formatDate(details.startsAt)} – {formatDate(details.endsAt)}</strong></div>
              <div><span>Allocated seats</span><strong>{details.seatsAllocated ?? details.plan?.maxSeats ?? 'Not configured'}</strong></div>
              <div><span>Storage allowance</span><strong>{details.plan?.storageLimitGb ? `${details.plan.storageLimitGb} GB` : 'Not configured'}</strong></div>
              <div><span>Payment state</span><strong>{toRow(details).paymentStatus}</strong></div>
              <div className="sa-form-field-full"><span>Legacy plan course links</span><strong>{details.plan?.courses?.map((item) => item.course.title).join(', ') || 'None'}</strong></div>
            </div>
            <section className="sa-subscription-history">
              <h3>Status history</h3>
              {details.history?.map((entry) => <div key={entry.id}><time>{formatDate(entry.createdAt)}</time><strong>{statusNames[entry.status] || entry.status}</strong><span>{entry.note || ''}</span></div>)}
            </section>
            <div className="sa-org-modal-actions">
              <button type="button" className="sa-modal-cancel" onClick={() => setDetails(null)}>Close</button>
              {details.pendingPlanId && (
                <button type="button" className="sa-modal-cancel" onClick={() => cancelScheduledDowngrade(details)}>Cancel Scheduled Plan Change</button>
              )}
              <button type="button" className="sa-primary-button" onClick={() => { setDetails(null); openAssign(details) }}>Edit Dates / Status</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={formOpen} title={editing ? 'Edit Organisation Subscription' : 'Assign Organisation Subscription'} eyebrow="SUBSCRIPTION RECORD" onClose={() => setFormOpen(false)} size="wide">
        <form className="sa-org-form" onSubmit={handleSubmit}>
          {error && <p className="sa-form-error sa-form-field-full" role="alert">{error}</p>}
          <label>Organisation
            <select name="organisationId" value={form.organisationId} onChange={updateField} required disabled={Boolean(editing)}>
              <option value="">Select an organisation</option>
              {organisations.map((organisation) => <option key={organisation.id} value={organisation.id}>{organisation.name}</option>)}
            </select>
            {!organisations.length && <small>No organisations are available.</small>}
          </label>
          <label>Plan
            <select name="planId" value={form.planId} onChange={updateField} required disabled={Boolean(editing)}>
              <option value="">Select an active organisation plan</option>
              {(editing ? plans : suitablePlans).map((plan) => <option key={plan.id} value={plan.id}>{plan.name} · {plan.maxSeats} seats · {plan.storageLimitGb} GB · {plan.customQuote ? 'Custom quote' : `${plan.currency} ${plan.price}`} / {plan.billingPeriod.toLowerCase()}</option>)}
            </select>
            {!plans.length && <small>No active organisation plans are available.</small>}
            {!editing && selectedOrganisation && !suitablePlans.length && <small>No active plan matches the {selectedStudentCount} active students in this organisation ({selectedStudentTier?.label || 'unknown'} tier).</small>}
          </label>
          <label>Start Date<input type="date" name="startsAt" value={form.startsAt} onChange={updateField} required disabled={Boolean(editing)} /></label>
          <label>Expiry Date<input type="date" name="endsAt" value={form.endsAt} onChange={updateField} required /></label>
          <label>Allocated seats<input type="number" min={editing ? '1' : String(Math.max(1, selectedStudentCount))} max={selectedPlan?.maxSeats || undefined} step="1" name="seatsAllocated" value={form.seatsAllocated} onChange={updateField} required /></label>
          {!editing && selectedOrganisation && <p className="sa-preview-notice sa-form-field-full">{selectedStudentCount} active students · {selectedStudentTier?.label || 'Unknown'} tier. Select a matching plan and allocate at least this many seats.</p>}
          {editing && <label>Status<select name="status" value={form.status} onChange={updateField}>{Object.entries(statusNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>}
          {editing && (
            <fieldset className="sa-form-field-full sa-plan-change">
              <legend>Plan change</legend>
              <p className="sa-preview-notice">
                Current plan: <strong>{editing.plan?.name || 'Unknown'}</strong>
                {editing.pendingPlan ? <> · Scheduled: <strong>{editing.pendingPlan.name}</strong> (applies at renewal)</> : null}
              </p>
              <label>Change to plan
                <select name="changePlanId" value={form.changePlanId} onChange={updateField}>
                  <option value="">Keep current plan</option>
                  {plans.filter((plan) => plan.id !== editing.planId).map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} · {plan.customQuote ? 'Custom quote' : formatMoney(plan.price, plan.currency)} / {plan.billingPeriod.toLowerCase()}
                    </option>
                  ))}
                </select>
              </label>
              {changeIsDowngrade && (
                <p className="sa-preview-notice">Cheaper plans are scheduled for the next renewal — current entitlements stay active until then.</p>
              )}
              {changeIsCostlier && !form.complimentary && (
                <>
                  <label>Upgrade payment
                    <select name="upgradePaymentId" value={form.upgradePaymentId} onChange={updateField} required>
                      <option value="">Select a verified payment</option>
                      {upgradePayments.map((payment) => (
                        <option key={payment.id} value={payment.id}>
                          {payment.currency} {Number(payment.amount).toLocaleString('en-IN')} · {formatDate(payment.createdAt)} · {payment.providerReference || payment.id}
                        </option>
                      ))}
                    </select>
                  </label>
                  {!upgradePayments.length && <small>No successful subscription payments are available for this subscription.</small>}
                  {needsAgreedAmount && (
                    <label>Agreed upgrade amount
                      <input type="number" min="1" step="1" name="upgradePaymentAmount" value={form.upgradePaymentAmount} onChange={updateField} required />
                    </label>
                  )}
                </>
              )}
              {changeIsCostlier && (
                <label className="sa-plan-change__complimentary">
                  <input type="checkbox" name="complimentary" checked={form.complimentary} onChange={(event) => setForm((previous) => ({ ...previous, complimentary: event.target.checked }))} />
                  Complimentary upgrade (Super Admin authorization)
                </label>
              )}
              {changeIsCostlier && form.complimentary && (
                <label>Reason (required)
                  <input type="text" name="reason" value={form.reason} onChange={updateField} required placeholder="Why is this upgrade complimentary?" />
                </label>
              )}
            </fieldset>
          )}
          {!editing && <p className="sa-preview-notice sa-form-field-full">New subscriptions begin Pending. The backend will not activate entitlements until a successful provider-verified payment exists.</p>}
          <div className="sa-org-modal-actions">
            <button type="button" className="sa-modal-cancel" onClick={() => setFormOpen(false)}>Cancel</button>
            <button type="submit" className="sa-primary-button" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Pending Subscription'}</button>
          </div>
        </form>
      </Modal>
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
