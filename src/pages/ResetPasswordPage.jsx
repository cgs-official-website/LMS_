import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { apiRequest } from '../services/api.js'

function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const formData = new FormData(event.currentTarget)
    const password = formData.get('password')
    const confirm = formData.get('confirm')
    if (password !== confirm) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      })
      setDone(true)
      setTimeout(() => navigate('/login', { replace: true }), 2000)
    } catch (err) {
      setError(err.message || 'Password reset failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-aside">
        <div className="auth-aside__message">
          <span className="eyebrow">Choose a new password</span>
          <h1>
            A fresh<br /><em>start.</em>
          </h1>
          <p>
            Pick a strong password you don’t use anywhere else. You’ll be
            signed out everywhere and can log in with the new password.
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
          <span className="eyebrow">Reset password</span>
          <h2>{done ? 'Password updated' : 'Choose a new password'}</h2>

          {!token ? (
            <>
              <p role="alert">This reset link is missing its token. Request a new one.</p>
              <Link className="button auth-form__submit" to="/forgot-password">
                Request a new link <Icon name="arrow" size={17} />
              </Link>
            </>
          ) : done ? (
            <>
              <p role="status">Your password has been updated. Redirecting to log in…</p>
              <Link className="button auth-form__submit" to="/login">
                Go to log in <Icon name="arrow" size={17} />
              </Link>
            </>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <label htmlFor="reset-password">New password</label>
              <input
                id="reset-password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                minLength="8"
                required
              />
              <label htmlFor="reset-confirm">Confirm new password</label>
              <input
                id="reset-confirm"
                name="confirm"
                type="password"
                autoComplete="new-password"
                placeholder="Repeat the new password"
                minLength="8"
                required
              />
              {error && <p role="alert">{error}</p>}
              <button
                className="button auth-form__submit"
                type="submit"
                disabled={loading}
              >
                {loading ? 'Updating...' : 'Update password'}
                <Icon name="arrow" size={17} />
              </button>
            </form>
          )}

          <p className="auth-switch">
            <Link to="/login">Back to log in</Link>
          </p>
        </div>
      </section>
    </div>
  )
}

export default ResetPasswordPage
