import { useEffect, useMemo, useState } from 'react'
import { PageHeader, StatCard, Toast } from '../components/UI.jsx'
import { apiDownload, apiRequest } from '../../services/api.js'

const categories = {
  Users: (totals) => [
    { label: 'Total users', value: totals.users },
    { label: 'Active users', value: totals.activeUsers },
    { label: 'Instructors', value: totals.instructors },
  ],
  Organisations: (totals) => [
    { label: 'Total organisations', value: totals.organisations },
    { label: 'Active organisations', value: totals.activeOrganisations },
    { label: 'Active subscriptions', value: totals.activeSubscriptions },
  ],
  Courses: (totals) => [
    { label: 'Total courses', value: totals.courses },
    { label: 'Published courses', value: totals.publishedCourses },
  ],
  Revenue: (totals) => [
    { label: 'Verified payment total', value: Number(totals.successfulPaymentAmount || 0) },
    { label: 'Successful payments', value: totals.successfulPayments },
    { label: 'Pending payments', value: totals.pendingPayments },
  ],
}

export default function AnalyticsPage() {
  const [category, setCategory] = useState('Users')
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [toast, setToast] = useState('')

  async function loadSummary() {
    try {
      setLoading(true)
      setError('')
      setSummary(await apiRequest('/super-admin/reports/summary'))
    } catch (requestError) {
      setError(requestError.message || 'Unable to load reports')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadSummary() }, [])

  const chart = useMemo(() => {
    const values = categories[category](summary?.totals || {})
    return {
      title: `${category} summary`,
      values: values.map(({ label, value }) => ({ label, value: Number(value) || 0 })),
    }
  }, [category, summary])
  const maxValue = Math.max(1, ...chart.values.map((item) => item.value))

  async function exportReport() {
    try {
      setExporting(true)
      const { blob, fileName } = await apiDownload(
        `/super-admin/reports/export.csv?type=${category === 'Revenue' ? 'payments' : category.toLowerCase()}`,
        `nexora-${category.toLowerCase()}-report.csv`,
      )
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setToast(`${category} database report exported`)
    } catch (requestError) {
      setError(requestError.message || 'Unable to export report')
    } finally {
      setExporting(false)
    }
  }

  const totals = summary?.totals || {}

  return (
    <div className="sa-dashboard">
      <PageHeader
        eyebrow="DATABASE REPORTING"
        title="Reports & Analytics"
        description="Review current platform totals and export records from PostgreSQL."
        status={loading ? 'Loading' : error ? 'Connection Error' : 'Live Data'}
        action={<button type="button" className="sa-primary-button" onClick={exportReport} disabled={loading || exporting}>{exporting ? 'Exporting...' : '↓ Export CSV'}</button>}
      />
      {error && <p className="sa-form-error" role="alert">{error}</p>}
      <section className="sa-metrics sa-metrics--preview">
        <StatCard label="Active User Accounts" value={loading ? '...' : totals.activeUsers ?? '--'} note="All active accounts" />
        <StatCard label="Organisations" value={loading ? '...' : totals.organisations ?? '--'} note="Database records" />
        <StatCard label="Published Courses" value={loading ? '...' : totals.publishedCourses ?? '--'} note="Approved courses" />
        <StatCard label="Verified Revenue" value={loading ? '...' : `₹${Number(totals.successfulPaymentAmount || 0).toLocaleString('en-IN')}`} note="Successful payment records only" />
      </section>

      <div className="sa-report-categories" aria-label="Report category">
        {Object.keys(categories).map((item) => (
          <button type="button" key={item} className={category === item ? 'sa-report-category sa-report-category--active' : 'sa-report-category'} onClick={() => setCategory(item)}>
            {item}
          </button>
        ))}
      </div>

      <section className="sa-dashboard-section sa-analytics-chart-section">
        <div className="sa-section-heading">
          <div><p className="sa-eyebrow">{category.toUpperCase()} REPORT</p><h2>{chart.title}</h2></div>
          <span className="sa-preview-label">Live totals</span>
        </div>
        {loading ? <p>Loading report data...</p> : (
          <div className="sa-analytics-chart" role="img" aria-label={`${chart.title} database totals`}>
            {chart.values.map((item) => (
              <div className="sa-analytics-column" key={item.label}>
                <strong>{category === 'Revenue' && item.label === 'Verified payment total' ? `₹${item.value.toLocaleString('en-IN')}` : item.value.toLocaleString('en-IN')}</strong>
                <div className="sa-analytics-bar-track">
                  <div className="sa-analytics-bar" style={{ height: `${Math.max(4, (item.value / maxValue) * 100)}%` }} />
                </div>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="sa-dashboard-section sa-data-section">
        <div className="sa-section-heading"><div><p className="sa-eyebrow">ADMINISTRATION</p><h2>Recent administrative activity</h2></div></div>
        {summary?.recentActivity?.length ? (
          <div className="sa-activity-list">
            {summary.recentActivity.map((item) => (
              <div className="sa-activity-item" key={item.id}>
                <span className="sa-activity-dot" />
                <div><strong>{item.action}</strong><p>{item.resourceType} · {new Date(item.createdAt).toLocaleString()}</p></div>
              </div>
            ))}
          </div>
        ) : !loading && <p>No administrative activity recorded yet.</p>}
      </section>
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
