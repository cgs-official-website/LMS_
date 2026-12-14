import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'

function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <div className="auth-page">
      <section className="auth-aside">
        <div className="auth-aside__message">
          <span className="eyebrow">Your next chapter starts here</span>
          <h1>Make space<br />for <em>what’s next.</em></h1>
          <p>Keep your learning goals, progress, and next steps in one thoughtful place.</p>
          <span className="auth-aside__art"><Icon name="spark" size={32} /><Icon name="book" size={54} /></span>
        </div>
        <Link to="/" className="auth-aside__back"><Icon name="arrow" size={16} /> Back to Learnova</Link>
      </section>
      <section className="auth-panel">
        <div className="auth-panel__inner">
          {submitted ? (
            <div className="auth-confirmation" role="status">
              <span><Icon name="check" size={25} /></span>
              <h2>{isRegister ? 'You’re on your way.' : 'Welcome back.'}</h2>
              <p>This preview doesn’t have authentication connected yet. Your account details haven’t been sent or saved.</p>
              <Link className="button" to="/">Return home <Icon name="arrow" size={17} /></Link>
            </div>
          ) : (
            <>
              <span className="eyebrow">{isRegister ? 'A little room to grow' : 'Good to see you again'}</span>
              <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
              <p className="auth-panel__intro">{isRegister ? 'Start making progress on something meaningful.' : 'Pick up where your learning journey left off.'}</p>
              <form className="auth-form" onSubmit={handleSubmit}>
                {isRegister && (
                  <>
                    <label htmlFor="auth-name">Your name</label>
                    <input id="auth-name" name="name" type="text" autoComplete="name" placeholder="How should we address you?" required />
                  </>
                )}
                <label htmlFor="auth-email">Email address</label>
                <input id="auth-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
                <label htmlFor="auth-password">Password</label>
                <input id="auth-password" name="password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} placeholder="At least 8 characters" minLength="8" required />
                {!isRegister && <a className="auth-form__forgot" href="mailto:hello@learnova.example?subject=Password%20help">Need help signing in?</a>}
                <button className="button auth-form__submit" type="submit">{isRegister ? 'Create account' : 'Log in'} <Icon name="arrow" size={17} /></button>
              </form>
              <p className="auth-switch">
                {isRegister ? 'Already have an account?' : 'New to Learnova?'}{' '}
                <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link>
              </p>
              <p className="auth-preview-note">Preview only — authentication will be connected later.</p>
            </>
          )}
        </div>
      </section>
    </div>
  )
}

export default AuthPage
