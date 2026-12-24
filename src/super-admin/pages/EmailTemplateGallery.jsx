import { useEffect, useMemo, useState } from 'react'
import { Modal, PageHeader, StatCard, StatusBadge, Toast } from '../components/UI.jsx'
import { apiRequest } from '../../services/api.js'

const CATEGORY_ORDER = ['Account', 'Subscription', 'Payment', 'Notifications']
const CATEGORY_ICONS = {
  Account: 'A',
  Subscription: 'S',
  Payment: 'P',
  Notifications: 'N',
}
const EDIT_CATEGORIES = ['Account', 'Subscription', 'Payment', 'Notifications', 'Learning', 'Billing']
const fromApi = (template) => ({
  ...template,
  category: String(template.category || '').toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase()),
  status: String(template.status || '').toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase()),
})

function getGalleryCategory(template) {
  if (CATEGORY_ORDER.includes(template.category)) return template.category
  if (template.category === 'Learning') return 'Notifications'
  if (template.category === 'Billing') {
    return /subscription|renewal/i.test(`${template.name} ${template.trigger}`) ? 'Subscription' : 'Payment'
  }
  return 'Notifications'
}

function getDescription(template) {
  const descriptions = {
    'Welcome Learner': 'A warm first touch that welcomes new learners and points them toward their next step.',
    'Course Enrolment': 'Confirms a successful enrolment and helps learners jump straight into their course.',
    'Subscription Renewal': 'A timely reminder that keeps organisation access and subscription renewals on track.',
    'Password Assistance': 'A clear, reassuring password reset message with a secure recovery action.',
    'Payment Receipt': 'Confirms a successful payment and gives learners a quick route to their receipt.',
  }
  return descriptions[template.name] || `Automated ${String(template.trigger || 'platform').toLowerCase()} email for the NEXORA community.`
}

function getCtaLabel(template) {
  const actions = {
    'Welcome Learner': 'Explore courses',
    'Course Enrolment': 'Start learning',
    'Subscription Renewal': 'Review subscription',
    'Password Assistance': 'Reset password',
    'Payment Receipt': 'View receipt',
  }
  return actions[template.name] || 'Open NEXORA'
}

function getSupportingCopy(template) {
  const copy = {
    'Welcome Learner': 'Your account is ready. Discover courses selected to help you build skills and keep learning at your own pace.',
    'Course Enrolment': 'Your course is now part of your learning space. You can return to your lessons and track your progress whenever you are ready.',
    'Subscription Renewal': 'Your organisation access is important to us. Review your plan details and renewal options before the current term ends.',
    'Password Assistance': 'For your security, this password reset link is personal to you. If you did not request a reset, you can safely ignore this email.',
    'Payment Receipt': 'Your payment has been recorded. Keep this message for your records or open your account to review the transaction details.',
  }
  return copy[template.name] || 'Sign in to your NEXORA account to view the latest details and manage your learning experience.'
}

const SAMPLE_VARIABLES = {
  name: 'Alex Morgan',
  organisationName: 'Northstar College',
  planName: 'Growth Plan',
  startsAt: '1 Jan 2027',
  endsAt: '31 Dec 2027',
  seatsAllocated: '250',
  onboardingFee: '2,500',
  amount: '2,500',
  currency: 'INR',
  providerReference: 'TEST-REF-0001',
  rejectionReason: 'Profile needs more detail',
  activationLink: 'https://nexora.example/activate-instructor?token=sample',
  course: 'Applied Machine Learning',
}

function sampleVariables(template) {
  return Object.fromEntries((template.variables || []).map((key) => [
    key,
    SAMPLE_VARIABLES[key] ?? 'Sample value',
  ]))
}

function createBlankTemplate(config) {
  return Object.fromEntries(config.fields.map((field) => [
    field.name,
    field.name === 'category' ? 'Account' : field.name === 'status' ? 'Draft' : '',
  ]))
}

function renderTemplateBody(body) {
  return String(body || '').split(/\n+/).map((line, index) => line.trim() && <p key={`${index}-${line}`}>{line}</p>)
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  )
}

