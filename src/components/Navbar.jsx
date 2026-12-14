import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'

const links = [
  ['Home', '/#home'],
  ['About Us', '/#about'],
  ['Features', '/#features'],
  ['Courses', '/courses'],
  ['For Institutions', '/#institutions'],
  ['For Business', '/#business'],
  ['Pricing', '/#pricing'],
  ['Contact Us', '/contact'],
]

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="site-header">
      <nav className="navbar container" aria-label="Main navigation">
        <Logo />
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name={menuOpen ? 'close' : 'menu'} size={23} />
        </button>
        <div className={`navbar__content${menuOpen ? ' navbar__content--open' : ''}`} id="primary-navigation">
          <div className="navbar__links">
            {links.map(([label, target]) => (
              <Link key={target} to={target} onClick={closeMenu}>{label}</Link>
            ))}
          </div>
          <div className="navbar__actions">
  <Link className="button button--small button--login" to="/login" onClick={closeMenu}>Login</Link>
  <Link className="button button--small" to="/register" onClick={closeMenu}>Register</Link>
</div>
        </div>
      </nav>
    </header>
  )
}

export default Navbar
