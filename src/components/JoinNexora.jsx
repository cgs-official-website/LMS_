import { useState } from 'react'
import { Link } from 'react-router-dom'

function JoinNexora({ className = 'button', children = 'Join NEXORA' }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => setIsOpen(true)}
      >
        {children}
      </button>

      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(35, 24, 34, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="join-title"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#f7f1ec',
              borderRadius: '18px',
              padding: '32px',
              width: '100%',
              maxWidth: '540px',
              position: 'relative',
              boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
            }}
          >
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close"
              style={{
                position: 'absolute',
                top: '15px',
                right: '18px',
                border: 'none',
                background: 'transparent',
                color: '#493347',
                fontSize: '26px',
                cursor: 'pointer',
              }}
            >
              ×
            </button>

            <div style={{ textAlign: 'center', marginBottom: '25px' }}>
              <h2
                id="join-title"
                style={{ color: '#493347', marginBottom: '10px' }}
              >
                Welcome to NEXORA
              </h2>

              <p style={{ color: '#705b6d', lineHeight: 1.6 }}>
                What would you like to do?
                Choose the journey that matches your goals.
              </p>
            </div>

            <div style={{ display: 'grid', gap: '16px' }}>
              <Link
                to="/courses"
                onClick={() => setIsOpen(false)}
                style={{
                  display: 'block',
                  textDecoration: 'none',
                  background: '#705b6d',
                  color: '#ffffff',
                  padding: '22px',
                  borderRadius: '12px',
                  textAlign: 'center',
                }}
              >
                <strong style={{ fontSize: '18px' }}>
                  I want to learn
                </strong>
                <p style={{ margin: '8px 0 0', fontSize: '14px' }}>
                  Explore courses and develop new skills.
                </p>
                <span style={{ display: 'block', marginTop: '12px' }}>
                  Explore Courses →
                </span>
              </Link>

              <Link
                to="/become-an-instructor"
                onClick={() => setIsOpen(false)}
                style={{
                  display: 'block',
                  textDecoration: 'none',
                  background: '#c9825b',
                  color: '#ffffff',
                  padding: '22px',
                  borderRadius: '12px',
                  textAlign: 'center',
                }}
              >
                <strong style={{ fontSize: '18px' }}>
                  I want to teach
                </strong>
                <p style={{ margin: '8px 0 0', fontSize: '14px' }}>
                  Share your knowledge and become a NEXORA instructor.
                </p>
                <span style={{ display: 'block', marginTop: '12px' }}>
                  Apply as Instructor →
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default JoinNexora