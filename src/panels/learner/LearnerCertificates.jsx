
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerCertificates.css'

function LearnerCertificates() {
  const [certificates, setCertificates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchCertificates = async () => {
      try {
        const token = localStorage.getItem('token')

        const response = await api.get('/learner-certificates', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        setCertificates(response.data.certificates || [])
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load certificates.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchCertificates()
  }, [])

  const handleDownload = async (certificateId) => {
    try {
      const response = await api.get(
        `/learner-certificates/${certificateId}/download`,
        {
          responseType: 'blob',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      )

      const url = window.URL.createObjectURL(
        new Blob([response.data], { type: 'application/pdf' })
      )

      const link = document.createElement('a')
      link.href = url
      link.download = `NEXORA-Certificate-${certificateId}.pdf`

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.URL.revokeObjectURL(url)
    } catch (err) {
      alert('Certificate PDF download is not available yet.')
    }
  }

  if (loading) {
    return <div className="certificates-loading">Loading certificates...</div>
  }

  return (
    <div className="learner-certificates">
      <div className="certificates-header">
        <div>
          <h2>My Certificates</h2>
          <p>View your achievements and earned certificates.</p>
        </div>

        <span className="certificates-count">
          {certificates.length} Certificates
        </span>
      </div>

      {error && (
        <div className="certificates-error">{error}</div>
      )}

      {!error && certificates.length === 0 ? (
        <div className="certificates-empty">
          <h3>No Certificates Available</h3>
          <p>
            Certificates earned after completing courses or examinations
            will appear here.
          </p>
        </div>
      ) : (
        <div className="certificates-grid">
          {certificates.map(certificate => {
            const isRevoked = certificate.status === 'REVOKED'

            return (
              <div className="certificate-card" key={certificate.id}>
                <div className="certificate-icon">🏆</div>

                <span className={`certificate-status ${
                  isRevoked ? 'revoked' : 'active'
                }`}>
                  {certificate.status || 'Issued'}
                </span>

                <h3>
                  {certificate.courseTitle ||
                    certificate.examinationTitle ||
                    certificate.course?.title ||
                    certificate.examination?.title ||
                    'Achievement Certificate'}
                </h3>

                <p className="certificate-type">
                  {certificate.type?.replaceAll('_', ' ') || 'Certificate'}
                </p>

                <div className="certificate-information">
                  <p>
                    <strong>Certificate Number:</strong>
                    <span>{certificate.certificateNumber || 'Not available'}</span>
                  </p>

                  <p>
                    <strong>Verification Code:</strong>
                    <span>{certificate.verificationCode || 'Not available'}</span>
                  </p>

                  <p>
                    <strong>Issued Date:</strong>
                    <span>
                      {certificate.issuedAt
                        ? new Date(certificate.issuedAt).toLocaleDateString()
                        : 'Not available'}
                    </span>
                  </p>
                </div>

                <button
                  className="certificate-download-button"
                  onClick={() => handleDownload(certificate.id)}
                  disabled={isRevoked}
                >
                  Download Certificate
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default LearnerCertificates
