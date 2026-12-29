
import { useEffect, useState } from 'react'
import { apiRequest } from '../../services/api.js'
import { StatCard } from '../components/UI.jsx'

function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true)
        setError('')
        const data = await apiRequest('/dashboard/stats')
        setStats(data)
      } catch (err) {
        setError(err.message || 'Unable to load dashboard')
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [])

  const metrics = [
    {
      label: 'Total Users',
      value: stats?.totalUsers ?? '--',
      note: `${stats?.activeUsers ?? '--'} active users`,
      live: true,
    },
    {
      label: 'Total Organisations',
      value: stats?.totalOrganisations ?? '--',
      note: `${stats?.activeOrganisations ?? '--'} active organisations`,
      live: true,
    },
    {
      label: 'Active Users',
      value: stats?.activeUsers ?? '--',
      note: 'Live dashboard data',
      live: true,
    },
    {
      label: 'Active Organisations',
      value: stats?.activeOrganisations ?? '--',
      note: 'Live dashboard data',
      live: true,
    },
    { label: 'Total Courses', value: stats?.totalCourses ?? '--', note: 'Database-backed records', live: true },
    { label: 'Published Courses', value: stats?.activeCourses ?? '--', note: 'Database-backed records', live: true },
    { label: 'Active Subscriptions', value: stats?.activeSubscriptions ?? '--', note: 'Currently valid organisation plans', live: true },
    { label: 'Verified Payments', value: stats?.totalRevenue ? `₹${Number(stats.totalRevenue).toLocaleString('en-IN')}` : '--', note: 'All successful payments; instructor share is tracked per course', live: true },
  ]

  return (
    <div className="sa-dashboard">
      <div className="sa-page-heading">
        <div>
          <p className="sa-eyebrow">OVERVIEW</p>
          <h1>Dashboard</h1>
          <p>Welcome to your NEXORA platform control center.</p>
        </div>
        <span className="sa-status">
          {loading ? 'Loading...' : error ? 'Connection Error' : 'Live Data'}
        </span>
      </div>

      {error && <p role="alert">{error}</p>}

      <section className="sa-metrics">
        {metrics.map((metric) => (
          <StatCard
            key={metric.label}
            label={metric.label}
            value={loading && metric.live ? '...' : metric.value}
            note={loading && metric.live ? 'Fetching data...' : metric.note}
            live={metric.live}
          />
        ))}
      </section>

      <section className="sa-dashboard-grid">
        <article className="sa-dashboard-section sa-activity-card">
          <div className="sa-section-heading">
            <div>
              <p className="sa-eyebrow">LIVE ACTIVITY</p>
              <h2>Recent Platform Activity</h2>
            </div>
          </div>
          {loading ? (
            <p>Loading recent activity...</p>
          ) : error ? (
            <p>Activity could not be loaded.</p>
          ) : stats?.recentActivity?.length ? (
            <div className="sa-activity-list">
              {stats.recentActivity.map((activity) => (
                <div className="sa-activity-item" key={activity.id}>
                  <span className="sa-activity-dot" />
                  <div>
                    <strong>{activity.action}</strong>
                    <p>{activity.resourceType} · {new Date(activity.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p>No recent platform activity recorded yet.</p>
          )}
        </article>

        <article className="sa-dashboard-section sa-growth-card">
          <div className="sa-section-heading">
            <div>
              <p className="sa-eyebrow">REPORTING</p>
              <h2>Platform Growth</h2>
            </div>
            <span className="sa-preview-label">Use Reports & Analytics</span>
          </div>
          <p>Growth and revenue views are calculated from persisted users, organisations, courses, subscriptions and verified payment records.</p>
        </article>
      </section>
    </div>
  )
}

export default DashboardPage
