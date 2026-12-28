
function OrganisationAdminDashboard() {
  const user = JSON.parse(localStorage.getItem('nexoraUser') || 'null')

  const overviewCards = [
    { title: 'Total Students / Learners', icon: '🎓' },
    { title: 'Total Teachers / Faculty', icon: '👩‍🏫' },
    { title: 'Total Departments', icon: '🏢' },
    { title: 'Total Classes / Batches', icon: '🏫' },
    { title: 'Total Courses', icon: '📖' },
    { title: 'Pending Invitations', icon: '✉️' },
  ]
  return (
    <div className="org-dashboard">

      {/* Dashboard Heading */}
      <div className="org-dashboard-heading">
        <div>
          <p className="org-login-label">OVERVIEW</p>
          <h1>Dashboard</h1>
          <p>Monitor and manage your organisation.</p>
        </div>
      </div>

      {/* Welcome Section */}
      <div className="org-dashboard-welcome">
        <div>
          <h2>Welcome back, {user?.name || 'Admin'}!</h2>
          <p>
            Here's an overview of your organisation's
            learning workspace.
          </p>
        </div>
        <span className="org-welcome-icon">✦</span>
      </div>

      {/* Summary Cards */}
      <div className="org-overview-grid">
        {overviewCards.map((card) => (
          <div className="org-overview-card" key={card.title}>
            <div className="org-overview-card-top">
              <span>{card.title}</span>
              <span className="org-card-icon">{card.icon}</span>
            </div>
            <h2>—</h2>
            <p>Awaiting database integration</p>
          </div>
        ))}
      </div>

      {/* Main Dashboard Sections */}
      <div className="org-dashboard-grid">

        <div className="org-dashboard-section">
          <h2>Learning Activity</h2>
          <p>
            Student enrolments, course participation and
            learning progress will appear here.
          </p>
          <div className="org-empty-state">
            <span>📊</span>
            <p>Analytics will be available after backend integration.</p>
          </div>
        </div>

        <div className="org-dashboard-section">
          <h2>Subscription Overview</h2>
          <p>Manage your organisation's subscription.</p>
          <div className="org-subscription-status">
            <span>Current Plan</span>
            <strong>Awaiting integration</strong>
          </div>
          <div className="org-subscription-status">
            <span>Subscription Status</span>
            <strong>Not available</strong>
          </div>
        </div>

        <div className="org-dashboard-section">
          <h2>Recent Activities</h2>
          <div className="org-empty-state">
            <span>🕒</span>
            <p>No activity records available yet.</p>
          </div>
        </div>

        <div className="org-dashboard-section">
          <h2>My Account</h2>
          <p><strong>Name:</strong> {user?.name || 'Not available'}</p>
          <p><strong>Email:</strong> {user?.email || 'Not available'}</p>
          <p><strong>Role:</strong> Organisation Admin</p>
        </div>

      </div>
    </div>
  )
}

export default OrganisationAdminDashboard
