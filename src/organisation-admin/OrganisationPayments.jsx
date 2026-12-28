import { useState, useEffect } from 'react'
import OrganisationExportButton from '../components/OrganisationExportButton'
function PaymentSuccessPage({ payment, onBack }) {
  return (
    <div className="org-dashboard">
      <div className="org-payment-success">
        <div className="org-payment-success-icon">✓</div>

        <p className="org-login-label">DEMO TRANSACTION</p>
        <h1>Payment Successful!</h1>

        <p>Your demo payment confirmation was recorded.</p>

        <div className="org-payment-success-details">
          <p><strong>Transaction ID:</strong> {payment.id}</p>
          <p><strong>Plan:</strong> {payment.plan}</p>
          <p><strong>Payment Method:</strong> {payment.method}</p>
          <p><strong>Amount:</strong> {payment.amount}</p>
          <p><strong>Date:</strong> {payment.date}</p>
          <p><strong>Status:</strong> Demo Success</p>
        </div>

        <p className="org-payment-note">
          This is a simulated transaction. No real money was charged
          and no subscription has been activated.
        </p>

        <button type="button" onClick={onBack}>
          Back to Payment Management
        </button>
      </div>
    </div>
  )
}
function PaymentConfirmationPage({
  plan,
  method,
  onConfirm,
  onBack
}) {
  return (
    <div className="org-dashboard">
      <div className="org-payment-success">
        <p className="org-login-label">PAYMENT REVIEW</p>

        <h1>Confirm Your Payment</h1>

        <p>Please review your subscription details before continuing.</p>

        <div className="org-payment-success-details">
          <p><strong>Subscription Plan:</strong> {plan}</p>
          <p><strong>Payment Method:</strong> {method}</p>
          <p><strong>Amount:</strong> To be configured by Super Admin</p>
        </div>

        <p className="org-payment-note">
          This is a demo checkout. No real payment will be processed.
        </p>

        <button type="button" onClick={onBack}>
          Go Back
        </button>

        <button type="button" onClick={onConfirm}>
          Confirm Payment
        </button>
      </div>
    </div>
  )
}
function OrganisationPayments() {
  const [selectedPlan] = useState(
    () => localStorage.getItem('nexoraSelectedPlan') || 'Professional'
  )
  
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [upiId, setUpiId] = useState('')
const [cardholderName, setCardholderName] = useState('')
const [selectedBank, setSelectedBank] = useState('')
const [showConfirmation, setShowConfirmation] = useState(false)
const [paymentResult, setPaymentResult] = useState(null)
useEffect(() => {
  if (showConfirmation || paymentResult) {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }
}, [showConfirmation, paymentResult])
  const [demoPayments, setDemoPayments] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('nexoraDemoPayments') || '[]')
    } catch {
      return []
    }
  })

  const [message, setMessage] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [planFilter, setPlanFilter] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')
  const filteredPayments = demoPayments.filter((payment) => {
    const matchesStatus =
      statusFilter === 'All' || payment.status === statusFilter
  
      const searchValue = searchTerm.trim().toLowerCase()

      const matchesSearch =
  payment.id?.toLowerCase().includes(searchValue) ||
  payment.plan?.toLowerCase().includes(searchValue) ||
  payment.method?.toLowerCase().includes(searchValue)

const matchesPlan =
  planFilter === 'All' || payment.plan === planFilter

return matchesStatus && matchesSearch && matchesPlan
  })

      function handleDemoPayment() {
        if (paymentMethod === 'UPI') {
          if (!upiId.trim()) {
            setMessage('Please enter your demo UPI ID.')
            return
          }
      
          if (!/^[^\s@]+@[^\s@]+$/.test(upiId.trim())) {
            setMessage('Please enter a valid UPI ID format.')
            return
          }
        }
      
        if (paymentMethod === 'Card' && !cardholderName.trim()) {
          setMessage('Please enter the demo cardholder name.')
          return
        }
      
        if (paymentMethod === 'Net Banking' && !selectedBank) {
          setMessage('Please select your bank.')
          return
        }
      
        setMessage('')
        setShowConfirmation(true)
      }
      function confirmDemoPayment() {
        const attempt = {
          id: `DEMO-${Date.now()}`,
          plan: selectedPlan,
          method: paymentMethod,
          details: {
            upiId: paymentMethod === 'UPI' ? upiId : '',
            cardholderName: paymentMethod === 'Card' ? cardholderName : '',
            bank: paymentMethod === 'Net Banking' ? selectedBank : ''
          },
          status: 'DEMO_SUCCESS',
          amount: 'To be configured by Super Admin',
          date: new Date().toLocaleString()
        }
      
        const updatedPayments = [attempt, ...demoPayments]
      
        setDemoPayments(updatedPayments)
      
        localStorage.setItem(
          'nexoraDemoPayments',
          JSON.stringify(updatedPayments)
        )
      
        setPaymentResult(attempt)
        setShowConfirmation(false)
      
        setUpiId('')
        setCardholderName('')
        setSelectedBank('')
        setMessage('')
      }

      return (
        <div>
          {paymentResult ? (
  <PaymentSuccessPage
    payment={paymentResult}
    onBack={() => setPaymentResult(null)}
  />
) : showConfirmation ? (
  <PaymentConfirmationPage
    plan={selectedPlan}
    method={paymentMethod}
    onConfirm={confirmDemoPayment}
    onBack={() => setShowConfirmation(false)}
  />
) : (
  <div className="org-dashboard">

      <div className="org-dashboard-heading org-reports-heading">
        <div>
          <p className="org-login-label">FINANCE</p>
          <h1>Payment Management</h1>
          <p>Manage subscription payment attempts and payment records.</p>
        </div>

        <OrganisationExportButton
          data={demoPayments}
          fileName="payment-records"
        />
      </div>

      <div className="org-user-management-card">
        <h2>💳 Subscription Checkout</h2>
        <p>Review your selected subscription plan.</p>

        <div className="org-payment-status-grid">
          <div className="org-payment-status-card">
            <span>📦</span>
            <h3>Selected Plan</h3>
            <p>{selectedPlan}</p>
          </div>

          <div className="org-payment-status-card">
            <span>💰</span>
            <h3>Plan Price</h3>
            <p>To be provided by Super Admin</p>
          </div>
        </div>

        <h3>Select Payment Method</h3>

        <div className="org-payment-status-grid">
          {['UPI', 'QR Code', 'Card', 'Net Banking'].map(method => (
            <button
              key={method}
              type="button"
              onClick={() => {
                setPaymentMethod(method)
                setMessage('')
              }}
              style={{
                padding: '18px',
                borderRadius: '12px',
                border: paymentMethod === method
                  ? '2px solid #493347'
                  : '1px solid #D9C8BD',
                background: paymentMethod === method
                  ? '#F7F1EC'
                  : '#FFFFFF',
                color: '#302333',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              {method === 'UPI' && '📱 '}
              {method === 'QR Code' && '▦ '}
              {method === 'Card' && '💳 '}
              {method === 'Net Banking' && '🏦 '}
              {method}
              {paymentMethod === method && ' ✓'}
            </button>
          ))}
        </div>

        <div
          style={{
            marginTop: '20px',
            padding: '18px',
            borderRadius: '12px',
            background: '#F7F1EC'
          }}
        >
          <h3>{paymentMethod} Payment</h3>

          {paymentMethod === 'UPI' && (
  <div className="org-payment-method-details">
    <h3>UPI Payment</h3>
    <p>UPI checkout will be enabled after payment gateway integration.</p>

    <label>Demo UPI ID</label>
<input
  type="text"
  placeholder="Enter your demo UPI ID"
  value={upiId}
  onChange={(e) => setUpiId(e.target.value)}
/>

    <p className="org-payment-note">
      Demo preview only. No real payment can be made here.
    </p>
  </div>
)}

{paymentMethod === 'QR Code' && (
  <div className="org-payment-method-details">
    <h3>QR Code Payment</h3>
    <div className="org-qr-placeholder">
      <span>QR</span>
      <p>QR code preview</p>
    </div>
    <p className="org-payment-note">
      The official payment QR code will appear after gateway integration.
    </p>
  </div>
)}

{paymentMethod === 'Card' && (
  <div className="org-payment-method-details">
    <h3>Card Payment</h3>

    <label>Demo Cardholder Name</label>
<input
  type="text"
  placeholder="Enter demo cardholder name"
  value={cardholderName}
  onChange={(e) => setCardholderName(e.target.value)}
/>

    <label>Card Number</label>
    <input type="text" placeholder="Available after gateway integration" disabled />

    <p className="org-payment-note">
      Secure card checkout will be provided by an authorised payment gateway.
      Do not enter real card details in this demo.
    </p>
  </div>
)}

{paymentMethod === 'Net Banking' && (
  <div className="org-payment-method-details">
    <h3>Net Banking</h3>

    <label>Select Your Bank</label>
<select
  value={selectedBank}
  onChange={(e) => setSelectedBank(e.target.value)}
>
  <option value="">Choose your bank</option>
  <option value="SBI">State Bank of India</option>
  <option value="HDFC">HDFC Bank</option>
  <option value="ICICI">ICICI Bank</option>
  <option value="Axis">Axis Bank</option>
  <option value="Canara">Canara Bank</option>
  <option value="Kotak">Kotak Mahindra Bank</option>
</select>

    <p className="org-payment-note">
      Bank selection and secure checkout will be handled by the authorised
      payment gateway.
    </p>
  </div>
)}
        </div>

        <button
          type="button"
          onClick={handleDemoPayment}
          style={{
            marginTop: '20px',
            padding: '13px 24px',
            background: '#493347',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '10px',
            cursor: 'pointer',
            fontWeight: '600'
          }}
        >
          Continue to Payment Confirmation
        </button>

        {message && (
          <p style={{ marginTop: '15px', color: '#493347' }}>
            {message}
          </p>
        )}
        

        <p className="org-usage-note">
          Demonstration only. This does not transfer money, activate a
          subscription, or notify Super Admin.
        </p>
      </div>

      <div className="org-user-category-grid">
        <div className="org-user-category">
          <span>💳</span>
          <h3>Total Payments</h3>
          <p>{demoPayments.length} total demo transactions</p>
        </div>

        <div className="org-user-category">
  <span>✅</span>
  <h3>Successful Payments</h3>
  <p>
    {demoPayments.filter(
      payment => payment.status === 'DEMO_SUCCESS'
    ).length} demo successes
  </p>
</div>

<div className="org-user-category">
  <span>⏳</span>
  <h3>Pending Payments</h3>
  <p>
    {demoPayments.filter(
      payment => payment.status === 'DEMO_PENDING'
    ).length} pending attempts
  </p>
</div>
      </div>

      <div className="org-user-management-card">
      <h2>🔎 Transaction Search</h2>

<div className="org-transaction-search">
  <input
    type="text"
    placeholder="Search by ID, plan, or payment method..."
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
  />

  <button
    type="button"
    onClick={() => setSearchTerm('')}
    disabled={!searchTerm}
  >
    Clear Search
  </button>
</div>

        <h2 style={{ marginTop: '25px' }}>Payment History</h2>
        <div className="org-payment-filters">
        {['All', 'DEMO_SUCCESS', 'DEMO_PENDING'].map((status) => (
    <button
      key={status}
      className={statusFilter === status ? 'active' : ''}
      onClick={() => setStatusFilter(status)}
    >
      {status === 'All'
  ? 'All Payments'
  : status === 'DEMO_SUCCESS'
    ? 'Demo Success'
    : 'Demo Pending'}
    </button>
  ))}
</div>
<div className="org-plan-filter">
  <label htmlFor="paymentPlanFilter">Filter by Plan:</label>
  <select
    id="paymentPlanFilter"
    value={planFilter}
    onChange={(e) => setPlanFilter(e.target.value)}
  >
    <option value="All">All Plans</option>
    <option value="Essential">Essential</option>
    <option value="Professional">Professional</option>
    <option value="Enterprise">Enterprise</option>
  </select>
</div>

{filteredPayments.length === 0 ? (
  <div className="org-no-transactions">
  <span>🔍</span>
  <h3>No Transactions Found</h3>
  <p>
    No payment records match your search or selected filter.
  </p>
  <button
    type="button"
    onClick={() => {
      setSearchTerm('')
      setStatusFilter('All')
      setPlanFilter('All')
    }}
  >
    Clear Filters
  </button>
</div>
) : (
  filteredPayments.map(payment => (
    <div
    key={payment.id}
    className="org-payment-history-item"
    style={{
                padding: '15px',
                marginTop: '12px',
                border: '1px solid #D9C8BD',
                borderRadius: '10px'
              }}
            >
              <p><strong>Reference:</strong> {payment.id}</p>
              <p><strong>Plan:</strong> {payment.plan}</p>
              <p><strong>Method:</strong> {payment.method}</p>
              <p>
  <strong>Status:</strong>{' '}
  <span
    className={
      payment.status === 'DEMO_SUCCESS'
        ? 'org-payment-status-success'
        : 'org-payment-status-pending'
    }
  >
    {payment.status === 'DEMO_SUCCESS'
      ? 'Demo Success'
      : 'Demo Pending'}
  </span>
</p>
              {payment.method === 'UPI' && payment.details?.upiId && (
  <p>
    <strong>UPI ID:</strong> {payment.details.upiId}
  </p>
)}

{payment.method === 'Card' && payment.details?.cardholderName && (
  <p>
    <strong>Cardholder:</strong> {payment.details.cardholderName}
  </p>
)}

{payment.method === 'Net Banking' && payment.details?.bank && (
  <p>
    <strong>Bank:</strong> {payment.details.bank}
  </p>
)}
              <p><strong>Date:</strong> {payment.date}</p>
            </div>
          ))
        )}
      </div>

      <div className="org-invoice-preview">
        <div className="org-invoice-header">
          <h2>🧾 Invoice Preview</h2>
          <span>Awaiting verified payment</span>
        </div>

        <div className="org-invoice-body">
          <p><strong>Invoice Number:</strong> Not generated</p>
          <p><strong>Organisation:</strong> Organisation details pending</p>
          <p><strong>Plan:</strong> {selectedPlan}</p>
          <p><strong>Amount:</strong> To be configured by Super Admin</p>
          <p><strong>Payment Reference:</strong> Not available</p>
        </div>

        <p className="org-invoice-note">
          An invoice can be generated after the payment is verified by the
          backend.
        </p>
      </div>

      </div>
    )}
  </div>
  )
}

export default OrganisationPayments
