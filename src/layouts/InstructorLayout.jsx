
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'

function InstructorLayout() {
  const navigate = useNavigate()

  const menuItems = [
    { label: 'Dashboard', path: '/instructor-preview', icon: 'compass' },
    { label: 'My Courses', path: '/instructor-preview/courses', icon: 'book' },
    { label: 'Course Materials', path: '/instructor-preview/materials', icon: 'book' },
    { label: 'Lessons', path: '/instructor-preview/lessons', icon: 'book' },
    
    { label: 'Assignments', path: '/instructor-preview/assignments', icon: 'check' },
    { label: 'Assessments', path: '/instructor-preview/assessments', icon: 'flask' },
    { label: 'Learners', path: '/instructor-preview/learners', icon: 'users' },
    { label: 'Submissions', path: '/instructor-preview/submissions', icon: 'check' },
    { label: 'Grade Management', path: '/instructor-preview/grades', icon: 'chart' },
    { label: 'Discussions', path: '/instructor-preview/discussions', icon: 'message-circle' },
    { label: 'Notifications', path: '/instructor-preview/notifications', icon: 'mail' },
    { label: 'Messages', path: '/instructor-preview/messages', icon: 'message-circle' },
    { label: 'Reports & Analytics', path: '/instructor-preview/reports', icon: 'chart' },
    { label: 'Calendar & Schedule', path: '/instructor-preview/calendar', icon: 'clock' },
    { label: 'My Profile', path: '/instructor-preview/profile', icon: 'users' },
  ]

  const handleLogout = () => {
    localStorage.removeItem('nexora_token')
    localStorage.removeItem('nexora_user')
    navigate('/login')
  }

  return (
    <div className="teacher-layout instructor-layout">
      <aside className="teacher-sidebar">
        <div className="teacher-brand">
          <h2>NEXORA</h2>
          <span>INSTRUCTOR PANEL</span>
        </div>

        <nav className="teacher-menu">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/instructor-preview'}
              className={({ isActive }) =>
                `teacher-menu-link ${isActive ? 'active' : ''}`
              }
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <button className="teacher-logout" onClick={handleLogout}>
          <Icon name="arrow" />
          <span>Logout</span>
        </button>
      </aside>

      <main className="teacher-main">
        <Outlet />
      </main>
    </div>
  )
}

export default InstructorLayout
