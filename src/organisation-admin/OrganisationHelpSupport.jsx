import { useState } from 'react'

function OrganisationHelpSupport() {
  const [openFaq, setOpenFaq] = useState(null)
  const [faqSearch, setFaqSearch] = useState('')
  const [supportForm, setSupportForm] = useState({
    name: '',
    email: '',
    category: 'General Enquiry',
    subject: '',
    message: '',
  })
  
  const [supportSubmitted, setSupportSubmitted] = useState(false)
  const [activeSupportCategory, setActiveSupportCategory] = useState(null)
  const handleSupportSubmit = (e) => {
    e.preventDefault()
    setSupportSubmitted(true)
  }
    const supportCategories = [
      {
        title: 'Help Centre',
        icon: '📖',
        description: 'Find guidance for using the Organisation Admin panel.',
      },
      {
        title: 'Frequently Asked Questions',
        icon: '❓',
        description: 'Explore answers to common questions.',
      },
      {
        title: 'Contact Support',
        icon: '✉️',
        description: 'Get assistance with account and organisation queries.',
      },
      {
        title: 'Technical Assistance',
        icon: '🛠️',
        description: 'Find help with technical issues and troubleshooting.',
      },
    ]
    const faqItems = [
      {
        question: 'How can I manage organisation users?',
        answer: 'Open User Management to view, search, filter and manage organisation members.',
      },
      {
        question: 'How can I manage courses and academic details?',
        answer: 'Open Academic Management to access the available academic management features.',
      },
      {
        question: 'Where can I view subscription details?',
        answer: 'Visit the Subscription module to review your organisation subscription information.',
      },
      {
        question: 'How can I download organisation reports?',
        answer: 'Open the Reports module and use the available export option to download report data.',
      },
      {
        question: 'Where can I view organisation activities?',
        answer: 'Visit Activity Log to review the available organisation activity records.',
      },
    ]
    const filteredFaqItems = faqItems.filter((faq) =>
      faq.question.toLowerCase().includes(faqSearch.toLowerCase()) ||
      faq.answer.toLowerCase().includes(faqSearch.toLowerCase())
    )
  
    return (
      <div className="org-dashboard">
        <div className="org-dashboard-heading">
          <div>
            <p className="org-login-label">SUPPORT</p>
            <h1>Help & Support</h1>
            <p>Find assistance for your Organisation Admin workspace.</p>
          </div>
        </div>
  
        <div className="org-user-management-card">
          <h2>How can we help?</h2>
          <p>
            Explore the support categories below.
            Support requests will be enabled after backend integration.
          </p>
        </div>
  
        <div className="org-user-category-grid">
          {supportCategories.map((category) => (
            <div
            className={`org-user-category org-help-category-card ${
              activeSupportCategory === category.title ? 'active' : ''
            }`}
            key={category.title}
            onClick={() => setActiveSupportCategory(category.title)}
          >
              <span>{category.icon}</span>
              <h3>{category.title}</h3>
              <p>{category.description}</p>
            </div>
          ))}
        </div>
        {activeSupportCategory === 'Help Centre' && (
  <div className="org-help-centre-section">
    <h2>📖 NEXORA Help Centre</h2>
    <p>Welcome to the Organisation Admin help centre. Use these guides to understand your workspace.</p>

    <div className="org-help-guide-grid">
      <div className="org-help-guide-card">
        <span>👥</span>
        <h3>User Management</h3>
        <p>Learn how to view, search, filter and manage organisation members.</p>
      </div>

      <div className="org-help-guide-card">
        <span>📚</span>
        <h3>Academic Management</h3>
        <p>Understand how to manage academic information, courses and learning activities.</p>
      </div>

      <div className="org-help-guide-card">
        <span>💳</span>
        <h3>Subscription & Payments</h3>
        <p>Find information about subscription plans and payment records.</p>
      </div>

      <div className="org-help-guide-card">
        <span>📊</span>
        <h3>Reports & Activity</h3>
        <p>Learn how to review organisation reports and activity records.</p>
      </div>
    </div>
  </div>
)}
{activeSupportCategory === 'Technical Assistance' && (
  <div className="org-help-technical-section">
    <h2>🛠️ Technical Assistance</h2>
    <p>Find basic troubleshooting guidance for your NEXORA workspace.</p>

    <div className="org-help-guide-grid">
      <div className="org-help-guide-card">
        <span>🔐</span>
        <h3>Login Issues</h3>
        <p>Check your login credentials and confirm that your account has the required access.</p>
      </div>

      <div className="org-help-guide-card">
        <span>🌐</span>
        <h3>Page Loading Issues</h3>
        <p>Check your internet connection and refresh the page.</p>
      </div>

      <div className="org-help-guide-card">
        <span>📁</span>
        <h3>Export Issues</h3>
        <p>Check whether your browser allows file downloads and try exporting again.</p>
      </div>

      <div className="org-help-guide-card">
        <span>⚙️</span>
        <h3>General Technical Issues</h3>
        <p>Record the issue details and contact the support team for assistance.</p>
      </div>
    </div>
  </div>
)}
        {activeSupportCategory === 'Contact Support' && (
  <div className="org-help-contact-section">
  <h2>Contact Support</h2>
  <p>Submit your query and let us know how we can assist you.</p>

  {supportSubmitted ? (
    <div className="org-help-success">
      <span>✅</span>
      <h3>Support Request Submitted!</h3>
      <p>Your demo request has been recorded on this page.</p>
      <button
        type="button"
        onClick={() => {
          setSupportSubmitted(false)
          setSupportForm({
            name: '',
            email: '',
            category: 'General Enquiry',
            subject: '',
            message: '',
          })
        }}
      >
        Submit Another Request
      </button>
    </div>
  ) : (
    <form onSubmit={handleSupportSubmit}>
      <div className="org-help-form-grid">
        <div>
          <label>Full Name</label>
          <input
            type="text"
            placeholder="Enter your name"
            value={supportForm.name}
            onChange={(e) =>
              setSupportForm({ ...supportForm, name: e.target.value })
            }
            required
          />
        </div>

        <div>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={supportForm.email}
            onChange={(e) =>
              setSupportForm({ ...supportForm, email: e.target.value })
            }
            required
          />
        </div>

        <div>
          <label>Support Category</label>
          <select
            value={supportForm.category}
            onChange={(e) =>
              setSupportForm({ ...supportForm, category: e.target.value })
            }
          >
            <option>General Enquiry</option>
            <option>Account Issue</option>
            <option>Subscription Query</option>
            <option>Technical Issue</option>
            <option>Academic Management</option>
          </select>
        </div>

        <div>
          <label>Subject</label>
          <input
            type="text"
            placeholder="Enter subject"
            value={supportForm.subject}
            onChange={(e) =>
              setSupportForm({ ...supportForm, subject: e.target.value })
            }
            required
          />
        </div>
      </div>

      <div className="org-help-message-field">
        <label>Describe Your Issue</label>
        <textarea
          placeholder="Explain how we can help you..."
          value={supportForm.message}
          onChange={(e) =>
            setSupportForm({ ...supportForm, message: e.target.value })
          }
          required
        />
      </div>

      <button type="submit" className="org-help-submit-btn">
        Submit Support Request →
      </button>
    </form>
  )}
  </div>
)}
        {activeSupportCategory === 'Frequently Asked Questions' && (
  <div className="org-help-faq-section">
          <h2>Frequently Asked Questions</h2>
          <p>Find quick answers to common organisation administration questions.</p>
          <div className="org-help-faq-search">
  <input
    type="text"
    placeholder="🔍 Search frequently asked questions..."
    value={faqSearch}
    onChange={(e) => setFaqSearch(e.target.value)}
  />
  {faqSearch && (
  <button
    type="button"
    className="org-help-faq-clear"
    onClick={() => {
      setFaqSearch('')
      setOpenFaq(null)
    }}
  >
    Clear Search
  </button>
)}
</div>

          <div className="org-help-faq-list">
          {filteredFaqItems.length > 0 ? (
  filteredFaqItems.map((faq, index) => (
    <div className="org-help-faq-item" key={index}>
      <button
        type="button"
        onClick={() =>
          setOpenFaq(openFaq === index ? null : index)
        }
      >
        <span>{faq.question}</span>
        <span>{openFaq === index ? '−' : '+'}</span>
      </button>

      {openFaq === index && (
        <p>{faq.answer}</p>
      )}
    </div>
  ))
) : (
  <div className="org-help-faq-empty">
    <span>🔍</span>
    <h3>No Matching FAQs Found</h3>
    <p>Try searching with a different keyword.</p>
  </div>
)}
          </div>
          </div>
)}
      </div>
    )
  }
  
  export default OrganisationHelpSupport