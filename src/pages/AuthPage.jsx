
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import api from '../services/api.js'

function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (isRegister) {
        await api.post('/auth/register', { name, email, password })
        navigate('/login', {
          replace: true,
          state: { message: 'Registration successful! Please log in.' },
        })
        return
      }

      const response = await api.post('/auth/login', { email, password })
      const { token, user } = response.data

      if (!token || !user) {
        throw new Error('Invalid login response from server.')
      }

      localStorage.setItem('nexoraToken', token)
      localStorage.setItem('nexoraUser', JSON.stringify(user))

      if (user.roles?.includes('LEARNER')) {
        navigate('/learner/dashboard', { replace: true })
      } else if (user.roles?.includes('STUDENT')) {
        navigate('/student/dashboard', { replace: true })
      } else {
        navigate('/', { replace: true })
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-aside">
        <div className="auth-aside__message">
          <span className="eyebrow">Your next chapter starts here</span>
          <h1>Make space<br />for <em>what’s next.</em></h1>
          <p>Keep your learning goals, progress, and next steps in one thoughtful place.</p>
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
          <span className="eyebrow">
            {isRegister ? 'A little room to grow' : 'Good to see you again'}
          </span>

          <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>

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
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  type="text"
                  placeholder="How should we address you?"
                  required
                />
              </>
            )}

            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              placeholder="you@example.com"
              required
            />

            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              name="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              placeholder="At least 8 characters"
              minLength="8"
              required
            />

            {error && <p role="alert" style={{ color: '#B42318' }}>{error}</p>}

            <button className="button auth-form__submit" type="submit" disabled={loading}>
              {loading ? 'Please wait...' : isRegister ? 'Create account' : 'Log in'}
              {!loading && <Icon name="arrow" size={17} />}
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New to NEXORA?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Log in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </section>
    </div>
  )
}

export default AuthPage
