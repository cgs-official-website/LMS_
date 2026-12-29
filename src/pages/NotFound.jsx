
import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <section
      style={{
        minHeight: '65vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '40px 20px',
        textAlign: 'center',
        background: '#F7F1EC',
        color: '#302333',
      }}
    >
      <p
        style={{
          color: '#C9825B',
          fontWeight: 700,
          letterSpacing: '3px',
        }}
      >
        ERROR 404
      </p>

      <h1 style={{ fontSize: 'clamp(36px, 6vw, 64px)' }}>
        Page not found
      </h1>

      <p style={{ maxWidth: '450px', lineHeight: 1.7 }}>
        The page you are looking for does not exist or may have
        been moved.
      </p>

      <Link
        to="/"
        style={{
          display: 'inline-block',
          marginTop: '20px',
          padding: '12px 24px',
          borderRadius: '6px',
          background: '#493347',
          color: '#FFFFFF',
          textDecoration: 'none',
          fontWeight: 600,
        }}
      >
        Back to Home
      </Link>
    </section>
  )
}

export default NotFound