export default function EmailTemplateGallery({ config }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sortKey, setSortKey] = useState('name')
  const [sortDirection, setSortDirection] = useState('asc')
  const [formOpen, setFormOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState(null)
  const [previewTemplate, setPreviewTemplate] = useState(null)
  const [form, setForm] = useState({})
  const [toast, setToast] = useState('')
  const [testRecipient, setTestRecipient] = useState('')
  const [sendingTest, setSendingTest] = useState(false)

  async function loadTemplates() {
    try {
      setLoading(true)
      setError('')
      const data = await apiRequest('/super-admin/email-templates')
      setRows((data.templates || []).map(fromApi))
    } catch (requestError) {
      setError(requestError.message || 'Unable to load email templates')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadTemplates() }, [])

  const categoryCounts = useMemo(() => {
    const counts = Object.fromEntries(CATEGORY_ORDER.map((category) => [category, 0]))
    rows.forEach((template) => {
      const category = getGalleryCategory(template)
      counts[category] = (counts[category] || 0) + 1
    })
    return counts
  }, [rows])

  const filteredTemplates = useMemo(() => {
    const term = search.trim().toLowerCase()
    return rows
      .filter((template) => {
        const searchable = `${template.name} ${template.category} ${template.trigger} ${template.subject} ${getDescription(template)}`.toLowerCase()
        return !term || searchable.includes(term)
      })
      .filter((template) => activeCategory === 'All' || getGalleryCategory(template) === activeCategory)
      .filter((template) => statusFilter === 'All' || template.status === statusFilter)
      .sort((first, second) => {
        const firstValue = sortKey === 'galleryCategory' ? getGalleryCategory(first) : first[sortKey]
        const secondValue = sortKey === 'galleryCategory' ? getGalleryCategory(second) : second[sortKey]
        return String(firstValue || '').localeCompare(String(secondValue || ''), undefined, { sensitivity: 'base' })
          * (sortDirection === 'asc' ? 1 : -1)
      })
  }, [rows, search, activeCategory, statusFilter, sortKey, sortDirection])

  const activeCount = rows.filter((template) => template.status === 'Active').length

  function openCreate() {
    setEditingTemplate(null)
    setForm(createBlankTemplate(config))
    setFormOpen(true)
  }

  function openEdit(template) {
    setEditingTemplate(template)
    setForm(Object.fromEntries(config.fields.map((field) => [field.name, template[field.name] ?? ''])))
    setPreviewTemplate(null)
    setFormOpen(true)
  }

  function updateField(event) {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  async function sendTestEmail() {
    const recipient = testRecipient.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      setError('Enter a valid recipient email for the test send.')
      return
    }
    try {
      setSendingTest(true)
      setError('')
      const data = await apiRequest(`/super-admin/email-templates/${previewTemplate.id}/send`, {
        method: 'POST',
        body: JSON.stringify({
          recipientEmail: recipient,
          variables: sampleVariables(previewTemplate),
        }),
      })
      setToast(`Test email sent to ${recipient} (${data.delivery?.status || 'SENT'})`)
    } catch (requestError) {
      setError(requestError.message || 'Test email could not be sent')
    } finally {
      setSendingTest(false)
    }
  }

  async function saveTemplate(event) {
    event.preventDefault()
    const name = String(form.name || '').trim()
    if (!name || !String(form.subject || '').trim() || !String(form.body || '').trim()) return

    const updatedTemplate = {
      ...form,
      name,
      category: String(form.category || '').toUpperCase(),
      status: String(form.status || 'Draft').toUpperCase(),
      subject: String(form.subject).trim(),
      body: String(form.body).trim(),
    }
    try {
      setError('')
      const data = await apiRequest(editingTemplate ? `/super-admin/email-templates/${editingTemplate.id}` : '/super-admin/email-templates', {
        method: editingTemplate ? 'PUT' : 'POST',
        body: JSON.stringify(updatedTemplate),
      })
      setToast(data.message || `${name} saved`)
      await loadTemplates()
      setFormOpen(false)
    } catch (requestError) {
      setError(requestError.message || 'Unable to save email template')
    }
  }

  return (
    <div className="sa-dashboard sa-email-gallery">
      <PageHeader
        eyebrow="COMMUNICATIONS"
        title="Email Template Gallery"
        description="Manage email templates and send real deliveries through the configured provider."
        status={loading ? 'Loading' : error ? 'Connection Error' : 'Live Data'}
        action={<button type="button" className="sa-primary-button" onClick={openCreate}>+ Create Template</button>}
      />

      <section className="sa-metrics sa-metrics--preview sa-email-gallery-metrics">
        <StatCard label="Email Templates" value={rows.length} note="Database records" />
        <StatCard label="Active Templates" value={activeCount} note="Eligible for automatic delivery" />
        <StatCard label="Categories" value={CATEGORY_ORDER.filter((category) => categoryCounts[category] > 0).length} note="Configured template categories" />
      </section>
      {error && <p className="sa-form-error" role="alert">{error}</p>}

      <div className="sa-email-gallery-toolbar">
        <div className="sa-email-category-tabs" role="tablist" aria-label="Email template categories">
          <button type="button" role="tab" aria-selected={activeCategory === 'All'} className={activeCategory === 'All' ? 'sa-tab sa-tab--active' : 'sa-tab'} onClick={() => setActiveCategory('All')}>
            All templates <span>{rows.length}</span>
          </button>
          {CATEGORY_ORDER.map((category) => (
            <button type="button" role="tab" aria-selected={activeCategory === category} className={activeCategory === category ? 'sa-tab sa-tab--active' : 'sa-tab'} key={category} onClick={() => setActiveCategory(category)}>
              {category} <span>{categoryCounts[category]}</span>
            </button>
          ))}
        </div>
        <div className="sa-toolbar-controls">
          <label className="sa-search-control">
            <span>Search templates</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, subject or trigger..." />
          </label>
          <label className="sa-filter-control">
            <span>Status</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option>All</option><option>Active</option><option>Inactive</option><option>Draft</option>
            </select>
          </label>
          <label className="sa-filter-control">
            <span>Sort field</span>
            <select value={sortKey} onChange={(event) => setSortKey(event.target.value)}>
              <option value="name">Template name</option><option value="galleryCategory">Category</option><option value="status">Status</option><option value="trigger">Delivery trigger</option>
            </select>
          </label>
          <label className="sa-filter-control">
            <span>Sort order</span>
            <select value={sortDirection} onChange={(event) => setSortDirection(event.target.value)}>
              <option value="asc">A to Z</option><option value="desc">Z to A</option>
            </select>
          </label>
        </div>
      </div>

      <div className="sa-email-gallery-heading">
        <div>
          <p className="sa-eyebrow">{activeCategory === 'All' ? 'THE TEMPLATE LIBRARY' : `${activeCategory.toUpperCase()} TEMPLATES`}</p>
          <h2>{activeCategory === 'All' ? 'Designed for every moment' : `${activeCategory} emails`}</h2>
        </div>
        <span>{filteredTemplates.length} {filteredTemplates.length === 1 ? 'template' : 'templates'}</span>
      </div>

      {loading ? <p>Loading email templates...</p> : <section className="sa-email-template-grid" aria-label="Email template cards">
        {filteredTemplates.map((template) => {
          const category = getGalleryCategory(template)
          return (
            <article className="sa-email-template-card" key={template.id}>
              <div className="sa-email-card-top">
                <div className={`sa-email-template-icon sa-email-template-icon--${category.toLowerCase()}`}>
                  <MailIcon />
                </div>
                <StatusBadge value={template.status} />
              </div>
              <div className="sa-email-card-category">
                <span>{CATEGORY_ICONS[category]}</span>
                {category}
              </div>
              <h3>{template.name}</h3>
              <p className="sa-email-card-description">{getDescription(template)}</p>
              <div className="sa-email-card-meta">
                <span>SUBJECT</span>
                <strong>{template.subject}</strong>
              </div>
              <div className="sa-email-card-trigger">
                <span>Triggered by</span>
                <strong>{template.trigger}</strong>
              </div>
              <div className="sa-email-card-actions">
                <button type="button" className="sa-modal-cancel" onClick={() => setPreviewTemplate(template)}>Preview email</button>
                <button type="button" className="sa-primary-button" onClick={() => openEdit(template)}>Edit template</button>
              </div>
            </article>
          )
        })}
        {filteredTemplates.length === 0 && (
          <div className="sa-email-gallery-empty">
            <div className="sa-email-empty-icon"><MailIcon /></div>
            <strong>No templates found</strong>
            <p>Try another category or search term, or create a new template.</p>
          </div>
        )}
      </section>}

      <Modal open={Boolean(previewTemplate)} title={previewTemplate?.name || 'Email Preview'} eyebrow="LIVE PREVIEW · SAMPLE CONTENT" onClose={() => setPreviewTemplate(null)} size="wide">
        {previewTemplate && (
          <div className="sa-email-preview-shell">
            <div className="sa-email-preview-subject">
              <span>Subject</span>
              <strong>{String(previewTemplate.subject).replace(/\{\{course\}\}/gi, 'Applied Machine Learning')}</strong>
            </div>
            <div className="sa-email-preview-window">
              <div className="sa-email-preview-preheader">A message from your NEXORA learning community</div>
              <article className="sa-email-preview-message">
                <header className="sa-email-preview-brand">
                  <img src="/nexora-logo.png.webp" alt="NEXORA logo" />
                  <div><strong>NEXORA</strong><span>LEARNING THAT MOVES YOU FORWARD</span></div>
                </header>
                <div className="sa-email-preview-body">
                  <span className="sa-email-preview-eyebrow">{getGalleryCategory(previewTemplate)} · NEXORA</span>
                  <h2>{previewTemplate.name === 'Welcome Learner' ? 'Welcome to NEXORA' : previewTemplate.name}</h2>
                  <p>Hello there,</p>
                  {renderTemplateBody(previewTemplate.body)}
                  <p>{getSupportingCopy(previewTemplate)}</p>
                  <button type="button" className="sa-email-preview-cta" disabled>{getCtaLabel(previewTemplate)}</button>
                  <p className="sa-email-preview-signoff">Here’s to what you’ll learn next,<br /><strong>The NEXORA Team</strong></p>
                </div>
                <footer className="sa-email-preview-footer">
                  <strong>NEXORA</strong>
                  <p>Thoughtful learning. Meaningful progress.</p>
                  <span>You’re receiving this email because of activity on your NEXORA account.</span>
                  <div><a href="#preferences" onClick={(event) => event.preventDefault()}>Email preferences</a><i>·</i><a href="#support" onClick={(event) => event.preventDefault()}>Contact support</a></div>
                  <small>© 2026 NEXORA Learning. All rights reserved.</small>
                </footer>
              </article>
            </div>
            <p className="sa-email-preview-disclaimer">Preview with sample content. Use “Send test” to deliver a real email through the configured provider.</p>
            <div className="sa-email-test-send">
              <label className="sa-filter-control">
                <span>Send test to</span>
                <input type="email" value={testRecipient} onChange={(event) => setTestRecipient(event.target.value)} placeholder="you@example.com" />
              </label>
              <button type="button" className="sa-primary-button" disabled={sendingTest || !testRecipient.trim()} onClick={sendTestEmail}>
                {sendingTest ? 'Sending...' : 'Send test email'}
              </button>
            </div>
            <div className="sa-org-modal-actions">
              <button type="button" className="sa-modal-cancel" onClick={() => setPreviewTemplate(null)}>Close preview</button>
              <button type="button" className="sa-primary-button" onClick={() => openEdit(previewTemplate)}>Edit template</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={formOpen} title={editingTemplate ? 'Edit Email Template' : 'Create Email Template'} eyebrow="TEMPLATE EDITOR · DATABASE" onClose={() => setFormOpen(false)} size="wide">
        <form className="sa-org-form sa-email-template-form" onSubmit={saveTemplate}>
          <p className="sa-email-editor-notice sa-form-field-full">Templates are saved in PostgreSQL and delivered through the configured email provider when ACTIVE.</p>
          {config.fields.map((field) => (
            <label key={field.name} className={field.full ? 'sa-form-field-full' : ''}>
              {field.label}
              {field.type === 'select' ? (
                <select name={field.name} value={form[field.name] ?? ''} onChange={updateField} required={field.required}>
                  {(field.name === 'category' ? EDIT_CATEGORIES : field.options).map((option) => <option key={option}>{option}</option>)}
                </select>
              ) : field.type === 'textarea' ? (
                <textarea name={field.name} value={form[field.name] ?? ''} onChange={updateField} placeholder={field.placeholder} required={field.required} />
              ) : (
                <input name={field.name} type={field.type || 'text'} value={form[field.name] ?? ''} onChange={updateField} placeholder={field.placeholder} required={field.required} />
              )}
            </label>
          ))}
          <div className="sa-org-modal-actions">
            <button type="button" className="sa-modal-cancel" onClick={() => setFormOpen(false)}>Cancel</button>
            <button type="submit" className="sa-primary-button">{editingTemplate ? 'Save Changes' : 'Create Template'}</button>
          </div>
        </form>
      </Modal>

      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
