import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Modal, PageHeader, StatusBadge, Toast } from '../components/UI.jsx'
import { apiRequest } from '../../services/api.js'

const formatDate = (value) => (value ? new Date(value).toLocaleString() : '—')
const formatMoney = (value, currency = 'INR') =>
  value === null || value === undefined ? 'Custom quote' : `${currency} ${Number(value).toLocaleString('en-IN')}`

const STATUSES = ['All', 'PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'PAYMENT_PENDING', 'ACTIVATED']
const STATUS_LABEL = {
  PENDING: 'Pending',
  UNDER_REVIEW: 'Under review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  PAYMENT_PENDING: 'Payment pending',
  ACTIVATED: 'Activated',
}

export default function OrganisationApplicationsPage() {
  const [searchParams] = useSearchParams()
  const [applications, setApplications] = useState([])
  const [plans, setPlans] = useState([])
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [details, setDetails] = useState(null)
  const [history, setHistory] = useState([])
  const [rejectionReason, setRejectionReason] = useState('')
  const [setupPlanId, setSetupPlanId] = useState('')
  const [setupSeats, setSetupSeats] = useState('')
  const [setupStart, setSetupStart] = useState('')
  const [setupEnd, setSetupEnd] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  async function loadApplications() {
    try {
      setLoading(true)
      setError('')
      const data = await apiRequest('/super-admin/organisation-applications')
      const records = data.applications || []
      setApplications(records)
      const targetId = searchParams.get('application')
      const target = targetId && records.find((application) => application.id === targetId)
      if (target) openDetails(target)
    } catch (requestError) {
      setError(requestError.message || 'Unable to load organisation applications')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadApplications()
    apiRequest('/super-admin/subscription-plans')
      .then((data) => setPlans((data.plans || []).filter((plan) => plan.status === 'ACTIVE')))
      .catch(() => setPlans([]))
  }, [])

  const visible = useMemo(() => applications
    .filter((application) => filter === 'All' || application.status === filter)
    .filter((application) => `${application.applicationNumber} ${application.organisationName} ${application.contactName} ${application.email} ${application.organisationType}`.toLowerCase().includes(search.trim().toLowerCase())),
  [applications, filter, search])

  const count = (status) => applications.filter((application) => application.status === status).length

  async function openDetails(application) {
    setDetails(application)
    setRejectionReason('')
    setHistory([])
    try {
      const data = await apiRequest(`/super-admin/organisation-applications/${application.id}`)
      setDetails(data.application)
      setHistory(data.history || [])
      const today = new Date()
      const nextYear = new Date(today)
      nextYear.setFullYear(nextYear.getFullYear() + 1)
      setSetupStart(today.toISOString().slice(0, 10))
      setSetupEnd(nextYear.toISOString().slice(0, 10))
      setSetupSeats('')
      setSetupPlanId(application.plan?.id || (data.application?.plan?.id) || '')
    } catch (requestError) {
      setError(requestError.message || 'Unable to load application details')
    }
  }

  async function act(path, method, body, successMessage) {
    if (!details) return
    try {
      setSaving(true)
      setError('')
      await apiRequest(`/super-admin/organisation-applications/${details.id}${path}`, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
      })
      setToast(successMessage)
      setDetails(null)
      await loadApplications()
    } catch (requestError) {
      setError(requestError.message || 'Unable to update application')
    } finally {
      setSaving(false)
    }
  }

  const review = (status) => act('/review', 'PATCH', { status, ...(status === 'REJECTED' ? { rejectionReason } : {}) }, `Application ${STATUS_LABEL[status].toLowerCase()}`)
  const setup = () => act('/setup', 'POST', {
    planId: setupPlanId,
    startsAt: new Date(setupStart).toISOString(),
    endsAt: new Date(setupEnd).toISOString(),
    ...(setupSeats ? { seatsAllocated: Number(setupSeats) } : {}),
  }, 'Organisation set up — awaiting verified payment')
  const activate = () => act('/activate', 'POST', null, 'Organisation activated')

  const totalPaid = (details?.subscription?.payments || []).reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
  const planPrice = details?.subscription?.plan?.price === null || details?.subscription?.plan?.price === undefined
    ? null
    : Number(details.subscription.plan.price)
  const paymentCovered = planPrice === null ? totalPaid > 0 : totalPaid >= planPrice

  return (
    <div className="sa-dashboard">
      <PageHeader eyebrow="INSTITUTION ONBOARDING" title="Organisation Applications" description="Review institution applications, approve or reject them, then activate after verified subscription payment." status={loading ? 'Loading' : error ? 'Connection Error' : 'Live Data'} />
      {error && <p className="sa-form-error" role="alert">{error}</p>}
      <section className="sa-support-summary">
        {STATUSES.slice(1).map((status) => (
          <article key={status}><span>{STATUS_LABEL[status]}</span><strong>{count(status)}</strong></article>
        ))}
      </section>
      <section className="sa-dashboard-section sa-data-section">
        <div className="sa-table-toolbar">
          <div><h2>Applications</h2><p>{applications.length} records · approval is separate from activation</p></div>
          <label className="sa-search-control"><span>Search</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search organisation, contact or reference..." /></label>
        </div>
        <div className="sa-support-filters">
          {STATUSES.map((status) => <button type="button" key={status} className={filter === status ? 'sa-tab sa-tab--active' : 'sa-tab'} onClick={() => setFilter(status)}>{status === 'All' ? 'All' : STATUS_LABEL[status]}</button>)}
        </div>
        {loading ? <p>Loading applications...</p> : (
          <div className="sa-table-wrapper">
            <table className="sa-table">
              <thead><tr><th>Reference</th><th>Organisation</th><th>Contact</th><th>Type</th><th>Plan interest</th><th>Status</th><th>Submitted</th><th>Actions</th></tr></thead>
              <tbody>
                {visible.map((application) => (
                  <tr key={application.id}>
                    <td><strong>{application.applicationNumber}</strong></td>
                    <td>{application.organisationName}</td>
                    <td>{application.contactName}<br /><small>{application.email}</small></td>
                    <td>{application.organisationType?.replaceAll('_', ' ')}</td>
                    <td>{application.plan?.name || '—'}</td>
                    <td><StatusBadge value={STATUS_LABEL[application.status]} /></td>
                    <td>{formatDate(application.createdAt)}</td>
                    <td><button type="button" className="sa-view-button" onClick={() => openDetails(application)}>View</button></td>
                  </tr>
                ))}
                {!visible.length && <tr><td colSpan="8">No organisation applications found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal open={Boolean(details)} title={details?.applicationNumber || 'Organisation application'} eyebrow="APPLICATION DETAILS" onClose={() => setDetails(null)} size="wide">
        {details && (
          <div className="sa-support-details">
            <div className="sa-support-meta">
              <div><span>Status</span><StatusBadge value={STATUS_LABEL[details.status]} /></div>
              <div><span>Submitted</span><strong>{formatDate(details.createdAt)}</strong></div>
              <div><span>Reviewed</span><strong>{formatDate(details.reviewedAt)}</strong></div>
            </div>
            <section className="sa-support-query">
              <p className="sa-eyebrow">ORGANISATION</p>
              <h3>{details.organisationName}</h3>
              <p>
                {details.organisationType?.replaceAll('_', ' ')}
                {details.registrationNumber ? ` · Reg: ${details.registrationNumber}` : ''}
                {details.website ? ` · ${details.website}` : ''}
                {details.country ? ` · ${details.country}` : ''}
              </p>
              {details.address && <p>{details.address}</p>}
            </section>
            <section className="sa-support-query">
              <p className="sa-eyebrow">CONTACT</p>
              <h3>{details.contactName}{details.designation ? ` — ${details.designation}` : ''}</h3>
              <p>{details.email}{details.phone ? ` · ${details.phone}` : ''}</p>
              <p>Expected students: {details.expectedStudents ?? '—'} · Expected faculty: {details.expectedTeachers ?? '—'}</p>
              {details.message && <p>{details.message}</p>}
            </section>
            {details.plan && <p className="sa-form-error" style={{ color: 'inherit' }}>Interested plan: <strong>{details.plan.name}</strong> ({formatMoney(details.plan.price, details.plan.currency)})</p>}
            {details.organisation && (
              <section className="sa-support-query">
                <p className="sa-eyebrow">PROVISIONED</p>
                <p>Organisation: {details.organisation.name} ({details.organisation.status}) · Subscription: {details.subscription?.status || '—'} ({details.subscription?.plan?.name || '—'})</p>
                {details.subscription?.payments?.length > 0 && (
                  <p>Verified payments: {details.subscription.payments.map((payment) => `${payment.currency} ${Number(payment.amount).toLocaleString('en-IN')} (${payment.providerReference})`).join(', ')}</p>
                )}
                {details.adminUser && <p>Admin account: {details.adminUser.email} ({details.adminUser.isActive ? 'active' : 'pending activation'})</p>}
                {details.rejectionReason && <p>Rejection reason: {details.rejectionReason}</p>}
              </section>
            )}
            {history.length > 0 && (
              <section className="sa-support-query">
                <p className="sa-eyebrow">HISTORY</p>
                {history.map((entry) => (
                  <p key={entry.id}><small>{formatDate(entry.createdAt)}</small> — {entry.action}</p>
                ))}
              </section>
            )}

            {['PENDING', 'UNDER_REVIEW'].includes(details.status) && (
              <div className="sa-org-modal-actions">
                {details.status === 'PENDING' && <button type="button" className="sa-modal-cancel" disabled={saving} onClick={() => review('UNDER_REVIEW')}>{saving ? 'Saving...' : 'Mark Under Review'}</button>}
                <button type="button" className="sa-primary-button" disabled={saving} onClick={() => review('APPROVED')}>{saving ? 'Saving...' : 'Approve'}</button>
                <button type="button" className="sa-modal-cancel" disabled={saving} onClick={() => review('REJECTED')} style={{ borderColor: '#b42318', color: '#b42318' }}>Reject</button>
              </div>
            )}
            {(details.status === 'PENDING' || details.status === 'UNDER_REVIEW') && (
              <label className="sa-support-response">Rejection reason (required only when rejecting)
                <textarea value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} placeholder="Recorded on the application and included in the rejection email..." />
              </label>
            )}

            {details.status === 'APPROVED' && !details.organisation && (
              <section className="sa-support-query">
                <p className="sa-eyebrow">SET UP SUBSCRIPTION</p>
                <label className="sa-support-response">Plan
                  <select value={setupPlanId} onChange={(event) => setSetupPlanId(event.target.value)}>
                    <option value="">Choose an active plan</option>
                    {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name} — {formatMoney(plan.price, plan.currency)}</option>)}
                  </select>
                </label>
                <label className="sa-support-response">Seats allocated
                  <input type="number" min="1" value={setupSeats} onChange={(event) => setSetupSeats(event.target.value)} placeholder="Defaults to plan seat limit" />
                </label>
                <label className="sa-support-response">Billing starts
                  <input type="date" value={setupStart} onChange={(event) => setSetupStart(event.target.value)} />
                </label>
                <label className="sa-support-response">Billing ends
                  <input type="date" value={setupEnd} onChange={(event) => setSetupEnd(event.target.value)} />
                </label>
                <div className="sa-org-modal-actions">
                  <button type="button" className="sa-primary-button" disabled={saving || !setupPlanId || !setupStart || !setupEnd} onClick={setup}>{saving ? 'Setting up...' : 'Create Organisation & Subscription'}</button>
                </div>
              </section>
            )}

            {details.status === 'PAYMENT_PENDING' && (
              <section className="sa-support-query">
                <p className="sa-eyebrow">ACTIVATION</p>
                <p>
                  {paymentCovered
                    ? 'Verified payments cover the plan price — ready to activate.'
                    : `Verified payments (${formatMoney(totalPaid)}) do not yet cover the plan price (${formatMoney(planPrice)}). Record the payment first.`}
                </p>
                <div className="sa-org-modal-actions">
                  <button type="button" className="sa-primary-button" disabled={saving || !paymentCovered} onClick={activate}>{saving ? 'Activating...' : 'Activate Organisation'}</button>
                </div>
              </section>
            )}

            <div className="sa-org-modal-actions">
              <button type="button" className="sa-modal-cancel" onClick={() => setDetails(null)}>Close</button>
            </div>
          </div>
        )}
      </Modal>
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
