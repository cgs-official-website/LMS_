
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import api from '../services/api.js'

function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const navigate = useNavigate()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    const formData = new FormData(event.currentTarget)

    const payload = {
      email: formData.get('email'),
      password: formData.get('password'),
    }

    if (isRegister) {
      payload.name = formData.get('name')
    }

    try {
      const endpoint = isRegister
        ? '/auth/register'
        : '/auth/login'

      const response = await api.post(endpoint, payload)

      if (isRegister) {
        setSuccess(
          'Registration successful! Please log in using your account.'
        )
        return
      }

      const { token, user } = response.data || {}

      if (!token || !user) {
        throw new Error('Invalid login response from server.')
      }

      // Support both Student/Learner and Teacher/Instructor storage keys.
      localStorage.setItem('nexoraToken', token)
      localStorage.setItem('nexoraUser', JSON.stringify(user))
      localStorage.setItem('nexora_token', token)
      localStorage.setItem('nexora_user', JSON.stringify(user))

      window.dispatchEvent(new Event('nexora-auth-change'))

      const roles = Array.isArray(user.roles)
        ? user.roles
        : user.role
          ? [user.role]
          : []

      if (roles.includes('SUPER_ADMIN')) {
        navigate('/super-admin', { replace: true })
      } else if (roles.includes('ORGANISATION_ADMIN')) {
        navigate('/organisation-admin', { replace: true })
      } else if (roles.includes('STUDENT')) {
        navigate('/student/dashboard', { replace: true })
      } else if (roles.includes('LEARNER')) {
        navigate('/learner/dashboard', { replace: true })
      } else if (roles.includes('TEACHER')) {
        navigate('/teacher-dashboard', { replace: true })
      } else if (roles.includes('INSTRUCTOR')) {
        navigate('/instructor-preview', { replace: true })
      } else {
        navigate('/', { replace: true })
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-aside">
        <div className="auth-aside__message">
          <span className="eyebrow">Your next chapter starts here</span>

          <h1>
            Make space
            <br />
            for <em>what’s next.</em>
          </h1>

          <p>
            Keep your learning goals, progress, and next steps in one
            thoughtful place.
          </p>

          <span className="auth-aside__art">
            <Icon name="spark" size={32} />
            <Icon name="book" size={54} />
          </span>
        </div>

        <Link to="/" className="auth-aside__back">
          <Icon name="arrow" size={16} />
          Back to NEXORA
        </Link>
      </section>

      <section className="auth-panel">
        <div className="auth-panel__inner">
          <span className="eyebrow">
            {isRegister ? 'A little room to grow' : 'Good to see you again'}
          </span>

          <h2>
            {isRegister ? 'Create your account' : 'Welcome back'}
          </h2>

          <p className="auth-panel__intro">
            {isRegister
              ? 'Start making progress on something meaningful.'
              : 'Pick up where your learning journey left off.'}
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegister && (
              <>
                <label htmlFor="auth-name">Your name</label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="How should we address you?"
                  required
                />
              </>
            )}

            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />

            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={
                isRegister ? 'new-password' : 'current-password'
              }
              placeholder="At least 8 characters"
              minLength="8"
              required
            />

            {!isRegister && (
              <Link className="auth-form__forgot" to="/forgot-password">
                Forgot your password?
              </Link>
            )}

            {error && (
              <p role="alert" style={{ color: '#B42318' }}>
                {error}
              </p>
            )}

            {success && <p role="status">{success}</p>}

            <button
              className="button auth-form__submit"
              type="submit"
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : isRegister
                  ? 'Create account'
                  : 'Log in'}
              <Icon name="arrow" size={17} />
            </button>
          </form>

          <p className="auth-switch">
            {isRegister
              ? 'Already have an account?'
              : 'New to NEXORA?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Log in' : 'Create an account'}
            </Link>
          </p>

          <p className="auth-preview-note">
            Secure authentication powered by NEXORA.
          </p>
        </div>
      </section>
    </div>
  )
}

export default AuthPage
