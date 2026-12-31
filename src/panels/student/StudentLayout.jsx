
import { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import StudentSidebar from './StudentSidebar'
import './StudentLayout.css'

function StudentLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const navigate = useNavigate()
  const location = useLocation()

  const isDashboard =
    location.pathname === '/student' ||
    location.pathname === '/student/dashboard'

  return (
    <div className="student-layout">
      {sidebarOpen && (
        <div
          className="student-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <StudentSidebar
        isOpen={sidebarOpen}
        onNavigate={() => setSidebarOpen(false)}
      />

      <main className="student-layout-content">
        <header className="student-topbar">
          <div className="student-topbar-left">
            <button
              type="button"
              className="student-menu-toggle"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle navigation"
            >
              ☰
            </button>

            <span className="student-topbar-brand">
              NEXORA STUDENT PORTAL
            </span>
          </div>

          {isDashboard && (
            <button
              type="button"
              className="student-profile-circle"
              onClick={() => navigate('/student/profile')}
              aria-label="My Profile"
              title="My Profile"
            >
              ♙
            </button>
          )}
        </header>

        <Outlet />
      </main>
    </div>
  )
}

export default StudentLayout
