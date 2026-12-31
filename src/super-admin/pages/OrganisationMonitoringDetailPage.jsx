import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiRequest } from '../../services/api.js'

const TABS = [
  ['overview', 'Overview'],
  ['profile', 'Organisation Profile'],
  ['subscription', 'Subscription & Payments'],
  ['users', 'Users & Participation'],
  ['capacity', 'Storage & Capacity'],
  ['learning', 'Learning Activity'],
  ['platform', 'Platform Activity'],
  ['security', 'Security & Audit'],
  ['alerts', 'Alerts & Insights'],
  ['history', 'Reports & History'],
]

const HEALTH_META = {
  healthy: { label: 'Healthy', className: 'sa-status-badge--active' },
  warning: { label: 'Warning', className: 'sa-status-badge--pending' },
  critical: { label: 'Critical', className: 'sa-status-badge--failed' },
  information: { label: 'Info', className: 'sa-status-badge--on-leave' },
}

const SEVERITY_META = {
  critical: 'sa-status-badge--failed',
  warning: 'sa-status-badge--pending',
  information: 'sa-status-badge--on-leave',
}

function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`
}

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatDateTime(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

function pct(value) {
  if (value === null || value === undefined) return null
  return Math.min(100, Math.round(value * 100))
}

function StatCard({ label, value, note }) {
  return (
    <article className="sa-metric-card">
      <div className="sa-metric-card-label"><span>{label}</span></div>
      <h2>{value}</h2>
      {note && <span>{note}</span>}
    </article>
  )
}

function Bar({ ratio, tone }) {
  const value = pct(ratio)
  if (value === null) return <span className="sa-mon__muted">Not allocated</span>
  const cls = tone || (value >= 100 ? 'sa-mon__bar--critical' : value >= 80 ? 'sa-mon__bar--warning' : '')
  return (
    <div className="sa-mon__capacity">
      <div className="sa-mon__bar"><span className={cls} style={{ width: `${Math.min(100, value)}%` }} /></div>
      <small>{value}% used</small>
    </div>
  )
}

function MiniBars({ data, labelKey, valueKey }) {
  if (!data?.length) return <p className="sa-mon__empty">No historical data recorded yet.</p>
  const max = Math.max(...data.map((d) => d[valueKey]), 1)
  return (
    <div className="sa-mini-chart" aria-label={labelKey}>
      {data.map((d) => (
        <div key={d[labelKey]} title={`${d[labelKey]}: ${d[valueKey]}`}>
          <span style={{ height: `${Math.max(4, Math.round((d[valueKey] / max) * 100))}%` }} />
          <small>{String(d[labelKey]).slice(5)}</small>
        </div>
      ))}
    </div>
  )
}

function AlertsList({ alerts }) {
  if (!alerts?.length) {
    return <p className="sa-mon__empty">No active alerts — this organisation looks healthy.</p>
  }
  return (
    <ul className="sa-mon__alerts-list">
      {alerts.map((alert, index) => (
        <li key={index} className="sa-mon__alert">
          <span className={`sa-status-badge ${SEVERITY_META[alert.severity] || ''}`}>{alert.severity}</span>
          <div>
            <strong>{alert.message}</strong>
            {alert.recommendation && <p>{alert.recommendation}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function OrganisationMonitoringDetailPage() {
  const { orgId } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    apiRequest(`/super-admin/organisations-monitoring/${orgId}`)
      .then((result) => { if (!cancelled) setData(result) })
      .catch((err) => { if (!cancelled) setError(err.message || 'Unable to load organisation monitoring data') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [orgId])

  const org = data?.organisation
  const sub = data?.subscription
  const healthMeta = HEALTH_META[data?.health] || HEALTH_META.information

  function buildCsvReport() {
    if (!data) return ''
    const rows = [
      ['Organisation Monitoring Report'],
      ['Generated', new Date().toISOString()],
      [],
      ['Organisation', org?.name || ''],
      ['Status', org?.status || ''],
      ['Health', data.health || ''],
      ['Created', org?.createdAt || ''],
      [],
      ['Subscription', sub?.hasSubscription ? sub.planName : 'None'],
      ['Subscription status', sub?.status || ''],
      ['Starts', sub?.startsAt || ''],
      ['Ends', sub?.endsAt || ''],
      ['Seats allocated', sub?.seatsAllocated ?? ''],
      ['Storage limit GB', sub?.storageLimitGb ?? ''],
      [],
      ['Students', data.users?.byRole?.STUDENT ?? 0],
      ['Teachers', data.users?.byRole?.TEACHER ?? 0],
      ['Org admins', data.users?.byRole?.ORGANISATION_ADMIN ?? 0],
      ['Total members', data.users?.total ?? 0],
      [],
      ['Courses', data.learning?.courses?.length ?? 0],
      ['Course purchases', data.learning?.coursePurchases?.total ?? 0],
      ['Assessment attempts', data.learning?.assessments?.total ?? 0],
      ['Open support tickets', data.activity?.openSupportTickets ?? 0],
      ['Audit events (30d)', data.activity?.auditEventsLast30Days ?? 0],
      [],
      ['Alerts'],
      ...(data.alerts || []).map((a) => [`${a.severity}: ${a.message}`]),
    ]
    return rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
  }

  function downloadReport() {
    const blob = new Blob([buildCsvReport()], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `organisation-monitoring-${orgId}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <div className="sa-dashboard"><p>Loading organisation monitoring…</p></div>
  if (error) return <div className="sa-dashboard"><p role="alert">{error}</p><Link className="sa-secondary-button" to="/super-admin/organisations/monitoring">Back to Monitoring Centre</Link></div>
  if (!data) return null

  return (
    <div className="sa-dashboard">
      <div className="sa-page-heading">
        <div>
          <p className="sa-eyebrow">ORGANISATION MONITORING</p>
          <h1>{org.name}</h1>
          <p>
            {org.type} · Registered {formatDate(org.createdAt)}
            {' · '}<span className={`sa-status-badge ${healthMeta.className}`}>{healthMeta.label}</span>
          </p>
        </div>
        <div className="sa-page-heading-actions">
          <button className="sa-secondary-button" type="button" onClick={downloadReport}>Export CSV report</button>
          <Link className="sa-secondary-button" to="/super-admin/organisations/monitoring">← Monitoring Centre</Link>
          <Link className="sa-secondary-button" to="/super-admin/organisations">← Organisations</Link>
        </div>
      </div>

      <div className="sa-tabs" role="tablist">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? 'sa-tab sa-tab--active' : 'sa-tab'}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <section className="sa-metrics">
            <StatCard label="Organisation Status" value={org.status} note={`Created ${formatDate(org.createdAt)}`} />
            <StatCard label="Health" value={healthMeta.label} note={`${data.alerts.length} active alert${data.alerts.length === 1 ? '' : 's'}`} />
            <StatCard label="Students" value={data.users.byRole.STUDENT} note={`${data.capacity.allocated ?? '—'} capacity allocated`} />
            <StatCard label="Subscription" value={sub?.hasSubscription ? sub.status : 'None'} note={sub?.hasSubscription ? `${sub.planName} · ends ${formatDate(sub.endsAt)}` : 'No subscription record'} />
            <StatCard label="Courses" value={data.learning.courses.length} note={`${data.learning.coursePurchases.succeeded} successful purchases`} />
            <StatCard label="Open Tickets" value={data.activity.openSupportTickets} note={`${data.activity.auditEventsLast30Days} audit events (30d)`} />
          </section>
          <section className="sa-dashboard-section">
            <div className="sa-section-heading"><h2>Alerts & Insights</h2></div>
            <AlertsList alerts={data.alerts} />
          </section>
        </>
      )}

      {tab === 'profile' && (
        <section className="sa-dashboard-section">
          <div className="sa-section-heading"><h2>Organisation Profile</h2></div>
          <dl className="sa-mon__details">
            <div><dt>Name</dt><dd>{org.name}</dd></div>
            <div><dt>Type</dt><dd>{org.type}</dd></div>
            <div><dt>Email</dt><dd>{org.email}</dd></div>
            <div><dt>Phone</dt><dd>{org.phone || '—'}</dd></div>
            <div><dt>Registration no.</dt><dd>{org.registrationNumber || '—'}</dd></div>
            <div><dt>Address</dt><dd>{org.address || '—'}</dd></div>
            <div><dt>Status</dt><dd>{org.status}</dd></div>
            <div><dt>Enabled panels</dt><dd>{(org.enabledPanels || []).join(', ') || '—'}</dd></div>
            <div><dt>Created</dt><dd>{formatDateTime(org.createdAt)}</dd></div>
            <div><dt>Last updated</dt><dd>{formatDateTime(org.updatedAt)}</dd></div>
          </dl>
          <h3 className="sa-mon__subhead">Organisation Admins</h3>
          {org.admins?.length ? (
            <ul className="sa-mon__simple-list">
              {org.admins.map((admin) => (
                <li key={admin.id || admin.email}><strong>{admin.name}</strong> · {admin.email}{admin.isActive === false ? ' (inactive)' : ''}</li>
              ))}
            </ul>
          ) : (
            <p className="sa-mon__empty">No organisation admin membership found.</p>
          )}
        </section>
      )}

      {tab === 'subscription' && (
        <>
          <section className="sa-metrics">
            <StatCard label="Plan" value={sub?.planName || 'None'} note={sub?.hasSubscription ? `Status: ${sub.status}` : 'No subscription'} />
            <StatCard label="Billing" value={sub?.price != null ? formatINR(sub.price) : 'Custom quote'} note={sub?.billingPeriod ? `per ${String(sub.billingPeriod).toLowerCase()}` : ''} />
            <StatCard label="Period" value={sub?.hasSubscription ? `${formatDate(sub.startsAt)} → ${formatDate(sub.endsAt)}` : '—'} note={sub?.daysToExpiry != null ? `${sub.daysToExpiry} days to expiry` : ''} />
            <StatCard label="Seats" value={sub?.seatsAllocated ?? '—'} note={sub?.planMaxSeats != null ? `Plan allows ${sub.planMaxSeats}` : 'Plan capacity not set'} />
          </section>
          <section className="sa-dashboard-section">
            <div className="sa-section-heading"><h2>Subscription Payments</h2></div>
            {sub?.hasSubscription ? (
              <div className="sa-table-wrapper">
                <table className="sa-table">
                  <thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Status</th><th>Reference</th></tr></thead>
                  <tbody>
                    {(sub.payments || []).map((payment) => (
                      <tr key={payment.id}>
                        <td>{formatDateTime(payment.createdAt)}</td>
                        <td>{payment.type}</td>
                        <td>{formatINR(payment.amount)}</td>
                        <td><span className={`sa-status-badge ${payment.status === 'SUCCEEDED' ? 'sa-status-badge--successful' : payment.status === 'FAILED' ? 'sa-status-badge--failed' : 'sa-status-badge--pending'}`}>{payment.status}</span></td>
                        <td>{payment.invoiceReference || '—'}</td>
                      </tr>
                    ))}
                    {!(sub.payments || []).length && <tr><td colSpan="5">No subscription payments recorded.</td></tr>}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="sa-mon__empty">No subscription or payments on record.</p>
            )}
            {sub?.pendingPlanName && <p className="sa-mon__note">Pending plan change: <strong>{sub.pendingPlanName}</strong> (applies at renewal).</p>}
            {sub?.includedCourses?.length > 0 && (
              <p className="sa-mon__note">Plan includes courses: {sub.includedCourses.map((c) => c.title).join(', ')}</p>
            )}
          </section>
          <section className="sa-dashboard-section">
            <div className="sa-section-heading"><h2>Subscription History</h2></div>
            {(sub?.history || []).length ? (
              <ul className="sa-mon__simple-list">
                {sub.history.map((h) => (
                  <li key={h.id}>
                    <strong>{h.status}</strong> · {formatDateTime(h.createdAt)}
                    {h.changedBy ? ` · by ${h.changedBy}` : ''}
                    {h.note ? ` — ${h.note}` : ''}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="sa-mon__empty">No subscription status history recorded.</p>
            )}
          </section>
        </>
      )}

      {tab === 'users' && (
        <>
          <section className="sa-metrics">
            <StatCard label="Total Members" value={data.users.total} note={`${data.users.active} active`} />
            <StatCard label="Students" value={data.users.byRole.STUDENT} note="organisation role" />
            <StatCard label="Teachers" value={data.users.byRole.TEACHER} note="organisation role" />
            <StatCard label="Org Admins" value={data.users.byRole.ORGANISATION_ADMIN} note="panel administrators" />
          </section>
          <section className="sa-dashboard-section">
            <div className="sa-section-heading"><h2>Membership Growth (last 6 months)</h2></div>
            <MiniBars data={data.users.monthlyGrowth} labelKey="month" valueKey="members" />
            <p className="sa-mon__note">Independent learners and instructors are not counted unless they hold an organisation membership.</p>
          </section>
          <section className="sa-dashboard-section">
            <div className="sa-section-heading"><h2>Members</h2></div>
            <div className="sa-table-wrapper">
              <table className="sa-table">
                <thead><tr><th>Name</th><th>Email</th><th>Roles</th><th>Status</th><th>Joined</th></tr></thead>
                <tbody>
                  {data.users.members.map((member) => (
                    <tr key={member.id}>
                      <td>{member.name}{member.isActive === false ? ' (inactive)' : ''}</td>
                      <td>{member.email}</td>
                      <td>{member.roles.join(', ') || '—'}</td>
                      <td>{member.status}</td>
                      <td>{formatDate(member.joinedAt)}</td>
                    </tr>
                  ))}
                  {!data.users.members.length && <tr><td colSpan="5">No members recorded.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {tab === 'capacity' && (
        <>
          <section className="sa-dashboard-section">
            <div className="sa-section-heading"><h2>Student Capacity</h2></div>
            <div className="sa-mon__capacity-block">
              <Bar ratio={data.capacity.usageRatio} />
              <p>
                <strong>{data.capacity.students}</strong> students enrolled against{' '}
                <strong>{data.capacity.allocated ?? 'unallocated'}</strong> allocated seats
                {data.capacity.remaining !== null && ` · ${data.capacity.remaining.toLocaleString('en-IN')} remaining`}.
              </p>
            </div>
          </section>
          <section className="sa-dashboard-section">
            <div className="sa-section-heading"><h2>Storage</h2></div>
            <p className="sa-mon__note">{data.capacity.storageNote}</p>
            <dl className="sa-mon__details">
              <div><dt>Plan storage limit</dt><dd>{data.capacity.storageLimitGb != null ? `${data.capacity.storageLimitGb} GB` : 'Custom / not set'}</dd></div>
              <div><dt>Storage used</dt><dd>Not metered</dd></div>
            </dl>
          </section>
        </>
      )}

      {tab === 'learning' && (
        <>
          <section className="sa-metrics">
            <StatCard label="Courses" value={data.learning.courses.length} note="organisation-linked" />
            <StatCard label="Purchases" value={data.learning.coursePurchases.total} note={`${data.learning.coursePurchases.succeeded} succeeded · ${formatINR(data.learning.coursePurchases.revenue)} revenue`} />
            <StatCard label="Assessment Attempts" value={data.learning.assessments.total} note={`${data.learning.assessments.submitted} submitted`} />
            <StatCard label="Avg Score" value={data.learning.assessments.avgScore ?? '—'} note={`${data.learning.assessments.graded} graded`} />
          </section>
          <section className="sa-dashboard-section">
            <div className="sa-section-heading"><h2>Courses</h2></div>
            <div className="sa-table-wrapper">
              <table className="sa-table">
                <thead><tr><th>Title</th><th>Status</th><th>Category</th><th>Purchases</th><th>Content</th><th>Assessments</th><th>Created</th></tr></thead>
                <tbody>
                  {data.learning.courses.map((course) => (
                    <tr key={course.id}>
                      <td>{course.title}</td>
                      <td>{course.status}</td>
                      <td>{course.category || '—'}</td>
                      <td>{course.purchases}</td>
                      <td>{course.contents}</td>
                      <td>{course.assessments}</td>
                      <td>{formatDate(course.createdAt)}</td>
                    </tr>
                  ))}
                  {!data.learning.courses.length && <tr><td colSpan="7">No courses linked to this organisation.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
          <section className="sa-dashboard-section">
            <div className="sa-section-heading"><h2>Recent Assessment Activity</h2></div>
            {data.learning.assessments.recent.length ? (
              <ul className="sa-mon__simple-list">
                {data.learning.assessments.recent.map((attempt, index) => (
                  <li key={index}>
                    <strong>{attempt.assessment || 'Assessment'}</strong> · {attempt.status}
                    {attempt.score !== null ? ` · score ${attempt.score}` : ''} · {formatDateTime(attempt.submittedAt)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="sa-mon__empty">No assessment attempts recorded.</p>
            )}
          </section>
        </>
      )}

      {tab === 'platform' && (
        <section className="sa-dashboard-section">
          <div className="sa-section-heading"><h2>Platform Activity</h2></div>
          <p className="sa-mon__note">{data.activity.note}</p>
          <dl className="sa-mon__details">
            <div><dt>Audit events (30d)</dt><dd>{data.activity.auditEventsLast30Days}</dd></div>
            <div><dt>Open support tickets</dt><dd>{data.activity.openSupportTickets}</dd></div>
            <div><dt>Total support tickets</dt><dd>{data.activity.supportTickets.length}</dd></div>
          </dl>
          {data.activity.supportTickets.length > 0 && (
            <div className="sa-table-wrapper">
              <table className="sa-table">
                <thead><tr><th>Ticket</th><th>Subject</th><th>Status</th><th>Priority</th><th>Created</th></tr></thead>
                <tbody>
                  {data.activity.supportTickets.map((ticket) => (
                    <tr key={ticket.id}>
                      <td>{ticket.ticketNumber}</td>
                      <td>{ticket.subject}</td>
                      <td>{ticket.status}</td>
                      <td>{ticket.priority}</td>
                      <td>{formatDate(ticket.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'security' && (
        <section className="sa-dashboard-section">
          <div className="sa-section-heading"><h2>Security & Audit History</h2></div>
          {data.activity.auditEvents.length ? (
            <div className="sa-table-wrapper">
              <table className="sa-table">
                <thead><tr><th>When</th><th>Action</th><th>Actor</th><th>Target</th><th>Resource</th></tr></thead>
                <tbody>
                  {data.activity.auditEvents.map((log) => (
                    <tr key={log.id}>
                      <td>{formatDateTime(log.createdAt)}</td>
                      <td>{log.action}</td>
                      <td>{log.actor}</td>
                      <td>{log.targetUser || '—'}</td>
                      <td>{log.resourceType}{log.resourceId ? ` · ${String(log.resourceId).slice(0, 8)}` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="sa-mon__empty">No audit events recorded for this organisation.</p>
          )}
        </section>
      )}

      {tab === 'alerts' && (
        <section className="sa-dashboard-section">
          <div className="sa-section-heading"><h2>Alerts & Insights</h2></div>
          <AlertsList alerts={data.alerts} />
          <p className="sa-mon__note">
            Alerts are generated by rule-based checks on live data (capacity, subscription expiry,
            payment status, pending reviews). Monitoring is read-only — it never changes plans,
            suspends organisations or disables panels automatically.
          </p>
        </section>
      )}

      {tab === 'history' && (
        <>
          <section className="sa-dashboard-section">
            <div className="sa-section-heading">
              <h2>Organisation Applications</h2>
            </div>
            {data.activity.applications?.length ? (
              <ul className="sa-mon__simple-list">
                {data.activity.applications.map((app) => (
                  <li key={app.id}>
                    <strong>{app.status}</strong> · submitted {formatDate(app.createdAt)}
                    {app.reviewedAt ? ` · reviewed ${formatDate(app.reviewedAt)}` : ''}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="sa-mon__empty">No application records linked.</p>
            )}
          </section>
          <section className="sa-dashboard-section">
            <div className="sa-section-heading"><h2>Reports</h2></div>
            <p className="sa-mon__note">
              Use <strong>Export CSV report</strong> above to download a summary of this
              organisation's subscription, capacity, users, learning and alert data.
            </p>
            <p className="sa-mon__note">
              Historical storage and login-activity charts are not shown because per-organisation
              storage metering and login timestamps are not currently recorded. Membership growth
              (Users tab) uses real join dates.
            </p>
          </section>
        </>
      )}
    </div>
  )
}
