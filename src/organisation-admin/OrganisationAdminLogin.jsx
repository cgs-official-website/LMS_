
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import '../styles/organisation-admin.css'

function OrganisationAdminLogin() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  
async function handleSubmit(event) {
  event.preventDefault()
  setError('')
  setLoading(true)

  try {
    const response = await fetch(
      'http://localhost:5000/api/auth/login',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Login failed')
    }

    const verificationResponse = await fetch(
      'http://localhost:5000/api/organisation-admin',
      {
        headers: {
          Authorization: `Bearer ${data.token}`,
        },
      }
    )

    const verificationData = await verificationResponse.json()

    if (!verificationResponse.ok) {
      throw new Error(
        verificationData.message || 'Organisation Admin access denied'
      )
    }

    localStorage.setItem('nexoraToken', data.token)
    localStorage.setItem('nexoraUser', JSON.stringify(data.user))

    navigate('/organisation-admin/dashboard')
  } catch (err) {
    setError(err.message || 'Unable to connect to the server')
  } finally {
    setLoading(false)
  }
}


  return (
    <div className="org-login-page">
      <div className="org-login-card">
        <div className="org-login-brand">NEXORA</div>

        <p className="org-login-label">ORGANISATION PORTAL</p>

        <h1>Welcome back</h1>
        <p className="org-login-description">
          Sign in to manage your organisation.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="org-email">Email address</label>
          <input
            id="org-email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="org-password">Password</label>
          <div className="org-password-wrapper">
  <input
    id="org-password"
    type={showPassword ? 'text' : 'password'}
    placeholder="Enter your password"
    value={password}
    onChange={(event) => setPassword(event.target.value)}
    required
  />

  <button
    type="button"
    className="org-password-toggle"
    onClick={() => setShowPassword(!showPassword)}
    aria-label={showPassword ? 'Hide password' : 'Show password'}
  >
    {showPassword ? (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none"
        stroke="currentColor" strokeWidth="2">
        <path d="M3 3l18 18" />
        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
        <path d="M9.9 5.2A11 11 0 0 1 12 5c5 0 9 5 9 7s-2 4.5-5 6" />
        <path d="M6.2 6.2C3.5 7.8 3 11 3 12c0 2 4 7 9 7 1 0 2-.2 2.8-.6" />
      </svg>
    ) : (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none"
        stroke="currentColor" strokeWidth="2">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    )}
  </button>
</div>

          {error && (
            <p className="org-login-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <Link to="/login" className="org-login-back">
          Back to main login
        </Link>
      </div>
    </div>
  )
}

export default OrganisationAdminLogin
