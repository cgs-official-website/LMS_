
import { NavLink, Outlet } from 'react-router-dom'
import Icon from '../components/Icon.jsx'

function TeacherLayout() {
  const menuItems = [
    { label: 'Dashboard', path: '/teacher-dashboard', icon: 'compass' },
    { label: 'My Courses', path: '/teacher-dashboard/courses', icon: 'book' },
    { label: 'My Learning', path: '/teacher-dashboard/my-learning', icon: 'book' },
    { label: 'Student Management', path: '/teacher-dashboard/students', icon: 'users' },
    { label: 'Submission Management', path: '/teacher-dashboard/submissions', icon: 'check' },
    { label: 'Grade Management', path: '/teacher-dashboard/grades', icon: 'chart' },
    { label: 'Discussion & Communication', path: '/teacher-dashboard/discussions', icon: 'message-circle' },
    { label: 'Notifications', path: '/teacher-dashboard/notifications', icon: 'mail' },
    { label: 'Learning Materials', path: '/teacher-dashboard/materials', icon: 'book' },
    { label: 'Assignments', path: '/teacher-dashboard/assignments', icon: 'check' },
    { label: 'Assessments', path: '/teacher-dashboard/assessments', icon: 'flask' },
    { label: 'Student Progress', path: '/teacher-dashboard/progress', icon: 'chart' },
    { label: 'My Profile', path: '/teacher-dashboard/profile', icon: 'users' },
    { label: 'Reports & Analytics', path: '/teacher-dashboard/reports', icon: 'chart' },
    { label: 'Calendar & Schedule', path: '/teacher-dashboard/calendar', icon: 'clock' },
  ]

  const handleLogout = () => {
    localStorage.removeItem('nexora_token')
    localStorage.removeItem('nexora_user')
    window.location.href = '/login'
  }

  return (
    <div className="teacher-layout">
      <aside className="teacher-sidebar">
        <div className="teacher-brand">
          <h2>NEXORA</h2>
          <p>TEACHER PORTAL</p>
        </div>

        <nav className="teacher-menu">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/teacher-dashboard'}
              className={({ isActive }) =>
                isActive
                  ? 'teacher-menu-link active'
                  : 'teacher-menu-link'
              }
            >
              <Icon name={item.icon} size={20} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          className="teacher-logout"
          onClick={handleLogout}
        >
          <Icon name="arrow" size={20} />
          <span>Logout</span>
        </button>
      </aside>

      <main className="teacher-main">
        <Outlet />
      </main>
    </div>
  )
}

export default TeacherLayout
