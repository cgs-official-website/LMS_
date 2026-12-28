import { useState } from 'react'
import OrganisationExportButton from '../components/OrganisationExportButton'
function OrganisationActivityLog() {
  const [activeFilter, setActiveFilter] = useState('All')
const [searchTerm, setSearchTerm] = useState('')
const activities = [
  {
    title: 'Organisation profile updated',
    category: 'Settings',
    date: '21 Dec 2026, 09:30 AM',
    performedBy: 'Organisation Admin',
    icon: '⚙️',
  },
  {
    title: 'New student invitation prepared',
    category: 'Invitations',
    date: '20 Dec 2026, 02:15 PM',
    performedBy: 'Organisation Admin',
    icon: '🎓',
  },
  {
    title: 'Course information reviewed',
    category: 'Academics',
    date: '19 Dec 2026, 11:00 AM',
    performedBy: 'Organisation Admin',
    icon: '📚',
  },
  {
    title: 'Subscription details viewed',
    category: 'Subscription',
    date: '18 Dec 2026, 04:45 PM',
    performedBy: 'Organisation Admin',
    icon: '💳',
  },
  {
    title: 'Reports section accessed',
    category: 'Reports',
    date: '17 Dec 2026, 10:20 AM',
    performedBy: 'Organisation Admin',
    icon: '📊',
  },
]
    const filteredActivities = activities.filter((activity) => {
      const matchesCategory =
        activeFilter === 'All' || activity.category === activeFilter
    
      const matchesSearch =
        activity.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        activity.category.toLowerCase().includes(searchTerm.toLowerCase())
    
      return matchesCategory && matchesSearch
    })
  
    return (
      <div className="org-dashboard">
        <div className="org-dashboard-heading org-reports-heading">
  <div>
    <p className="org-login-label">ACTIVITY TRACKING</p>
    <h1>Organisation Activity Log</h1>
    <p>View organisation administration activities.</p>
  </div>

  <OrganisationExportButton
  data={filteredActivities}
  fileName="organisation-activity-log"
/>
</div>
  
        <div className="org-user-management-card">
          <h2>Recent Activities</h2>
          <p>
            Sample entries for dashboard demonstration.
            Actual activity records require backend integration.
          </p>
        </div>
        <div className="org-activity-summary-grid">
  <div className="org-activity-summary-card">
    <span>📋</span>
    <h3>Total Activities</h3>
    <h2>{activities.length}</h2>
  </div>

  <div className="org-activity-summary-card">
    <span>⚙️</span>
    <h3>Settings Updates</h3>
    <h2>{activities.filter((activity) => activity.category === 'Settings').length}</h2>
  </div>

  <div className="org-activity-summary-card">
    <span>🎓</span>
    <h3>Invitation Activities</h3>
    <h2>{activities.filter((activity) => activity.category === 'Invitations').length}</h2>
  </div>

  <div className="org-activity-summary-card">
    <span>📚</span>
    <h3>Academic Activities</h3>
    <h2>{activities.filter((activity) => activity.category === 'Academics').length}</h2>
  </div>
</div>
        <div className="org-activity-filters">
  <h2>Filter Activities</h2>
  <div className="org-activity-search">
  <input
    type="text"
    placeholder="Search activities..."
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
  />

  {searchTerm && (
    <button
      type="button"
      onClick={() => setSearchTerm('')}
    >
      Clear
    </button>
  )}
</div>

<div className="org-activity-filter-list">
  {['All', 'Settings', 'Invitations', 'Academics', 'Subscription', 'Reports'].map((category) => (
    <button
      type="button"
      key={category}
      className={activeFilter === category ? 'active' : ''}
      onClick={() => setActiveFilter(category)}
    >
      {category}
    </button>
  ))}
</div>
<button
  type="button"
  className="org-activity-reset-btn"
  onClick={() => {
    setActiveFilter('All')
    setSearchTerm('')
  }}
>
  ↺ Reset All Filters
</button>

<p>Use the category buttons or search field to narrow the activity list.</p>
</div>
<div className="org-activity-results-count">
  Showing {filteredActivities.length} of {activities.length} activities
</div>
  
<div className="org-activity-timeline">
{filteredActivities.length > 0 ? (
  filteredActivities.map((activity) => (
    <div className="org-timeline-item" key={activity.title}>
      <div className="org-timeline-icon">
        {activity.icon}
      </div>

      <div className="org-timeline-content">
        <h3>{activity.title}</h3>
        <span className="org-activity-category">
          {activity.category}
        </span>
        <p>{activity.date}</p>
<span className="org-activity-performed-by">
  Performed by: {activity.performedBy}
</span>
      </div>
    </div>
  ))
) : (
  <div className="org-user-history-empty">
    <span>🔍</span>
    <h3>No Activities Found</h3>
    <p>Try another search term or activity category.</p>
  </div>
)}
</div>

<div className="org-user-activity-history">
  <h2>👤 User-wise Activity History</h2>
  <p>
    Review activities performed by individual organisation members.
  </p>

  <div className="org-user-history-empty">
    <span>📋</span>
    <h3>No User Activity Records</h3>
    <p>
      Individual user activity details will appear after backend integration.
    </p>
  </div>
</div>

</div>
)
}

export default OrganisationActivityLog