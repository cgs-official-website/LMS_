import { Link } from 'react-router-dom'

function Logo({ light = false }) {
  return (
    <Link
      className={`brand${light ? ' brand--light' : ''}`}
      to="/#home"
      aria-label="NEXORA home"
    >
      <img
        className="brand__image"
        src="/nexora-logo.png.webp"
        alt=""
      />
      <span className="brand__name" aria-hidden="true">NEXORA</span>
    </Link>
  )
}

export default Logo
