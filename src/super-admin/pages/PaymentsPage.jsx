import { useEffect, useMemo, useState } from 'react'
import { PageHeader, StatCard, StatusBadge } from '../components/UI.jsx'
import { apiRequest } from '../../services/api.js'

function paymentSubject(payment) {
  return payment.organisation?.name
    || payment.user?.name
    || payment.publishingCourse?.title
    || payment.coursePurchase?.course?.title
    || 'Platform transaction'
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState([])
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/super-admin/payments')
      .then((data) => { if (active) setPayments(data.payments || []) })
      .catch((requestError) => { if (active) setError(requestError.message || 'Unable to load payment records') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return payments.filter((payment) => (
      (filter === 'All' || payment.status === filter)
      && (!term || `${payment.providerReference || ''} ${paymentSubject(payment)} ${payment.type}`.toLowerCase().includes(term))
    ))
  }, [payments, filter, search])

  const succeeded = payments.filter((payment) => payment.status === 'SUCCEEDED')
  const successfulAmount = succeeded.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
  const pendingCount = payments.filter((payment) => payment.status === 'PENDING').length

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
        <StatCard label="Payment provider" value="Not configured" note="Checkout and refund operations unavailable" />
      </section>
      <section className="sa-dashboard-section sa-data-section">
        <div className="sa-table-toolbar">
          <div><h2>Payment transactions</h2><p>Refund execution is disabled until a provider is configured.</p></div>
          <div className="sa-toolbar-controls">
            <label className="sa-search-control"><span>Search</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search reference, payer or type..." /></label>
            <label className="sa-filter-control"><span>Status</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="All">All</option>{['SUCCEEDED', 'PENDING', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'].map((status) => <option key={status}>{status}</option>)}</select></label>
          </div>
        </div>
        {loading ? <p>Loading payment transactions...</p> : (
          <div className="sa-table-scroll">
            <table className="sa-data-table">
              <thead><tr><th>Reference</th><th>Payer / subject</th><th>Type</th><th>Amount</th><th>Status</th><th>Created</th></tr></thead>
              <tbody>
                {visible.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.providerReference || 'Pending provider reference'}</td>
                    <td>{paymentSubject(payment)}</td>
                    <td>{payment.type.replaceAll('_', ' ')}</td>
                    <td>{payment.currency} {Number(payment.amount).toLocaleString('en-IN')}</td>
                    <td><StatusBadge value={payment.status} /></td>
                    <td>{new Date(payment.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
                {!visible.length && <tr><td colSpan="6">No payment transactions found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
