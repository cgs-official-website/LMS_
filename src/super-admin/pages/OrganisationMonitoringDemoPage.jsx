import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import DEMO_ORGANISATIONS from '../data/demoOrganisations.js'

const PAGE_SIZE = 10

const HEALTH_META = {
  healthy: { label: 'Healthy', className: 'sa-status-badge--active' },
  warning: { label: 'Warning', className: 'sa-status-badge--pending' },
  critical: { label: 'Critical', className: 'sa-status-badge--failed' },
  information: { label: 'Info', className: 'sa-status-badge--on-leave' },
}

const ORG_STATUS_META = {
  ACTIVE: { label: 'Active', className: 'sa-status-badge--active' },
  PENDING: { label: 'Pending', className: 'sa-status-badge--pending' },
  SUSPENDED: { label: 'Suspended', className: 'sa-status-badge--failed' },
  INACTIVE: { label: 'Inactive', className: 'sa-status-badge--inactive' },
}

const SUB_STATUS_META = {
  ACTIVE: { label: 'Active', className: 'sa-status-badge--active' },
  EXPIRED: { label: 'Expired', className: 'sa-status-badge--expired' },
  PENDING: { label: 'Pending', className: 'sa-status-badge--pending' },
  SUSPENDED: { label: 'Suspended', className: 'sa-status-badge--failed' },
  CANCELLED: { label: 'Cancelled', className: 'sa-status-badge--inactive' },
}

function Badge({ meta }) {
  return <span className={`sa-status-badge ${meta.className}`}>{meta.label}</span>
}

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function expiryLabel(org) {
  const sub = org.subscription
  if (!sub?.hasSubscription) return '—'
  if (sub.expired) return 'Expired'
  if (sub.daysToExpiry === null || sub.daysToExpiry === undefined) return '—'
  return `${formatDate(sub.endsAt)} (${sub.daysToExpiry}d)`
}

function storageLabel(org) {
  const { storageLimitGb, storageUsedGb } = org.capacity
  if (storageLimitGb == null) return 'Custom'
  const pctUsed = Math.round((storageUsedGb / storageLimitGb) * 100)
  return `${storageUsedGb} / ${storageLimitGb} GB · ${pctUsed}%`
}

function capacityLabel(org) {
  const { students, allocated, usageRatio } = org.capacity
  if (!allocated) return `${students} students`
  return `${students} / ${allocated.toLocaleString('en-IN')} · ${Math.round((usageRatio || 0) * 100)}%`
}

const SORTERS = {
  name: (a, b) => a.name.localeCompare(b.name),
  status: (a, b) => a.status.localeCompare(b.status),
  health: (a, b) => ({ critical: 0, warning: 1, information: 2, healthy: 3 })[a.health] - ({ critical: 0, warning: 1, information: 2, healthy: 3 })[b.health],
  students: (a, b) => a.capacity.students - b.capacity.students,
  expiry: (a, b) => new Date(a.subscription?.endsAt || '9999') - new Date(b.subscription?.endsAt || '9999'),
  alerts: (a, b) => b.alerts.length - a.alerts.length,
}

function StatusDonut({ orgs }) {
  const counts = { ACTIVE: 0, PENDING: 0, SUSPENDED: 0, INACTIVE: 0 }
  orgs.forEach((o) => { counts[o.status] = (counts[o.status] || 0) + 1 })
  const total = orgs.length || 1
  const colors = { ACTIVE: 'var(--plum)', PENDING: 'var(--copper)', SUSPENDED: '#9a5d3d', INACTIVE: '#a99aa6' }
  let offset = 0
  const stops = Object.entries(counts).map(([key, value]) => {
    const start = offset
    offset += (value / total) * 100
    return `${colors[key]} ${start}% ${offset}%`
  }).join(', ')
  return (
    <div className="sa-demo__donut-wrap">
      <div className="sa-demo__donut" style={{ background: `conic-gradient(${stops})` }}>
        <div className="sa-demo__donut-hole"><strong>{orgs.length}</strong><span>orgs</span></div>
      </div>
      <ul className="sa-demo__legend">
        {Object.entries(counts).map(([key, value]) => (
          <li key={key}><i style={{ background: colors[key] }} />{ORG_STATUS_META[key]?.label || key} · {value}</li>
        ))}
      </ul>
    </div>
  )
}

