import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../../services/api.js'

const HEALTH_META = {
  healthy: { label: 'Healthy', className: 'sa-status-badge--active' },
  warning: { label: 'Warning', className: 'sa-status-badge--pending' },
  critical: { label: 'Critical', className: 'sa-status-badge--failed' },
  information: { label: 'Info', className: 'sa-status-badge--on-leave' },
}

const ORG_STATUS_META = {
  ACTIVE: { label: 'Active', className: 'sa-status-badge--active' },
  PENDING: { label: 'Pending', className: 'sa-status-badge--pending' },
  INACTIVE: { label: 'Inactive', className: 'sa-status-badge--inactive' },
  SUSPENDED: { label: 'Suspended', className: 'sa-status-badge--failed' },
}

function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`
}

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function HealthBadge({ health }) {
  const meta = HEALTH_META[health] || HEALTH_META.information
  return <span className={`sa-status-badge ${meta.className}`}>{meta.label}</span>
}

function OrgStatusBadge({ status }) {
  const meta = ORG_STATUS_META[status] || { label: status, className: '' }
  return <span className={`sa-status-badge ${meta.className}`}>{meta.label}</span>
}

function CapacityBar({ org }) {
  const { students, allocated, usageRatio } = org.capacity
  if (allocated === null || allocated === undefined) {
    return <span className="sa-mon__muted">No capacity allocated</span>
  }
  const pct = Math.min(100, Math.round((usageRatio ?? 0) * 100))
  const tone = pct >= 100 ? 'sa-mon__bar--critical' : pct >= 80 ? 'sa-mon__bar--warning' : ''
  return (
    <div className="sa-mon__capacity">
      <div className="sa-mon__bar"><span className={tone} style={{ width: `${pct}%` }} /></div>
      <small>{students} / {allocated.toLocaleString('en-IN')} students · {pct}%</small>
    </div>
  )
}

function ExpiryLabel({ subscription }) {
  if (!subscription?.hasSubscription) return <span className="sa-mon__muted">No subscription</span>
  if (subscription.expired) return <span className="sa-status-badge sa-status-badge--failed">Expired</span>
  if (subscription.expiringSoon) {
    return <span className="sa-status-badge sa-status-badge--pending">Expires in {subscription.daysToExpiry}d</span>
  }
  if (subscription.daysToExpiry !== null && subscription.daysToExpiry !== undefined) {
    return <span className="sa-mon__muted">{subscription.daysToExpiry}d left</span>
  }
  return <span className="sa-mon__muted">—</span>
}

export default function OrganisationMonitoringPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [healthFilter, setHealthFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let cancelled = false
    apiRequest('/super-admin/organisations-monitoring')
      .then((result) => { if (!cancelled) setData(result) })
      .catch((err) => { if (!cancelled) setError(err.message || 'Unable to load monitoring data') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  const organisations = useMemo(() => data?.organisations || [], [data])
  const summary = data?.summary || {}

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return organisations.filter((org) => {
      if (healthFilter !== 'ALL' && org.health !== healthFilter) return false
      if (statusFilter !== 'ALL' && org.status !== statusFilter) return false
      if (term && !`${org.name} ${org.email} ${org.registrationNumber || ''}`.toLowerCase().includes(term)) return false
      return true
    })
  }, [organisations, healthFilter, statusFilter, search])

  const metrics = [
    { label: 'Total Organisations', value: summary.total ?? 0, note: 'All registered institutions' },
    { label: 'Active', value: summary.active ?? 0, note: `${summary.pending ?? 0} pending · ${summary.suspended ?? 0} suspended` },
    { label: 'Healthy', value: summary.healthy ?? 0, note: 'No active alerts' },
    { label: 'Warning', value: summary.warning ?? 0, note: 'Needs attention soon' },
    { label: 'Critical', value: summary.critical ?? 0, note: 'Immediate review' },
    { label: 'Expiring ≤30 days', value: summary.expiringSoon ?? 0, note: `${summary.expiredSubscriptions ?? 0} already expired` },
  ]

  return (
    <div className="sa-dashboard">
      <div className="sa-page-heading">
        <div>
          <p className="sa-eyebrow">ORGANISATION MANAGEMENT</p>
          <h1>Organisation Monitoring Centre</h1>
          <p>Live operational health across every institution — subscriptions, capacity, activity and alerts.</p>
        </div>
        <Link className="sa-secondary-button sa-mon__back" to="/super-admin/organisations">
          ← Back to Organisation Management
        </Link>
      </div>

      {error && <p role="alert">{error}</p>}
      {loading && <p>Loading monitoring data…</p>}

      {!loading && !error && data && (
        <>
          <section className="sa-metrics">
            {metrics.map((metric) => (
              <article className="sa-metric-card" key={metric.label}>
                <div className="sa-metric-card-label"><span>{metric.label}</span></div>
                <h2>{metric.value}</h2>
                <span>{metric.note}</span>
              </article>
            ))}
          </section>

          <section className="sa-dashboard-section">
            <div className="sa-table-heading sa-mon__filters">
              <h2>Organisations</h2>
              <div className="sa-mon__filter-group">
                <input
                  type="search"
                  placeholder="Search name, email, reg. no…"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <select value={healthFilter} onChange={(event) => setHealthFilter(event.target.value)} aria-label="Filter by health">
                  <option value="ALL">All health</option>
                  <option value="healthy">Healthy</option>
                  <option value="warning">Warning</option>
                  <option value="critical">Critical</option>
                  <option value="information">Info</option>
                </select>
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status">
                  <option value="ALL">All statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="PENDING">Pending</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>
              </div>
            </div>

            {filtered.length === 0 ? (
              <p className="sa-mon__empty">No organisations match the current filters.</p>
            ) : (
              <div className="sa-mon__list">
                {filtered.map((org) => (
                  <Link key={org.id} className="sa-mon__row" to={`/super-admin/organisations/monitoring/${org.id}`}>
                    <div className="sa-mon__row-main">
                      <div className="sa-mon__row-title">
                        <strong>{org.name}</strong>
                        <OrgStatusBadge status={org.status} />
                        <HealthBadge health={org.health} />
                      </div>
                      <p className="sa-mon__row-sub">
                        {org.subscription?.hasSubscription
                          ? `${org.subscription.planName} · ${formatINR(org.subscription.price)}${org.subscription.billingPeriod ? `/${String(org.subscription.billingPeriod).toLowerCase()}` : ''}`
                          : 'No subscription'}
                        {' · '}{org.users.byRole.STUDENT} students · {org.learning.courses} courses · {org.activity.openSupportTickets} open tickets
                      </p>
                    </div>
                    <div className="sa-mon__row-side">
                      <CapacityBar org={org} />
                      <ExpiryLabel subscription={org.subscription} />
                      {org.alerts?.length > 0 && (
                        <span className="sa-mon__alerts">{org.alerts.length} alert{org.alerts.length === 1 ? '' : 's'}</span>
                      )}
                      <span className="sa-mon__muted">{formatDate(org.createdAt)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
