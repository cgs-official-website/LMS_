
import { useState } from 'react'

function StudentRegisterPage() {
  const [name, setName] = useState('')
  const [studentRegistrationNumber, setStudentRegistrationNumber] = useState('')
  const [email, setEmail] = useState('')
  const [token, setToken] = useState(
    new URLSearchParams(window.location.search).get('token') || ''
  )
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/organisation-registration/register',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token,
            name,
            studentRegistrationNumber,
            email: email || undefined,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed.')
      }

      setMessage(
        'Registration successful! Please follow the account activation instructions.'
      )
    } catch (error) {
      setMessage(error.message || 'Unable to register. Please try again.')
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
          Student Registration
        </h1>

        <p style={{ color: '#302333' }}>
          Register using your school or college registration number.
        </p>

        <div>
          <label className="block mb-2">Full Name</label>
          <input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="w-full border rounded-lg p-3"
            placeholder="Enter your full name"
          />
        </div>

        <div>
          <label className="block mb-2">Student Registration Number</label>
          <input
            required
            value={studentRegistrationNumber}
            onChange={(event) =>
              setStudentRegistrationNumber(event.target.value.toUpperCase())
            }
            className="w-full border rounded-lg p-3"
            placeholder="Example: VCWS001"
          />
        </div>

        <div>
          <label className="block mb-2">Email Address (Optional)</label>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full border rounded-lg p-3"
            placeholder="Enter email if available"
          />
        </div>

        <div>
          <label className="block mb-2">Registration Token</label>
          <input
            required
            value={token}
            onChange={(event) => setToken(event.target.value)}
            className="w-full border rounded-lg p-3"
            placeholder="Invitation token"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg p-3 text-white font-semibold disabled:opacity-60"
          style={{ background: '#493347' }}
        >
          {loading ? 'Registering...' : 'Register as Student'}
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

export default StudentRegisterPage
