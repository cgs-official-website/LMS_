
import { NavLink, useNavigate } from 'react-router-dom'
import './StudentSidebar.css'

const menuGroups = [
  {
    title: 'MAIN MENU',
    items: [
      { label: 'Dashboard', icon: '▦', path: '/student/dashboard' },
      { label: 'My Subjects', icon: '▤', path: '/student/subjects' },
    ],
  },
  {
    title: 'ACADEMICS',
    items: [
      { label: 'My Timetable', icon: '▦', path: '/student/timetable' },
      { label: 'Academic Calendar', icon: '▦', path: '/student/calendar' },
      { label: 'Study Materials', icon: '▧', path: '/student/study-materials' },
    ],
  },
  {
    title: 'ASSESSMENTS',
    items: [
      { label: 'Assessment Overview', icon: '▤', path: '/student/assessments' },
      { label: 'Assignments', icon: '✎', path: '/student/assignments' },
      { label: 'Examinations', icon: '✐', path: '/student/examinations' },
      { label: 'Results', icon: '▥', path: '/student/results' },
      { label: 'Performance Analytics', icon: '▤', path: '/student/analytics' },
    ],
  },
  {
    title: 'COMMUNICATION',
    items: [
      { label: 'Announcements', icon: '▱', path: '/student/announcements' },
      { label: 'Notifications', icon: '♧', path: '/student/notifications' },
      { label: 'Faculty Communication', icon: '✉', path: '/student/faculty-communication' },
      { label: 'Course Feedback', icon: '☆', path: '/student/feedback' },
    ],
  },
]

function StudentSidebar({ isOpen, onNavigate }) {
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('nexoraToken')
    localStorage.removeItem('nexoraUser')
    navigate('/login')
  }

  return (
    <aside className={`student-sidebar ${isOpen ? 'student-sidebar-open' : ''}`}>
      <div className="student-sidebar-brand">
        <div>
          <h2>NEXORA</h2>
          <span>STUDENT PORTAL</span>
        </div>
      </div>

      <nav className="student-sidebar-nav">
        {menuGroups.map((group) => (
          <div className="student-menu-group" key={group.title}>
            <p className="student-menu-title">{group.title}</p>

            {group.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/student/dashboard'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `student-menu-link ${isActive ? 'active' : ''}`
                }
              >
                <span className="student-menu-icon">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="student-sidebar-bottom">
        <button
          type="button"
          className="student-logout-button"
          onClick={handleLogout}
        >
          <span className="student-menu-icon">⇥</span>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  )
}

export default StudentSidebar
