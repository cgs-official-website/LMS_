import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { apiRequest } from '../services/api.js'

function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const email = new FormData(event.currentTarget).get('email')
    try {
      await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      })
      setSent(true)
    } catch (err) {
      setError(err.message || 'Could not send the reset link')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-aside">
        <div className="auth-aside__message">
          <span className="eyebrow">Account recovery</span>
          <h1>
            Back to<br /><em>your learning.</em>
          </h1>
          <p>
            We’ll send a secure link to reset your password. The link
            expires in one hour.
          </p>
          <span className="auth-aside__art">
            <Icon name="spark" size={32} />
            <Icon name="book" size={54} />
          </span>
        </div>
        <Link to="/" className="auth-aside__back">
          <Icon name="arrow" size={16} /> Back to NEXORA
        </Link>
      </section>

      <section className="auth-panel">
        <div className="auth-panel__inner">
          <span className="eyebrow">Forgot password</span>
          <h2>Reset your password</h2>
          <p className="auth-panel__intro">
            Enter the email address on your account and we’ll send you a
            secure reset link.
          </p>

          {sent ? (
            <>
              <p role="status">
                If an account exists for that email, a reset link is on its
                way. Check your inbox and spam folder.
              </p>
              <Link className="button auth-form__submit" to="/login">
                Back to log in <Icon name="arrow" size={17} />
              </Link>
            </>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <label htmlFor="forgot-email">Email address</label>
              <input
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
              />
              {error && <p role="alert">{error}</p>}
              <button
                className="button auth-form__submit"
                type="submit"
                disabled={loading}
              >
                {loading ? 'Sending...' : 'Send reset link'}
                <Icon name="arrow" size={17} />
              </button>
            </form>
          )}

          <p className="auth-switch">
            Remembered it? <Link to="/login">Log in</Link>
          </p>
        </div>
      </section>
    </div>
  )
}

export default ForgotPasswordPage
