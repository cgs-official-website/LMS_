import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import OrganisationExportButton from '../components/OrganisationExportButton'

const subscriptionPlans = [
  {
    name: 'Essential',
    icon: '🌱',
    description: 'For organisations starting their digital learning journey.',
    price: 'Demo plan',
    features: [
      'Core LMS access',
      'Basic user management',
      'Standard reports',
    ],
    
  },
  {
    name: 'Professional',
    icon: '⭐',
    description: 'For growing learning organisations.',
    price: 'Demo plan',
    features: [
      'Advanced LMS features',
      'Enhanced user management',
      'Detailed analytics',
    ],
    
  },
  {
    name: 'Enterprise',
    icon: '🚀',
    description: 'For larger organisations with extended needs.',
    price: 'Demo plan',
    features: [
      'Extended LMS capabilities',
      'Advanced organisation controls',
      'Comprehensive reporting',
    ],
    
  },
]

function OrganisationSubscription() {
  const navigate = useNavigate()
  const [selectedPlan, setSelectedPlan] = useState(() => {
    return localStorage.getItem('nexoraSelectedPlan') || 'Professional'
  })
  const [showPaymentConfirmation, setShowPaymentConfirmation] = useState(false)
const [pendingPlan, setPendingPlan] = useState('')

  const currentPlan = subscriptionPlans.find(
    (plan) => plan.name === selectedPlan
  )

  return (
    <div className="org-dashboard">

      <div className="org-dashboard-heading org-reports-heading">
        <div>
          <p className="org-login-label">BILLING</p>
          <h1>Subscription Management</h1>
          <p>View subscription plans, billing and subscription details.</p>
        </div>

        <OrganisationExportButton
          data={subscriptionPlans}
          fileName="subscription-details"
        />
      </div>

      {/* Selected Plan Preview */}
      <div className="org-user-management-card">
        <h2>Selected Subscription Plan</h2>

        <p style={{ marginTop: '12px' }}>
          Your selected plan:
          <strong style={{ color: '#493347', marginLeft: '8px' }}>
            {selectedPlan}
          </strong>
        </p>

        <span style={{
          display: 'inline-block',
          marginTop: '10px',
          padding: '7px 16px',
          backgroundColor: '#F1E7ED',
          color: '#493347',
          borderRadius: '20px',
          fontSize: '13px',
          fontWeight: '600',
        }}>
          {selectedPlan} Plan
        </span>

        <p style={{ marginTop: '12px', color: '#777' }}>
          This is a demonstration selection, not an active subscription.
        </p>
      </div>
      {/* Payment Confirmation Popup */}
{showPaymentConfirmation && (
  <div style={{
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(48, 35, 51, 0.6)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    padding: '20px',
  }}>
    <div style={{
      backgroundColor: '#FFFFFF',
      padding: '30px',
      borderRadius: '16px',
      width: '100%',
      maxWidth: '430px',
      textAlign: 'center',
      boxShadow: '0 15px 45px rgba(0,0,0,0.2)',
    }}>
      <div style={{ fontSize: '40px' }}>💳</div>

      <h2 style={{ color: '#493347', marginTop: '12px' }}>
        Confirm Your Subscription
      </h2>

      <p style={{ color: '#777', margin: '15px 0' }}>
        You have selected the following subscription plan:
      </p>

      <h2 style={{ color: '#C9825B' }}>
        {pendingPlan} Plan
      </h2>

      <p style={{ color: '#777', fontSize: '13px' }}>
        This is a demonstration selection. No payment will be collected yet.
      </p>

      <div style={{
        display: 'flex',
        gap: '12px',
        marginTop: '25px',
      }}>
        <button
          onClick={() => {
            setShowPaymentConfirmation(false)
            setPendingPlan('')
          }}
          style={{
            flex: 1,
            padding: '12px',
            border: '1px solid #493347',
            borderRadius: '8px',
            backgroundColor: '#FFFFFF',
            color: '#493347',
            cursor: 'pointer',
            fontWeight: '600',
          }}
        >
          Cancel
        </button>

        <button
          onClick={() => {
            setSelectedPlan(pendingPlan)
            localStorage.setItem('nexoraSelectedPlan', pendingPlan)
            setShowPaymentConfirmation(false)
            navigate('/organisation-admin/payments')
          }}
          style={{
            flex: 1,
            padding: '12px',
            border: 'none',
            borderRadius: '8px',
            backgroundColor: '#493347',
            color: '#FFFFFF',
            cursor: 'pointer',
            fontWeight: '600',
          }}
        >
          Proceed to Payment
        </button>
      </div>
    </div>
  </div>
)}


      {/* Plan Comparison */}
      <div className="org-plan-comparison">
        <h2>⚖️ Subscription Plan Comparison</h2>
        <p>Compare the available demonstration plans.</p>

        <div className="org-plan-grid">

          {subscriptionPlans.map((plan) => (
            <div
              key={plan.name}
              className="org-plan-card"
              style={{
                border: selectedPlan === plan.name
                  ? '2px solid #493347'
                  : '1px solid #E5D8D0',
                boxShadow: selectedPlan === plan.name
                  ? '0 10px 28px rgba(73, 51, 71, 0.16)'
                  : '0 4px 12px rgba(73, 51, 71, 0.05)',
                transform: selectedPlan === plan.name
                  ? 'translateY(-5px)'
                  : 'none',
                transition: 'all 0.3s ease',
                borderRadius: '14px',
              }}
            >
              <h3>{plan.icon} {plan.name}</h3>

              <p>{plan.description}</p>

              <h3 style={{ color: '#493347', marginTop: '15px' }}>
                {plan.price}
              </h3>

              <h4>Plan Features</h4>
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>

              <button
                onClick={() => {
                  setPendingPlan(plan.name)
                  setShowPaymentConfirmation(true)
                }}
                style={{
                  backgroundColor: selectedPlan === plan.name
                    ? '#C9825B'
                    : '#493347',
                  color: '#FFFFFF',
                  padding: '10px 18px',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  marginTop: '15px',
                }}
              >
                {selectedPlan === plan.name
                  ? '✓ Selected'
                  : `Select ${plan.name}`}
              </button>
            </div>
          ))}

        </div>

        <p className="org-plan-note">
        These are temporary demonstration plans. Actual plans and prices
        will be supplied by Super Admin.
        </p>
      </div>

      {/* Subscription Usage */}
      <div className="org-subscription-usage">
        <h2>📊 Subscription Usage Overview</h2>
        <p>Monitor your organisation's resource usage.</p>

        <div className="org-usage-grid">
          <div className="org-usage-card">
            <h3>👥 User Accounts</h3>
            <div className="org-usage-track"></div>
            <p>Usage data awaiting backend integration.</p>
          </div>

          

          <div className="org-usage-card">
            <h3>💾 Storage</h3>
            <div className="org-usage-track"></div>
            <p>Usage data awaiting backend integration.</p>
          </div>
        </div>

        <p className="org-usage-note">
          Actual usage limits will be displayed after backend integration.
        </p>
      </div>

      {/* Renewal Reminder */}
      <div className="org-renewal-reminder">
        <div className="org-renewal-icon">🔔</div>

        <div className="org-renewal-content">
          <h2>Subscription Renewal Reminder</h2>
          <p>
            Stay informed about subscription expiry and renewal dates.
          </p>
          <span className="org-renewal-status">
            Renewal information awaiting backend integration
          </span>
        </div>
      </div>

    </div>
  )
}

export default OrganisationSubscription
