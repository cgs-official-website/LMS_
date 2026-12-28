
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import '../styles/organisation-admin.css'

function OrganisationAdminLayout() {
  const navigate = useNavigate()

  function handleLogout() {
    localStorage.removeItem('nexoraToken')
    localStorage.removeItem('nexoraUser')
    navigate('/organisation-admin/login')
  }

  return (
    <div className="org-layout">
      <aside className="org-sidebar">
        <div className="org-sidebar-brand">NEXORA</div>
        <p className="org-sidebar-label">ORGANISATION</p>

        <nav className="org-sidebar-nav">
          <NavLink to="/organisation-admin/dashboard">
            Dashboard
          </NavLink>
          <NavLink to="/organisation-admin/users">User Management</NavLink>
          <NavLink to="/organisation-admin/roles-permissions">
  Roles & Permissions
</NavLink>
          <NavLink to="/organisation-admin/academics">Academic Management</NavLink>
          <NavLink to="/organisation-admin/departments">Departments</NavLink>
<NavLink to="/organisation-admin/batches">Batches</NavLink>
<NavLink to="/organisation-admin/classes">Classes</NavLink>
<NavLink to="/organisation-admin/teacher-allocation">
  Teacher Allocation
</NavLink>
<NavLink to="/organisation-admin/courses">Courses</NavLink>
<NavLink to="/organisation-admin/assessment">
  Assessment
</NavLink>
<NavLink to="/organisation-admin/calendar">Calendar</NavLink>
          <NavLink to="/organisation-admin/subscription">Subscription Management</NavLink>
          <NavLink to="/organisation-admin/payments">Payment Management</NavLink>
          <NavLink to="/organisation-admin/reports">Reports & Analytics</NavLink>
          <NavLink to="/organisation-admin/notifications">Notifications</NavLink>
          <NavLink to="/organisation-admin/invitations">Invitation Management</NavLink>
          <NavLink to="/organisation-admin/activity">Activity Log</NavLink>
          <NavLink to="/organisation-admin/help">Help & Support</NavLink>
          <NavLink to="/organisation-admin/settings">Organisation Settings</NavLink>
          <NavLink to="/organisation-admin/profile">
            My Profile
          </NavLink>
        </nav>

        <button
          className="org-logout-button"
          onClick={handleLogout}
        >
          Logout
        </button>
      </aside>

      <main className="org-main">
        <header className="org-topbar">
          <h2>Organisation Admin</h2>
        </header>

        <section className="org-content">
          <Outlet />
        </section>
      </main>
    </div>
  )
}

export default OrganisationAdminLayout
