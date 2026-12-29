
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import api from '../../services/api'
import './LearnerPackages.css'

function LearnerPackages() {
  const location = useLocation()

  const selectedPackageId = location.state?.packageId
  const selectedCourseId = location.state?.courseId

  const [packages, setPackages] = useState([])
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [checkoutLoading, setCheckoutLoading] = useState('')

  const [submittingUtr, setSubmittingUtr] = useState(false)
  const [payment, setPayment] = useState(null)
  const [utrNumber, setUtrNumber] = useState('')

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const fetchPackages = async () => {
    try {
      setError('')

      const response = await api.get('/learner-packages')

      setPackages(response.data.packages || [])
      setPurchases(response.data.purchases || [])
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load packages'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPackages()
  }, [])

  // Generate demo QR details without creating a purchase
  const handlePurchase = async (packageId) => {
    setCheckoutLoading(packageId)
    setError('')
    setMessage('')
    setPayment(null)
    setUtrNumber('')

    try {
      const response = await api.post(
        '/learner-purchases/checkout',
        { packageId }
      )

      setPayment(response.data)
      setMessage('Demo QR generated. Submit UTR to confirm your request.')

      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      })
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to generate demo QR'
      )
    } finally {
      setCheckoutLoading('')
    }
  }

  // Create purchase only after UTR submission
  const handleSubmitUtr = async (e) => {
    e.preventDefault()

    if (!payment?.packageId) {
      setError('Package information not found.')
      return
    }

    if (!/^DEMO[A-Z0-9]{6,20}$/i.test(utrNumber.trim())) {
      setError(
        'Enter a valid demo UTR. Example: DEMO123456789'
      )
      return
    }

    setSubmittingUtr(true)
    setError('')
    setMessage('')

    try {
      const response = await api.post(
        '/learner-purchases/submit-utr',
        {
          packageId: payment.packageId,
          utrNumber: utrNumber.trim()
        }
      )

      setMessage(
        response.data.message ||
        'Demo UTR submitted. Waiting for admin approval.'
      )

      setPayment(null)
      setUtrNumber('')

      await fetchPackages()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to submit demo UTR'
      )
    } finally {
      setSubmittingUtr(false)
    }
  }

  // Find package selected from Course Details
  const selectedPackage = selectedPackageId
    ? packages.find(
        (item) =>
          item.id === selectedPackageId &&
          (
            !selectedCourseId ||
            item.course?.id === selectedCourseId
          )
      )
    : null

  const displayedPackages = selectedPackageId
    ? selectedPackage
      ? [selectedPackage]
      : []
    : packages

  if (loading) {
    return (
      <div className="learner-packages">
        <p>Loading packages...</p>
      </div>
    )
  }

  return (
    <div className="learner-packages">
      <h2>Course Packages</h2>

      <p className="packages-subtitle">
        Explore available packages and manage your purchases.
      </p>

      {error && (
        <p className="packages-error">{error}</p>
      )}

      {message && (
        <p className="packages-success">{message}</p>
      )}

      {/* DEMO PAYMENT SECTION */}
      {payment && (
        <section className="demo-payment-section">
          <h2>Demo QR Payment</h2>

          <p className="demo-warning">
            This is a demonstration only. No real money will
            be transferred.
          </p>

          <div className="demo-payment-card">
            <h3>{payment.courseName}</h3>

            <p>{payment.packageName}</p>

            <h2>₹{Number(payment.amount).toFixed(2)}</h2>

            <div className="demo-qr-container">
              <QRCodeSVG
                value={payment.qrText}
                size={210}
                level="H"
                includeMargin
              />
            </div>

            <p className="demo-qr-caption">
              Sample QR Code – Not a real UPI payment QR
            </p>

            <form onSubmit={handleSubmitUtr}>
              <label htmlFor="demo-utr">
                Enter Sample UTR Number
              </label>

              <input
                id="demo-utr"
                type="text"
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value)}
                placeholder="DEMO123456789"
                autoComplete="off"
                required
              />

              <small>
                Example: DEMO123456789
              </small>

              <button
                type="submit"
                disabled={submittingUtr}
              >
                {submittingUtr
                  ? 'Submitting...'
                  : 'Submit Demo UTR'}
              </button>
            </form>

            <button
              type="button"
              className="cancel-payment-button"
              onClick={() => {
                setPayment(null)
                setUtrNumber('')
                setError('')
                setMessage('')
              }}
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* AVAILABLE PACKAGES */}
      <section className="packages-section">
        <h2>
          {selectedPackageId
            ? 'Selected Course Package'
            : 'Available Packages'}
        </h2>

        {selectedPackageId && !selectedPackage && (
          <div className="packages-empty">
            <h3>Selected package unavailable</h3>
            <p>
              This package may no longer be active or available.
              Please return to the course and select another package.
            </p>
          </div>
        )}

        {!selectedPackageId && packages.length === 0 && (
          <div className="packages-empty">
            <h3>No packages available</h3>
            <p>
              There are no active course packages at the moment.
            </p>
          </div>
        )}

        {displayedPackages.length > 0 && (
          <div className="packages-grid">
            {displayedPackages.map((item) => (
              <div className="package-card" key={item.id}>
                <h3>{item.name}</h3>

                <p className="package-course">
                  {item.course?.title || 'Course'}
                </p>

                {item.description && (
                  <p>{item.description}</p>
                )}

                <h2>
                  ₹{Number(item.price).toFixed(2)}
                </h2>

                <p>
                  Duration:{' '}
                  {item.durationDays
                    ? `${item.durationDays} days`
                    : 'Not specified'}
                </p>

                <button
                  type="button"
                  onClick={() => handlePurchase(item.id)}
                  disabled={
                    checkoutLoading === item.id ||
                    !!payment
                  }
                >
                  {checkoutLoading === item.id
                    ? 'Processing...'
                    : selectedPackageId
                      ? 'Continue to Demo Payment'
                      : 'Purchase Package'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PURCHASE HISTORY */}
      <section className="packages-section">
        <h2>My Purchased Packages</h2>

        {purchases.length === 0 ? (
          <div className="packages-empty">
            <h3>No purchases yet</h3>
            <p>
              Your purchase requests will appear here after
              you submit a demo UTR.
            </p>
          </div>
        ) : (
          <div className="packages-grid">
            {purchases.map((purchase) => (
              <div
                className="package-card purchased-card"
                key={purchase.id}
              >
                <h3>
                  {purchase.coursePackage?.name ||
                    'Course Package'}
                </h3>

                <p className="package-course">
                  {purchase.coursePackage?.course?.title ||
                    'Course'}
                </p>

                <h2>
                  ₹{Number(purchase.amount).toFixed(2)}
                </h2>

                <p>
                  Purchase Status:{' '}
                  <strong>{purchase.status}</strong>
                </p>

                <p>
                  Purchased On:{' '}
                  {new Date(
                    purchase.createdAt
                  ).toLocaleDateString()}
                </p>

                {purchase.enrolments?.length > 0 && (
                  <p>
                    Enrolment Status:{' '}
                    <strong>
                      {purchase.enrolments[0].status}
                    </strong>
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default LearnerPackages