function SubscriptionBars({ orgs }) {
  const buckets = { active: 0, expiring: 0, expired: 0, pending: 0, none: 0 }
  orgs.forEach((o) => {
    const s = o.subscription
    if (!s?.hasSubscription) buckets.none += 1
    else if (s.expired || s.status === 'EXPIRED') buckets.expired += 1
    else if (s.expiringSoon) buckets.expiring += 1
    else if (s.status === 'PENDING') buckets.pending += 1
    else buckets.active += 1
  })
  const rows = [
    ['Active', buckets.active, 'var(--plum)'],
    ['Expiring ≤30d', buckets.expiring, 'var(--copper)'],
    ['Expired', buckets.expired, '#9a5d3d'],
    ['Pending', buckets.pending, '#96672d'],
    ['No subscription', buckets.none, '#a99aa6'],
  ]
  const max = Math.max(...rows.map((r) => r[1]), 1)
  return (
    <div className="sa-demo__bars">
      {rows.map(([label, value, color]) => (
        <div className="sa-demo__bar-row" key={label}>
          <span className="sa-demo__bar-label">{label}</span>
          <div className="sa-demo__bar-track"><span style={{ width: `${(value / max) * 100}%`, background: color }} /></div>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  )
}

function CapacityChart({ orgs }) {
  const buckets = [0, 0, 0, 0, 0] // <50, 50-79, 80-99, >=100, unallocated
  orgs.forEach((o) => {
    const r = o.capacity.usageRatio
    if (r === null || r === undefined) buckets[4] += 1
    else if (r >= 1) buckets[3] += 1
    else if (r >= 0.8) buckets[2] += 1
    else if (r >= 0.5) buckets[1] += 1
    else buckets[0] += 1
  })
  const labels = ['<50%', '50–79%', '80–99%', '≥100%', 'Unallocated']
  const colors = ['var(--plum)', '#8d7690', 'var(--copper)', '#9a5d3d', '#c9b8c4']
  const max = Math.max(...buckets, 1)
  return (
    <div className="sa-demo__cap-chart">
      {buckets.map((value, i) => (
        <div className="sa-demo__cap-col" key={labels[i]}>
          <strong>{value}</strong>
          <div className="sa-demo__cap-bar" style={{ height: `${Math.max(6, (value / max) * 120)}px`, background: colors[i] }} />
          <small>{labels[i]}</small>
        </div>
      ))}
    </div>
  )
}

function SortHeader({ k, label, sortKey, sortDir, onSort }) {
  return (
    <th>
      <button type="button" className="sa-demo__sort" onClick={() => onSort(k)}>
        {label}{sortKey === k ? (sortDir === 1 ? ' ↑' : ' ↓') : ''}
      </button>
    </th>
  )
}

export default function OrganisationMonitoringDemoPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [healthFilter, setHealthFilter] = useState('ALL')
  const [sortKey, setSortKey] = useState('health')
  const [sortDir, setSortDir] = useState(1)
  const [page, setPage] = useState(1)

  const orgs = DEMO_ORGANISATIONS

  const summary = useMemo(() => {
    const s = { total: orgs.length, active: 0, pending: 0, suspended: 0, expired: 0, healthy: 0, attention: 0, expiring: 0 }
    orgs.forEach((o) => {
      if (o.status === 'ACTIVE') s.active += 1
      if (o.status === 'PENDING') s.pending += 1
      if (o.status === 'SUSPENDED') s.suspended += 1
      if (o.subscription?.expired) s.expired += 1
      if (o.health === 'healthy') s.healthy += 1
      if (o.health === 'warning' || o.health === 'critical') s.attention += 1
      if (o.subscription?.expiringSoon) s.expiring += 1
    })
    return s
  }, [orgs])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    const list = orgs.filter((o) => {
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false
      if (healthFilter !== 'ALL' && o.health !== healthFilter) return false
      if (term && !`${o.name} ${o.registrationNumber} ${o.email}`.toLowerCase().includes(term)) return false
      return true
    })
    return [...list].sort((a, b) => SORTERS[sortKey](a, b) * sortDir)
  }, [orgs, search, statusFilter, healthFilter, sortKey, sortDir])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  function toggleSort(key) {
    if (sortKey === key) setSortDir((d) => -d)
    else { setSortKey(key); setSortDir(1) }
    setPage(1)
  }

  const cards = [
    { label: 'Total Organisations', value: summary.total, note: 'Demo dataset' },
    { label: 'Active', value: summary.active, note: `${summary.pending} pending · ${summary.suspended} suspended` },
    { label: 'Expired', value: summary.expired, note: 'Subscriptions lapsed' },
    { label: 'Healthy', value: summary.healthy, note: 'No active alerts' },
    { label: 'Needs Attention', value: summary.attention, note: 'Warning or critical' },
    { label: 'Expiring ≤30 days', value: summary.expiring, note: 'Subscription renewals' },
  ]

  return (
    <div className="sa-dashboard">
      <div className="sa-page-heading">
        <div>
          <p className="sa-eyebrow">ORGANISATION MANAGEMENT · DEMO</p>
          <h1>Organisation Monitoring Centre <span className="sa-demo__badge">DEMO DATA</span></h1>
          <p>Preview of the monitoring centre with {orgs.length} fictional organisations. Nothing here is real or stored.</p>
        </div>
        <Link className="sa-secondary-button sa-mon__back" to="/super-admin/organisations">← Organisation Management</Link>
      </div>

      <section className="sa-metrics">
        {cards.map((card) => (
          <article className="sa-metric-card" key={card.label}>
            <div className="sa-metric-card-label"><span>{card.label}</span></div>
            <h2>{card.value}</h2>
            <span>{card.note}</span>
          </article>
        ))}
      </section>

      <section className="sa-dashboard-grid sa-demo__charts">
        <article className="sa-chart-card">
          <div className="sa-chart-card-heading"><h2>Status distribution</h2></div>
          <StatusDonut orgs={orgs} />
        </article>
        <article className="sa-chart-card">
          <div className="sa-chart-card-heading"><h2>Subscription health</h2></div>
          <SubscriptionBars orgs={orgs} />
        </article>
        <article className="sa-chart-card">
          <div className="sa-chart-card-heading"><h2>Student capacity utilisation</h2></div>
          <CapacityChart orgs={orgs} />
        </article>
      </section>

      <section className="sa-dashboard-section">
        <div className="sa-table-heading sa-mon__filters">
          <h2>Organisations <small className="sa-demo__count">{filtered.length} of {orgs.length}</small></h2>
          <div className="sa-mon__filter-group">
            <input type="search" placeholder="Search name, reg. no, email…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} aria-label="Filter by status">
              <option value="ALL">All statuses</option>
              {Object.keys(ORG_STATUS_META).map((s) => <option key={s} value={s}>{ORG_STATUS_META[s].label}</option>)}
            </select>
            <select value={healthFilter} onChange={(e) => { setHealthFilter(e.target.value); setPage(1) }} aria-label="Filter by health">
              <option value="ALL">All health</option>
              {Object.keys(HEALTH_META).map((h) => <option key={h} value={h}>{HEALTH_META[h].label}</option>)}
            </select>
          </div>
        </div>

        <div className="sa-table-wrapper">
          <table className="sa-table sa-demo__table">
            <thead>
              <tr>
                <SortHeader k="name" label="Organisation" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <th>Registration no.</th>
                <SortHeader k="status" label="Status" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <th>Subscription</th>
                <SortHeader k="expiry" label="Expiry" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <SortHeader k="students" label="Students / Capacity" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <th>Storage</th>
                <SortHeader k="health" label="Health" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <SortHeader k="alerts" label="Alerts" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((org) => (
                <tr key={org.id}>
                  <td><strong>{org.name}</strong><br /><small className="sa-mon__muted">{org.type}</small></td>
                  <td>{org.registrationNumber}</td>
                  <td><Badge meta={ORG_STATUS_META[org.status] || { label: org.status, className: '' }} /></td>
                  <td>
                    {org.subscription?.hasSubscription ? (
                      <>
                        {org.subscription.planName}
                        <br /><small className="sa-mon__muted"><Badge meta={SUB_STATUS_META[org.subscription.status] || { label: org.subscription.status, className: '' }} /></small>
                      </>
                    ) : '—'}
                  </td>
                  <td>{expiryLabel(org)}</td>
                  <td>{capacityLabel(org)}</td>
                  <td>{storageLabel(org)}</td>
                  <td><Badge meta={HEALTH_META[org.health]} /></td>
                  <td>{org.alerts.length > 0 ? <span className="sa-mon__alerts">{org.alerts.length}</span> : '0'}</td>
                  <td><Link className="sa-icon-button" to={`/super-admin/organisations/monitoring-demo/${org.id}`}>View</Link></td>
                </tr>
              ))}
              {!pageRows.length && (
                <tr><td colSpan="10" className="sa-mon__empty">No organisations match the current filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="sa-pagination">
          <div>
            <span>Page {safePage} of {pageCount} · {filtered.length} organisations</span>
          </div>
          <div className="sa-pagination__controls">
            <button type="button" className="sa-secondary-button" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>← Prev</button>
            <button type="button" className="sa-secondary-button" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)}>Next →</button>
          </div>
        </div>
      </section>
    </div>
  )
}
