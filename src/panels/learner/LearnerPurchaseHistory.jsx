
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerPurchaseHistory.css'

function LearnerPurchaseHistory() {
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchPurchases = async () => {
      try {
        const response = await api.get('/learner-purchases')
        setPurchases(response.data.purchases || [])
      } catch (err) {
        setError(
          err.response?.data?.message || 'Unable to load purchase history'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchPurchases()
  }, [])

  if (loading) {
    return <div className="purchase-history"><p>Loading purchase history...</p></div>
  }

  return (
    <div className="purchase-history">
      <h2>Purchase History</h2>
      <p className="purchase-subtitle">
        View your course package purchases and payment details.
      </p>

      {error && <p className="purchase-error">{error}</p>}

      {!error && purchases.length === 0 && (
        <div className="purchase-empty">
          <h3>No purchases yet</h3>
          <p>Your course package purchases will appear here.</p>
        </div>
      )}

      <div className="purchase-list">
        {purchases.map((purchase) => (
          <div className="purchase-card" key={purchase.id}>
            <div className="purchase-header">
              <h3>{purchase.coursePackage?.name || 'Course Package'}</h3>
              <span className={`purchase-status ${purchase.status?.toLowerCase()}`}>
                {purchase.status}
              </span>
            </div>

            <p>
              Course: {purchase.coursePackage?.course?.title || 'Not available'}
            </p>

            <p>
              Amount: ₹{Number(purchase.amount).toFixed(2)}
            </p>

            <p>
              Purchase Date:{' '}
              {purchase.createdAt
                ? new Date(purchase.createdAt).toLocaleDateString()
                : 'Not available'}
            </p>

            <div className="payment-details">
              <h4>Payment Details</h4>

              {purchase.transactions?.length > 0 ? (
                purchase.transactions.map((transaction) => (
                  <div key={transaction.id} className="transaction-row">
                    <p>
                      Payment: ₹{Number(transaction.amount).toFixed(2)}
                    </p>
                    <p>Status: {transaction.status}</p>
                    <p>
                      Reference: {transaction.gatewayReference || 'Not available'}
                    </p>
                  </div>
                ))
              ) : (
                <p>No payment transactions recorded.</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default LearnerPurchaseHistory
