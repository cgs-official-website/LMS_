
import { useState } from 'react'

function ActivateAccountPage() {
  const [token, setToken] = useState(
    new URLSearchParams(window.location.search).get('token') || ''
  )
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage('')

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    if (password.length < 8) {
      setMessage('Password must contain at least 8 characters.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/organisation-registration/activate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, password }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Account activation failed.')
      }

      setMessage(
        'Your account has been activated successfully. You can now log in.'
      )
    } catch (error) {
      setMessage(error.message || 'Unable to activate your account.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main
      className="min-h-screen flex items-center justify-center p-6"
      style={{ background: '#F7F1EC' }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl p-8 shadow-lg space-y-5"
        style={{ background: '#FFFFFF' }}
      >
        <h1 className="text-2xl font-bold" style={{ color: '#493347' }}>
          Activate Your Account
        </h1>

        <p style={{ color: '#302333' }}>
          Create a password to activate your NEXORA account.
        </p>

        <div>
          <label className="block mb-2">Activation Token</label>
          <input
            required
            value={token}
            onChange={(event) => setToken(event.target.value)}
            className="w-full border rounded-lg p-3"
            placeholder="Activation token"
          />
        </div>

        <div>
          <label className="block mb-2">New Password</label>
          <input
            required
            type="password"
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full border rounded-lg p-3"
            placeholder="At least 8 characters"
          />
        </div>

        <div>
          <label className="block mb-2">Confirm Password</label>
          <input
            required
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="w-full border rounded-lg p-3"
            placeholder="Re-enter your password"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg p-3 text-white font-semibold disabled:opacity-60"
          style={{ background: '#493347' }}
        >
          {loading ? 'Activating...' : 'Activate Account'}
        </button>

        {message && (
          <p role="status" className="text-sm break-words">
            {message}
          </p>
        )}
      </form>
    </main>
  )
}

export default ActivateAccountPage
