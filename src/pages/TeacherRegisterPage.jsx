
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'

function TeacherRegisterPage() {
  const token = new URLSearchParams(window.location.search).get('token') || ''

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/organisation-registration/register',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, name, email }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed.')
      }

      setMessage(
        data.message || 'Registration successful. Please check your email to activate your account.'
      )
    } catch (error) {
      setMessage(error.message || 'Unable to register. Please try again.')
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
            Inspire learning.
            <br />
            <em>Shape futures.</em>
          </h1>

          <p>
            Join your organisation's teaching community and
            make a meaningful difference through learning.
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

          <span className="eyebrow">Teacher Registration</span>

          <h2>Create your teacher account</h2>

          <p className="auth-panel__intro">
            Complete your details to join your organisation's
            learning community.
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>

            <label htmlFor="teacher-name">Your name</label>
            <input
              id="teacher-name"
              type="text"
              autoComplete="name"
              placeholder="How should we address you?"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />

            <label htmlFor="teacher-email">Professional email address</label>
            <input
              id="teacher-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <p className="auth-preview-note">
              {token
                ? 'Invitation token detected. It will be checked during registration.'
                : 'Please open the teacher invitation link shared by your organisation.'}
            </p>

            <button
              className="button auth-form__submit"
              type="submit"
              disabled={loading || !token}
            >
              {loading ? 'Registering...' : 'Create teacher account'}
              <Icon name="arrow" size={17} />
            </button>

            {message && (
              <p className="auth-preview-note" role="status">
                {message}
              </p>
            )}

          </form>

        </div>
      </section>
    </div>
  )
}

export default TeacherRegisterPage
