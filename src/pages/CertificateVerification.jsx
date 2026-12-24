
import { useState } from 'react'
import api from '../services/api'
import './CertificateVerification.css'

function CertificateVerification() {
  const [verificationCode, setVerificationCode] = useState('')
  const [certificate, setCertificate] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleVerify = async (e) => {
    e.preventDefault()

    if (!verificationCode.trim()) {
      setError('Please enter a verification code.')
      return
    }

    setLoading(true)
    setCertificate(null)
    setError('')

    try {
      const response = await api.get(
        `/learner-certificates/verify/${encodeURIComponent(
          verificationCode.trim()
        )}`
      )

      if (response.data.valid) {
        setCertificate(response.data.certificate)
      } else {
        setError(response.data.message || 'Certificate is not valid.')
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Certificate not found or verification failed.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="certificate-verification-page">
      <div className="verification-card">
        <span className="verification-label">NEXORA LMS</span>

        <h1>Certificate Verification</h1>

        <p>
          Verify the authenticity of a certificate issued by NEXORA.
        </p>

        <form onSubmit={handleVerify}>
          <label htmlFor="verificationCode">
            Verification Code
          </label>

          <input
            id="verificationCode"
            type="text"
            value={verificationCode}
            onChange={(e) => setVerificationCode(e.target.value)}
            placeholder="Enter certificate verification code"
          />

          <button type="submit" disabled={loading}>
            {loading ? 'Verifying...' : 'Verify Certificate'}
          </button>
        </form>

        {error && (
          <div className="verification-error">
            {error}
          </div>
        )}

        {certificate && (
          <div className="verification-success">
            <h2>Certificate Verified</h2>

            <p><strong>Status:</strong> Valid</p>
            <p><strong>Certificate Number:</strong> {certificate.certificateNumber}</p>
            <p><strong>Recipient:</strong> {certificate.recipientName}</p>
            <p>
              <strong>Course / Examination:</strong>{' '}
              {certificate.courseTitle ||
                certificate.examinationTitle ||
                'Not specified'}
            </p>
            <p>
              <strong>Certificate Type:</strong>{' '}
              {certificate.type?.replaceAll('_', ' ')}
            </p>
            <p>
              <strong>Issued Date:</strong>{' '}
              {certificate.issuedAt
                ? new Date(certificate.issuedAt).toLocaleDateString()
                : 'Not available'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default CertificateVerification
