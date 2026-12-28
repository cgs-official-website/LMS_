
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'
import JoinNexora from './JoinNexora.jsx'

const links = [
  ['Home', '/#home'],
  ['About Us', '/#about'],
  ['Features', '/#features'],
  ['Courses', '/courses'],
  ['For Institutions', '/#institutions'],
  ['Contact Us', '/contact'],
]

function getStoredUser() {
  try {
    const token = localStorage.getItem('nexora_token')
    const user = localStorage.getItem('nexora_user')

    return token && user ? JSON.parse(user) : null
  } catch {
    return null
  }
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [user, setUser] = useState(getStoredUser)
  const navigate = useNavigate()

  useEffect(() => {
    function updateUser() {
      setUser(getStoredUser())
    }

    window.addEventListener('nexora-auth-change', updateUser)
    window.addEventListener('storage', updateUser)

    return () => {
      window.removeEventListener('nexora-auth-change', updateUser)
      window.removeEventListener('storage', updateUser)
    }
  }, [])

  function closeMenu() {
    setMenuOpen(false)
  }

  function handleLogout() {
    localStorage.removeItem('nexora_token')
    localStorage.removeItem('nexora_user')

    setUser(null)
    closeMenu()

    window.dispatchEvent(new Event('nexora-auth-change'))
    navigate('/', { replace: true })
  }

  const displayName = user?.name || user?.email?.split('@')[0] || 'Learner'

  return (
    <header className="site-header">
      <nav className="navbar container" aria-label="Main navigation">
        <Logo />

        <button
          type="button"
          className="navbar__toggle"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name={menuOpen ? 'close' : 'menu'} size={23} />
        </button>

        <div
          className={`navbar__content${menuOpen ? ' navbar__content--open' : ''}`}
          id="primary-navigation"
        >
          <div className="navbar__links">
            {links.map(([label, target]) => (
              <Link key={target} to={target} onClick={closeMenu}>
                {label}
              </Link>
            ))}
          </div>

          <div className="navbar__actions">
            {!user ? (
              <>
                <JoinNexora className="button button--small" />

                <Link
                  className="button button--small button--login"
                  to="/login"
                  onClick={closeMenu}
                >
                  Login
                </Link>

                <Link
                  className="button button--small"
                  to="/register"
                  onClick={closeMenu}
                >
                  Register
                </Link>
              </>
            ) : (
              <>
                <span className="navbar__greeting">
                  Hi, {displayName}!
                </span>

                <button
                  type="button"
                  className="button button--small"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  )
}

export default Navbar
