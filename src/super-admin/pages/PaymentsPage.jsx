import { useEffect, useMemo, useState } from 'react'
import { PageHeader, StatCard, StatusBadge, Modal, Toast } from '../components/UI.jsx'
import { apiRequest } from '../../services/api.js'

const PAYMENT_TYPES = [
  { value: 'ORGANISATION_SUBSCRIPTION', label: 'Organisation subscription' },
  { value: 'INDIVIDUAL_COURSE_PURCHASE', label: 'Individual course purchase' },
  { value: 'INSTRUCTOR_PUBLISHING_FEE', label: 'Instructor publishing fee' },
]

const emptyForm = {
  type: 'ORGANISATION_SUBSCRIPTION',
  amount: '',
  currency: 'INR',
  provider: '',
  providerReference: '',
  subscriptionId: '',
  coursePurchaseId: '',
  publishingCourseId: '',
  note: '',
}

function paymentSubject(payment) {
  return payment.organisation?.name
    || payment.user?.name
    || payment.publishingCourse?.title
    || payment.coursePurchase?.course?.title
    || payment.subscription?.plan?.name
    || 'Platform transaction'
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState([])
  const [filter, setFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [recordOpen, setRecordOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [subscriptions, setSubscriptions] = useState([])
  const [courses, setCourses] = useState([])
  const [lookupLoading, setLookupLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [toast, setToast] = useState('')

  async function loadPayments() {
    const data = await apiRequest('/super-admin/payments')
    setPayments(data.payments || [])
    return data.payments || []
  }

  useEffect(() => {
    let active = true
    loadPayments()
      .catch((requestError) => { if (active) setError(requestError.message || 'Unable to load payment records') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return payments.filter((payment) => (
      (filter === 'All' || payment.status === filter)
      && (typeFilter === 'All' || payment.type === typeFilter)
      && (!term || `${payment.providerReference || ''} ${paymentSubject(payment)} ${payment.type} ${payment.provider || ''}`.toLowerCase().includes(term))
    ))
  }, [payments, filter, typeFilter, search])

  const succeeded = payments.filter((payment) => payment.status === 'SUCCEEDED')
  const successfulAmount = succeeded.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
  const pendingCount = payments.filter((payment) => payment.status === 'PENDING').length

  const pendingPurchases = useMemo(() =>
    payments.filter((payment) =>
      payment.type === 'INDIVIDUAL_COURSE_PURCHASE'
      && payment.status === 'PENDING'
      && payment.coursePurchaseId
    ),
    [payments]
  )

  async function openRecordForm() {
    setRecordOpen(true)
    setForm(emptyForm)
    setFormError('')
    setLookupLoading(true)
    try {
      const [subscriptionData, courseData] = await Promise.all([
        apiRequest('/super-admin/subscriptions'),
        apiRequest('/super-admin/courses'),
      ])
      setSubscriptions(Array.isArray(subscriptionData?.subscriptions) ? subscriptionData.subscriptions : [])
      setCourses(Array.isArray(courseData?.courses) ? courseData.courses : [])
    } catch (requestError) {
      setFormError(requestError.message || 'Unable to load payment options')
    } finally {
      setLookupLoading(false)
    }
  }

  async function submitPayment(event) {
    event.preventDefault()
    const body = {
      type: form.type,
      amount: form.amount,
      currency: form.currency || 'INR',
      provider: form.provider,
      providerReference: form.providerReference,
      note: form.note,
    }
    if (form.type === 'ORGANISATION_SUBSCRIPTION') body.subscriptionId = form.subscriptionId
    if (form.type === 'INDIVIDUAL_COURSE_PURCHASE') body.coursePurchaseId = form.coursePurchaseId
    if (form.type === 'INSTRUCTOR_PUBLISHING_FEE') body.publishingCourseId = form.publishingCourseId

    try {
      setSaving(true)
      setFormError('')
      await apiRequest('/super-admin/payments', { method: 'POST', body: JSON.stringify(body) })
      setRecordOpen(false)
      setToast('Payment recorded and verified state saved.')
      await loadPayments()
    } catch (requestError) {
      setFormError(requestError.message || 'Unable to record payment')
    } finally {
      setSaving(false)
    }
  }

  const needsTarget = form.type !== ''
  const targetReady =
    (form.type === 'ORGANISATION_SUBSCRIPTION' && form.subscriptionId)
    || (form.type === 'INDIVIDUAL_COURSE_PURCHASE' && form.coursePurchaseId)
    || (form.type === 'INSTRUCTOR_PUBLISHING_FEE' && form.publishingCourseId)

  return (
    <div className="sa-dashboard">
      <PageHeader
        eyebrow="PAYMENTS"
        title="Payment Management"
        description="Review recorded platform transactions and their provider-verified states."
        status={loading ? 'Loading' : error ? 'Connection Error' : 'Live Data'}
      />
      {error && <p className="sa-form-error" role="alert">{error}</p>}
      <section className="sa-metrics sa-metrics--preview">
        <StatCard label="Recorded transactions" value={payments.length} note="Payment database records" />
        <StatCard label="Verified payment total" value={`₹${successfulAmount.toLocaleString('en-IN')}`} note="Successful records only" />
        <StatCard label="Pending" value={pendingCount} note="Not treated as paid" />
        <StatCard label="Payment provider" value="Not configured" note="Checkout, webhooks and refunds unavailable" />
      </section>
      <section className="sa-dashboard-section sa-data-section">
        <div className="sa-table-toolbar">
          <div>
            <h2>Payment transactions</h2>
            <p>
              A recorded payment means the transaction is stored in NEXORA. Settlement to the platform
              account happens through the external provider/bank — no gateway is configured yet, so
              settlement must be confirmed outside the platform. Refund execution is disabled until a provider is configured.
            </p>
          </div>
          <div className="sa-toolbar-controls">
            <button type="button" className="sa-primary-button" onClick={openRecordForm}>+ Record Payment</button>
            <label className="sa-search-control"><span>Search</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search reference, payer or type..." /></label>
            <label className="sa-filter-control"><span>Type</span><select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="All">All types</option>{PAYMENT_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            <label className="sa-filter-control"><span>Status</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="All">All</option>{['SUCCEEDED', 'PENDING', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'].map((status) => <option key={status}>{status}</option>)}</select></label>
          </div>
        </div>
        {loading ? <p>Loading payment transactions...</p> : (
          <div className="sa-table-scroll">
            <table className="sa-data-table">
              <thead><tr><th>Reference</th><th>Payer / subject</th><th>Type</th><th>Amount</th><th>Provider</th><th>Status</th><th>Created</th></tr></thead>
              <tbody>
                {visible.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.providerReference || 'Pending provider reference'}</td>
                    <td>{paymentSubject(payment)}</td>
                    <td>{payment.type.replaceAll('_', ' ')}</td>
                    <td>{payment.currency} {Number(payment.amount).toLocaleString('en-IN')}</td>
                    <td>{payment.provider || '—'}</td>
                    <td><StatusBadge value={payment.status} /></td>
                    <td>{new Date(payment.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
                {!visible.length && <tr><td colSpan="7">No payment transactions found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal open={recordOpen} title="Record a verified payment" eyebrow="MANUAL PAYMENT RECORDING" onClose={() => setRecordOpen(false)}>
        <p className="sa-form-note">
          Record a payment already received outside the platform (bank transfer, UPI, etc.). The payment is
          stored as SUCCEEDED only because an authorised Super Admin verified it externally — NEXORA does not
          confirm settlement to the platform account.
        </p>
        {formError && <p className="sa-form-error" role="alert">{formError}</p>}
        <form className="sa-notification-form" onSubmit={submitPayment}>
          <label>Payment type
            <select value={form.type} onChange={(event) => setForm({ ...emptyForm, type: event.target.value })}>
              {PAYMENT_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>

          {form.type === 'ORGANISATION_SUBSCRIPTION' && (
            <label>Subscription
              <select required value={form.subscriptionId} onChange={(event) => setForm({ ...form, subscriptionId: event.target.value })}>
                <option value="">Select a subscription</option>
                {subscriptions.map((subscription) => (
                  <option key={subscription.id} value={subscription.id}>
                    {subscription.plan?.name || 'Plan'} — {subscription.organisation?.name || 'Organisation'} ({subscription.status})
                  </option>
                ))}
              </select>
              {lookupLoading && <small>Loading subscriptions...</small>}
            </label>
          )}

          {form.type === 'INDIVIDUAL_COURSE_PURCHASE' && (
            <label>Pending course purchase
              <select required value={form.coursePurchaseId} onChange={(event) => setForm({ ...form, coursePurchaseId: event.target.value })}>
                <option value="">Select a pending purchase</option>
                {pendingPurchases.map((payment) => (
                  <option key={payment.coursePurchaseId} value={payment.coursePurchaseId}>
                    {payment.coursePurchase?.course?.title || 'Course'} — {payment.user?.name || 'Learner'} (₹{Number(payment.amount).toLocaleString('en-IN')})
                  </option>
                ))}
              </select>
              {!pendingPurchases.length && <small>No pending course purchases. Learners create them from the course page.</small>}
            </label>
          )}

          {form.type === 'INSTRUCTOR_PUBLISHING_FEE' && (
            <label>Course
              <select required value={form.publishingCourseId} onChange={(event) => setForm({ ...form, publishingCourseId: event.target.value })}>
                <option value="">Select a course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title} — {course.instructor?.name || 'Instructor'} ({course.status})
                  </option>
                ))}
              </select>
              {lookupLoading && <small>Loading courses...</small>}
            </label>
          )}

          <label>Amount (₹)
            <input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="e.g. 4999" />
          </label>
          <label>Currency
            <input value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value.toUpperCase() })} maxLength={3} />
          </label>
          <label>Payment method / provider
            <input value={form.provider} onChange={(event) => setForm({ ...form, provider: event.target.value })} placeholder="e.g. Bank transfer, UPI" />
          </label>
          <label>External payment reference *
            <input required value={form.providerReference} onChange={(event) => setForm({ ...form, providerReference: event.target.value })} placeholder="UTR / transaction ID / cheque number" />
          </label>
          <label>Note
            <textarea rows={2} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Optional internal note..." />
          </label>
          <button type="submit" className="sa-primary-button" disabled={saving || lookupLoading || !needsTarget || !targetReady || !form.amount || !form.providerReference.trim()}>
            {saving ? 'Recording...' : 'Record Verified Payment'}
          </button>
        </form>
      </Modal>
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
