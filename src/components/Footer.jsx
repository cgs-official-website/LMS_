import Icon from './Icon.jsx'
import Logo from './Logo.jsx'
import { Link } from 'react-router-dom'

const footerLinks = [
  { heading: 'Explore', items: [['About Learnova', '/#about'], ['Courses', '/courses'], ['How it works', '/#process'], ['Pricing', '/#pricing']] },
  { heading: 'For teams', items: [['Institutions', '/#institutions'], ['Businesses', '/#business'], ['Training institutes', '/#training']] },
  { heading: 'Get in touch', items: [['Contact us', '/contact'], ['Talk to our team', '/contact'], ['Become a partner', '/contact']] },
]

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <Logo light />
            <p>Learning that moves you forward.<br />A clearer path to your next big thing.</p>
            <div className="social-links" aria-label="Social media">
              <a href="https://www.linkedin.com/" aria-label="Learnova on LinkedIn">in</a>
              <a href="https://www.instagram.com/" aria-label="Learnova on Instagram">ig</a>
              <a href="https://www.youtube.com/" aria-label="Learnova on YouTube"><Icon name="play" size={16} /></a>
            </div>
          </div>
          {footerLinks.map((group) => (
            <div className="footer-links" key={group.heading}>
              <h3>{group.heading}</h3>
              {group.items.map(([label, target]) => <Link to={target} key={label}>{label}</Link>)}
            </div>
          ))}
          <div className="footer-contact">
            <h3>Say hello</h3>
            <a href="mailto:hello@learnova.example">hello@learnova.example</a>
            <p>Questions, ideas, or just curious? We’d love to hear from you.</p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>Learnova. Made for curious minds.</span>
          <div><Link to="/contact">Privacy</Link><Link to="/contact">Terms</Link></div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
