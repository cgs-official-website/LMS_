
import { NavLink, useNavigate } from 'react-router-dom'
import './LearnerSidebar.css'

const menuGroups = [
  {
    title: 'MAIN MENU',
    items: [
      { label: 'Dashboard', icon: '▦', path: '/learner/dashboard' },
      { label: 'My Profile', icon: '👤', path: '/learner/profile' },
      { label: 'Explore Courses', icon: '⌕', path: '/learner/courses' },
      { label: 'My Learning', icon: '▣', path: '/learner/my-learning' },
      { label: 'Wishlist', icon: '♡', path: '/learner/wishlist' },
      { label: 'My Skills & Competencies', icon: '✦', path: '/learner/skills' },
      { label: 'Learning Goals & Milestones', icon: '◎', path: '/learner/goals' },
    ],
  },
  {
    title: 'LEARNING',
    items: [
      { label: 'Continue Learning', icon: '▶', path: '/learner/continue-learning' },
      { label: 'Assignments', icon: '▤', path: '/learner/assignments' },
      { label: 'Examinations', icon: '✎', path: '/learner/examinations' },
      { label: 'Results & Progress', icon: '▥', path: '/learner/progress' },
      { label: 'Certificates', icon: '♜', path: '/learner/certificates' },
      { label: 'Personal Study Planner', icon: '▤', path: '/learner/study-planner' },
    ],
  },
  {
    title: 'PAYMENTS',
    items: [
      { label: 'My Packages', icon: '◇', path: '/learner/packages' },
      { label: 'Payment History', icon: '▧', path: '/learner/payments' },
    ],
  },
  {
    title: 'COMMUNICATION',
    items: [
      { label: 'Feedback & Suggestions', icon: '✉', path: '/learner/feedback' },
      { label: 'Notifications', icon: '♧', path: '/learner/notifications' },
      { label: 'Help & Support', icon: '?', path: '/learner/support' },
    ],
  },
]

function LearnerSidebar({ onNavigate }) {
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('nexoraToken')
    localStorage.removeItem('nexoraUser')
    navigate('/login')
  }

  return (
    <aside className="learner-sidebar">
      <div className="learner-sidebar-brand">
        <div>
          <h2>NEXORA</h2>
          <span>LEARNER PORTAL</span>
        </div>
      </div>

      <nav className="learner-sidebar-nav">
        {menuGroups.map((group) => (
          <div className="learner-menu-group" key={group.title}>
            <p className="learner-menu-title">{group.title}</p>

            {group.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `learner-menu-link ${isActive ? 'active' : ''}`
                }
              >
                <span className="learner-menu-icon">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="learner-sidebar-bottom">
        <NavLink
          to="/learner/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
            `learner-menu-link ${isActive ? 'active' : ''}`
          }
        >
          <span className="learner-menu-icon">⚙</span>
          <span>Settings</span>
        </NavLink>

        <button
          type="button"
          className="learner-logout-button"
          onClick={handleLogout}
        >
          <span className="learner-menu-icon">⇥</span>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  )
}

export default LearnerSidebar
