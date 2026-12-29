
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerPaymentHistory.css'

function LearnerPaymentHistory() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchPayments = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/learner-payment-history')
      setPayments(response.data)
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load payment history.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPayments()
  }, [])

  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusClass = (status) => {
    switch (status) {
      case 'SUCCESS':
      case 'COMPLETED':
        return 'payment-success'
      case 'PENDING':
        return 'payment-pending'
      case 'FAILED':
      case 'CANCELLED':
        return 'payment-failed'
      default:
        return 'payment-default'
    }
  }

  const formatStatus = (status) => {
    return status?.replaceAll('_', ' ')
  }

  const totalPaid = payments.reduce((total, purchase) => {
    return total + purchase.transactions
      .filter(transaction => transaction.status === 'SUCCESS')
      .reduce((sum, transaction) => sum + Number(transaction.amount), 0)
  }, 0)

  const totalTransactions = payments.reduce(
    (total, purchase) => total + purchase.transactions.length,
    0
  )

  return (
    <div className="learner-payment-history">

      <div className="payment-history-header">
        <div>
          <h1>Payment History</h1>
          <p>View your course purchases and payment transactions.</p>
        </div>

        <button
          className="payment-refresh-btn"
          onClick={fetchPayments}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      <div className="payment-summary-grid">

        <div className="payment-summary-card">
          <span>Total Purchases</span>
          <h2>{payments.length}</h2>
        </div>

        <div className="payment-summary-card">
          <span>Successful Transactions</span>
          <h2>
            {payments.reduce(
              (total, purchase) =>
                total + purchase.transactions.filter(
                  transaction => transaction.status === 'SUCCESS'
                ).length,
              0
            )}
          </h2>
        </div>

        <div className="payment-summary-card">
          <span>Total Amount Paid</span>
          <h2>₹{totalPaid.toFixed(2)}</h2>
        </div>

      </div>

      <div className="payment-history-section">
        <h2>Transaction History</h2>
        <p className="payment-section-description">
          Details of all your course package purchases.
        </p>

        {error && (
          <div className="payment-error">{error}</div>
        )}

        {loading ? (
          <p className="payment-empty">Loading payment history...</p>
        ) : payments.length === 0 ? (
          <div className="payment-empty-card">
            <h3>No Payment History</h3>
            <p>Your course purchases will appear here.</p>
          </div>
        ) : (
          <div className="payment-list">

            {payments.map((purchase) => (
              <div className="payment-card" key={purchase.purchaseId}>

                <div className="payment-card-header">
                  <div>
                    <h3>{purchase.courseName}</h3>
                    <p>{purchase.packageName}</p>
                  </div>

                  <h3 className="payment-amount">
                    ₹{Number(purchase.amount).toFixed(2)}
                  </h3>
                </div>

                <div className="payment-purchase-info">
                  <span>
                    Purchase Date: {formatDate(purchase.purchaseDate)}
                  </span>

                  <span>
                    Purchase Status: {formatStatus(purchase.purchaseStatus)}
                  </span>
                </div>

                <div className="payment-transactions">

                  <h4>Transactions</h4>

                  {purchase.transactions.length === 0 ? (
                    <p className="payment-no-transaction">
                      No payment transaction recorded yet.
                    </p>
                  ) : (
                    purchase.transactions.map((transaction) => (
                      <div
                        className="transaction-row"
                        key={transaction.transactionId}
                      >

                        <div className="transaction-details">
                          <strong>Transaction ID</strong>
                          <span>{transaction.transactionId}</span>

                          <strong>Gateway Reference</strong>
                          <span>
                            {transaction.gatewayReference || 'Not available'}
                          </span>

                          <span className="transaction-date">
                            {formatDate(transaction.paymentDate)}
                          </span>
                        </div>

                        <div className="transaction-right">
                          <strong>
                            ₹{Number(transaction.amount).toFixed(2)}
                          </strong>

                          <span className={`payment-status ${getStatusClass(transaction.status)}`}>
                            {formatStatus(transaction.status)}
                          </span>
                        </div>

                      </div>
                    ))
                  )}

                </div>

              </div>
            ))}

          </div>
        )}
      </div>

    </div>
  )
}

export default LearnerPaymentHistory
