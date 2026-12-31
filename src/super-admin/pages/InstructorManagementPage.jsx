import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Modal, PageHeader, StatCard, StatusBadge, Toast } from '../components/UI.jsx'
import { apiRequest } from '../../services/api.js'

const TABS = [
  { id: 'applications', label: 'Applications' },
  { id: 'instructors', label: 'Instructors' },
  { id: 'courses', label: 'Course Submissions' },
  { id: 'revenue', label: 'Revenue & Payouts' },
]

const APPLICATION_STATUS_LABELS = {
  PENDING: 'Pending review',
  APPROVED: 'Approved',
  PAYMENT_PENDING: 'Payment pending',
  PAYMENT_VERIFIED: 'Payment verified',
  REJECTED: 'Rejected',
}

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`
}

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : 'Not available'
}

function latestPublishingFee(course) {
  const payment = course.publishingFeePayments?.[0]
  return payment?.status || 'NOT_CONFIGURED'
}

const RECOMMENDATION_META = {
  'Strongly Suitable': 'sa-status-badge--successful',
  'Suitable': 'sa-status-badge--active',
  'Further Review Required': 'sa-status-badge--pending',
  'Not Recommended': 'sa-status-badge--failed',
}

function AiList({ title, items, tone }) {
  if (!items?.length) return null
  return (
    <div className={`sa-ai-block sa-ai-block--${tone}`}>
      <h4>{title}</h4>
      <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
    </div>
  )
}

function AiAssessmentReport({ analysis }) {
  if (!analysis) return null
  const doc = analysis.documentReview || {}
  return (
    <div className="sa-ai-report">
      <div className="sa-ai-report__summary">
        <div>
          <span className="sa-ai-report__label">AI recommendation</span>
          <span className={`sa-status-badge ${RECOMMENDATION_META[analysis.recommendation] || 'sa-status-badge--pending'}`}>{analysis.recommendation || 'Unavailable'}</span>
        </div>
        {analysis.score != null && (
          <div>
            <span className="sa-ai-report__label">Advisory score</span>
            <strong className="sa-ai-report__score">{analysis.score}<small>/100</small></strong>
          </div>
        )}
        <div>
          <span className="sa-ai-report__label">Analysed</span>
          <strong>{analysis.analysedAt ? new Date(analysis.analysedAt).toLocaleString() : '—'}</strong>
          {analysis.engine && <small className="sa-ai-report__engine">{analysis.engine === 'openai' ? 'OpenAI' : 'Rule-based engine'}</small>}
        </div>
      </div>
      {analysis.scoreCriteria && <p className="sa-ai-report__note">{analysis.scoreCriteria}</p>}

      {Array.isArray(analysis.categories) && analysis.categories.length > 0 && (
        <div className="sa-ai-block">
          <h4>Category evaluation</h4>
          <div className="sa-table-scroll">
            <table className="sa-data-table sa-ai-table">
              <thead><tr><th>Category</th><th>Evaluation</th><th>Notes</th></tr></thead>
              <tbody>
                {analysis.categories.map((category, index) => (
                  <tr key={index}>
                    <td>{category.name}</td>
                    <td><StatusBadge value={category.evaluation || '—'} /></td>
                    <td>{category.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="sa-ai-columns">
        <AiList title="Strengths" items={analysis.strengths} tone="good" />
        <AiList title="Weaknesses & concerns" items={analysis.weaknesses} tone="warn" />
      </div>
      <div className="sa-ai-columns">
        <AiList title="Missing information" items={analysis.missingInformation} tone="warn" />
        <AiList title="Inconsistencies" items={analysis.inconsistencies} tone="warn" />
      </div>

      {doc.summary && (
        <div className="sa-ai-block sa-ai-block--doc">
          <h4>Document review</h4>
          <p>{doc.summary}</p>
          {Array.isArray(doc.indicators) && doc.indicators.length > 0 && (
            <ul>
              {doc.indicators.map((indicator, index) => (
                <li key={index}><StatusBadge value={indicator.type || 'note'} /> {indicator.message}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <AiList title="Suggested questions for the applicant" items={analysis.suggestedQuestions} tone="info" />

      {analysis.explanation && <p className="sa-ai-report__explanation">{analysis.explanation}</p>}
      {analysis.disclaimer && <p className="sa-ai-report__disclaimer">{analysis.disclaimer}</p>}
      {Array.isArray(analysis.limitations) && analysis.limitations.length > 0 && (
        <p className="sa-ai-report__note">Limitations: {analysis.limitations.join(' ')}</p>
      )}
    </div>
  )
}

export default function InstructorManagementPage() {
  const [searchParams] = useSearchParams()
  const [instructors, setInstructors] = useState([])
  const [courses, setCourses] = useState([])
  const [applications, setApplications] = useState([])
  const [onboardingFee, setOnboardingFee] = useState(null)
  const [revenue, setRevenue] = useState({ allocations: [], payouts: [] })
  const [activeTab, setActiveTab] = useState('applications')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState('')
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [paymentRef, setPaymentRef] = useState('')
  const [paymentProvider, setPaymentProvider] = useState('MANUAL')
  const [aiResults, setAiResults] = useState({})

  async function loadData() {
    try {
      setLoading(true)
      setError('')
      const [instructorData, courseData, revenueData, applicationData, feeData] = await Promise.all([
        apiRequest('/super-admin/instructors'),
        apiRequest('/super-admin/courses'),
        apiRequest('/super-admin/revenue-allocations'),
        apiRequest('/super-admin/instructor-applications'),
        apiRequest('/super-admin/instructor-onboarding-fee').catch(() => ({ onboardingFee: null })),
      ])
      setInstructors(instructorData.instructors || [])
      setCourses(courseData.courses || [])
      setRevenue({ allocations: revenueData.allocations || [], payouts: revenueData.payouts || [] })
      const applicationRecords = applicationData.applications || []
      setApplications(applicationRecords)
      const targetId = searchParams.get('application')
      const target = targetId && applicationRecords.find((application) => application.id === targetId)
      if (target) {
        setActiveTab('applications')
        setSelected({ ...target, kind: 'application' })
        setRejectReason('')
        setPaymentRef('')
      }
      setOnboardingFee(feeData.onboardingFee ?? null)
    } catch (requestError) {
      setError(requestError.message || 'Unable to load instructor management data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const filteredInstructors = useMemo(() => {
    const term = search.trim().toLowerCase()
    return instructors.filter((instructor) => {
      const matchesTerm = !term || `${instructor.name} ${instructor.email}`.toLowerCase().includes(term)
      const matchesStatus = statusFilter === 'All' || (statusFilter === 'Active' ? instructor.isActive : !instructor.isActive)
      return matchesTerm && matchesStatus
    })
  }, [instructors, search, statusFilter])

  const submittedCourses = useMemo(() => {
    const term = search.trim().toLowerCase()
    return courses.filter((course) => {
      const instructorName = course.instructor?.name || ''
      const matchesTerm = !term || `${course.title} ${instructorName}`.toLowerCase().includes(term)
      return matchesTerm && (statusFilter === 'All' || course.status === statusFilter)
    })
  }, [courses, search, statusFilter])

  const filteredApplications = useMemo(() => {
    const term = search.trim().toLowerCase()
    return applications.filter((application) => {
      const matchesTerm = !term || `${application.name} ${application.email} ${application.areaOfExpertise}`.toLowerCase().includes(term)
      const matchesStatus = statusFilter === 'All' || application.status === statusFilter
      return matchesTerm && matchesStatus
    })
  }, [applications, search, statusFilter])

  const pendingCourses = courses.filter((course) => course.status === 'SUBMITTED').length
  const pendingApplications = applications.filter((application) => application.status === 'PENDING').length
  const activeInstructorCount = instructors.filter((instructor) => instructor.isActive).length
  const verifiedRevenue = revenue.allocations.reduce((sum, item) => sum + Number(item.instructorAmount || 0), 0)

  async function reviewApplication(application, status) {
    try {
      setSavingId(application.id)
      setError('')
      await apiRequest(`/super-admin/instructor-applications/${application.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify(
          status === 'REJECTED' ? { status, rejectionReason: rejectReason.trim() } : { status }
        ),
      })
      setSelected(null)
      setRejectReason('')
      setToast(status === 'APPROVED' ? 'Application approved — onboarding payment pending' : 'Application rejected')
      await loadData()
    } catch (requestError) {
      setError(requestError.message || 'Unable to review application')
    } finally {
      setSavingId('')
    }
  }

  async function verifyApplicationPayment(application) {
    if (!paymentRef.trim()) {
      setError('Enter the payment reference before verifying.')
      return
    }
    try {
      setSavingId(application.id)
      setError('')
      const data = await apiRequest(`/super-admin/instructor-applications/${application.id}/verify-payment`, {
        method: 'POST',
        body: JSON.stringify({ providerReference: paymentRef.trim(), provider: paymentProvider }),
      })
      setSelected(null)
      setPaymentRef('')
      setToast(data.message || 'Payment verified')
      await loadData()
    } catch (requestError) {
      setError(requestError.message || 'Unable to verify payment')
    } finally {
      setSavingId('')
    }
  }

  async function resendActivationEmail(application) {
    try {
      setSavingId(application.id)
      setError('')
      const data = await apiRequest(`/super-admin/instructor-applications/${application.id}/resend-activation`, {
        method: 'POST',
      })
      setToast(data.message || 'Activation email resent')
    } catch (requestError) {
      setError(requestError.message || 'Unable to resend activation email')
    } finally {
      setSavingId('')
    }
  }

  async function reviewCourse(course, status) {
    try {
      setSavingId(course.id)
      await apiRequest(`/super-admin/courses/${course.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setSelected(null)
      setToast(`Course ${status.toLowerCase()}`)
      await loadData()
    } catch (requestError) {
      setError(requestError.message || 'Unable to update course review')
    } finally {
      setSavingId('')
    }
  }

  async function setInstructorActive(instructor, isActive) {
    try {
      setSavingId(instructor.id)
      await apiRequest(`/users/${instructor.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      })
      setToast(`${instructor.name} ${isActive ? 'activated' : 'deactivated'}`)
      setSelected(null)
      await loadData()
    } catch (requestError) {
      setError(requestError.message || 'Unable to update instructor status')
    } finally {
      setSavingId('')
    }
  }

  return (
    <div className="sa-dashboard">
      <PageHeader
        eyebrow="INSTRUCTOR OPERATIONS"
        title="Instructor Management"
        description="Review independent instructor accounts, course submissions and course-level revenue allocations."
        status={loading ? 'Loading' : error ? 'Connection Error' : 'Live Data'}
      />
      {error && <p className="sa-form-error" role="alert">{error}</p>}

      <section className="sa-metrics sa-metrics--preview">
        <StatCard label="Independent instructors" value={instructors.length} note="Instructor role accounts" />
        <StatCard label="Active accounts" value={activeInstructorCount} note="Enabled user accounts" />
        <StatCard label="Pending reviews" value={pendingApplications + pendingCourses} note={`${pendingApplications} applications · ${pendingCourses} course submissions`} />
        <StatCard label="Allocated instructor share" value={formatCurrency(verifiedRevenue)} note="20% of eligible course-level allocations" />
      </section>

      <div className="sa-report-categories" aria-label="Instructor management section">
        {TABS.map((tab) => (
          <button type="button" key={tab.id} className={activeTab === tab.id ? 'sa-report-category sa-report-category--active' : 'sa-report-category'} onClick={() => { setActiveTab(tab.id); setSearch(''); setStatusFilter('All') }}>
            {tab.label}
          </button>
        ))}
      </div>

      <section className="sa-dashboard-section sa-data-section">
        <div className="sa-table-toolbar">
          <div>
            <h2>{TABS.find((tab) => tab.id === activeTab)?.label}</h2>
            <p>Records from the backend database</p>
          </div>
          <div className="sa-toolbar-controls">
            <label className="sa-search-control">
              <span>Search</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search instructor or course..." />
            </label>
            <label className="sa-filter-control">
              <span>{activeTab === 'applications' ? 'Application status' : activeTab === 'instructors' ? 'Account status' : activeTab === 'courses' ? 'Course status' : 'Payout status'}</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="All">All</option>
                {activeTab === 'applications' ? (
                  Object.entries(APPLICATION_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)
                ) : activeTab === 'instructors' ? <>
                  <option value="Active">Active</option><option value="Inactive">Inactive</option>
                </> : activeTab === 'courses' ? <>
                  {['DRAFT', 'SUBMITTED', 'APPROVED', 'PUBLISHED', 'REJECTED'].map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}
                </> : <>
                  {['PENDING', 'PAID', 'FAILED'].map((status) => <option key={status} value={status}>{status}</option>)}
                </>}
              </select>
            </label>
          </div>
        </div>
        {loading ? <p>Loading instructor records...</p> : activeTab === 'applications' ? (
          <div className="sa-table-scroll">
            <table className="sa-data-table">
              <thead><tr><th>Applicant</th><th>Email</th><th>Area of expertise</th><th>Experience</th><th>Status</th><th>Submitted</th><th>Action</th></tr></thead>
              <tbody>
                {filteredApplications.map((application) => (
                  <tr key={application.id}>
                    <td>{application.name}</td><td>{application.email}</td>
                    <td>{application.areaOfExpertise}</td>
                    <td>{application.yearsExperience != null ? `${application.yearsExperience} yrs` : '—'}</td>
                    <td><StatusBadge value={APPLICATION_STATUS_LABELS[application.status] || application.status} /></td>
                    <td>{formatDate(application.createdAt)}</td>
                    <td><button type="button" className="sa-table-action" onClick={() => { setSelected({ ...application, kind: 'application' }); setRejectReason(''); setPaymentRef('') }}>View</button></td>
                  </tr>
                ))}
                {!filteredApplications.length && <tr><td colSpan="7">No instructor applications found.</td></tr>}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'instructors' ? (
          <div className="sa-table-scroll">
            <table className="sa-data-table">
              <thead><tr><th>Instructor</th><th>Email</th><th>Courses</th><th>Account</th><th>Joined</th><th>Action</th></tr></thead>
              <tbody>
                {filteredInstructors.map((instructor) => (
                  <tr key={instructor.id}>
                    <td>{instructor.name}</td><td>{instructor.email}</td>
                    <td>{instructor.courseCount ?? 0}</td>
                    <td><StatusBadge value={instructor.isActive ? 'Active' : 'Inactive'} /></td>
                    <td>{formatDate(instructor.createdAt)}</td>
                    <td><button type="button" className="sa-table-action" onClick={() => setSelected({ ...instructor, kind: 'instructor' })}>View details</button></td>
                  </tr>
                ))}
                {!filteredInstructors.length && <tr><td colSpan="6">No instructors found.</td></tr>}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'courses' ? (
          <div className="sa-table-scroll">
            <table className="sa-data-table">
              <thead><tr><th>Course</th><th>Instructor</th><th>Publishing fee</th><th>Status</th><th>Created</th><th>Action</th></tr></thead>
              <tbody>
                {submittedCourses.map((course) => (
                  <tr key={course.id}>
                    <td>{course.title}</td><td>{course.instructor?.name || 'Unknown'}</td>
                    <td><StatusBadge value={latestPublishingFee(course).replaceAll('_', ' ')} /></td>
                    <td><StatusBadge value={course.status.replaceAll('_', ' ')} /></td>
                    <td>{formatDate(course.createdAt)}</td>
                    <td><button type="button" className="sa-table-action" onClick={() => setSelected({ ...course, kind: 'course' })}>Review</button></td>
                  </tr>
                ))}
                {!submittedCourses.length && <tr><td colSpan="6">No courses found.</td></tr>}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="sa-table-scroll">
            <table className="sa-data-table">
              <thead><tr><th>Course</th><th>Instructor</th><th>Allocated net</th><th>Instructor 20%</th><th>Platform 80%</th><th>Payment</th></tr></thead>
              <tbody>
                {revenue.allocations.filter((item) => statusFilter === 'All' || item.payment?.status === statusFilter).map((item) => (
                  <tr key={item.id}>
                    <td>{item.course?.title || 'Course'}</td><td>{item.instructor?.name || 'Unknown'}</td>
                    <td>{formatCurrency(item.eligibleNetAmount)}</td><td>{formatCurrency(item.instructorAmount)}</td><td>{formatCurrency(item.platformAmount)}</td>
                    <td><StatusBadge value={item.payment?.status || 'Unknown'} /></td>
                  </tr>
                ))}
                {!revenue.allocations.length && <tr><td colSpan="6">No course-level revenue allocations recorded.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="sa-dashboard-section sa-data-section">
        <div className="sa-section-heading"><div><p className="sa-eyebrow">PAYOUT RECORDS</p><h2>Instructor payouts</h2></div></div>
        <div className="sa-table-scroll">
          <table className="sa-data-table">
            <thead><tr><th>Instructor</th><th>Amount</th><th>Status</th><th>Reference</th><th>Created</th></tr></thead>
            <tbody>
              {revenue.payouts.filter((item) => statusFilter === 'All' || item.status === statusFilter).map((item) => (
                <tr key={item.id}><td>{item.instructor?.name || 'Unknown'}</td><td>{formatCurrency(item.amount)}</td><td><StatusBadge value={item.status} /></td><td>{item.providerReference || 'Not available'}</td><td>{formatDate(item.createdAt)}</td></tr>
              ))}
              {!revenue.payouts.length && <tr><td colSpan="5">No payout records. Payout execution requires a configured provider.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <Modal open={Boolean(selected)} title={selected?.name || selected?.title || 'Details'} eyebrow={selected?.kind === 'course' ? 'COURSE REVIEW' : selected?.kind === 'application' ? 'INSTRUCTOR APPLICATION' : 'INSTRUCTOR ACCOUNT'} onClose={() => setSelected(null)} size="wide">
        {selected?.kind === 'application' && (
          <div className="sa-details-grid">
            <div><span>Email</span><strong>{selected.email}</strong></div>
            <div><span>Phone</span><strong>{selected.phone || 'Not provided'}</strong></div>
            <div><span>Area of expertise</span><strong>{selected.areaOfExpertise}</strong></div>
            <div><span>Experience</span><strong>{selected.yearsExperience != null ? `${selected.yearsExperience} years` : 'Not provided'}</strong></div>
            <div><span>Qualifications</span><strong>{selected.qualifications || 'Not provided'}</strong></div>
            <div><span>Portfolio</span><strong>{selected.portfolioUrl ? <a href={selected.portfolioUrl} target="_blank" rel="noreferrer">{selected.portfolioUrl}</a> : 'Not provided'}</strong></div>
            <div className="sa-content-description"><span>Message</span><strong>{selected.message || 'No additional message.'}</strong></div>
            <div><span>Status</span><StatusBadge value={APPLICATION_STATUS_LABELS[selected.status] || selected.status} /></div>
            <div><span>Submitted</span><strong>{formatDate(selected.createdAt)}</strong></div>
            {selected.rejectionReason && <div className="sa-content-description"><span>Rejection reason</span><strong>{selected.rejectionReason}</strong></div>}
            {selected.status === 'PAYMENT_PENDING' && (
              <div className="sa-content-description"><span>Onboarding fee</span><strong>{onboardingFee != null ? formatCurrency(onboardingFee) : 'Not configured — set it in Platform Settings before verifying payment'}</strong></div>
            )}
            {selected.payments?.length > 0 && (
              <div className="sa-content-description"><span>Payments</span><strong>{selected.payments.map((payment) => `${formatCurrency(payment.amount)} ${payment.status} (${payment.provider || 'unknown'})`).join(', ')}</strong></div>
            )}
            {selected.createdInstructor && (
              <div><span>Instructor account</span><strong>{selected.createdInstructor.name} — {selected.createdInstructor.isActive ? 'Active' : 'Awaiting activation'}</strong></div>
            )}

            <div className="sa-form-field-full sa-ai-section">
              <div className="sa-ai-section__head">
                <div>
                  <p className="sa-eyebrow">AI APPLICATION ASSESSMENT</p>
                  <p className="sa-ai-section__hint">Advisory analysis only — it never approves or rejects. The final decision is yours.</p>
                </div>
                <button
                  type="button"
                  className="sa-secondary-button"
                  disabled={aiResults[selected.id]?.status === 'loading'}
                  onClick={() => runAiAnalysis(selected)}
                >
                  {aiResults[selected.id]?.status === 'loading'
                    ? 'Analysing...'
                    : aiResults[selected.id]?.status === 'done' ? 'Reanalyse' : 'Analyse Application'}
                </button>
              </div>
              {aiResults[selected.id]?.status === 'loading' && <p className="sa-ai-section__hint">Analysing application details…</p>}
              {aiResults[selected.id]?.status === 'error' && (
                <p className="sa-form-error" role="alert">{aiResults[selected.id].error}</p>
              )}
              {aiResults[selected.id]?.status === 'done' && (
                <AiAssessmentReport analysis={aiResults[selected.id].analysis} />
              )}
            </div>

            {selected.status === 'PENDING' && !selected.__rejecting && (
              <div className="sa-org-modal-actions sa-form-field-full">
                <button type="button" className="sa-modal-cancel" disabled={savingId === selected.id} onClick={() => setSelected({ ...selected, __rejecting: true })}>Reject</button>
                <button type="button" className="sa-primary-button" disabled={savingId === selected.id} onClick={() => reviewApplication(selected, 'APPROVED')}>{savingId === selected.id ? 'Saving...' : 'Approve'}</button>
              </div>
            )}

            {selected.status === 'PENDING' && selected.__rejecting && (
              <div className="sa-form-field-full">
                <label className="sa-filter-control">
                  <span>Rejection reason (required)</span>
                  <input value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} placeholder="Tell the applicant why..." />
                </label>
                <div className="sa-org-modal-actions">
                  <button type="button" className="sa-modal-cancel" onClick={() => setSelected({ ...selected, __rejecting: false })}>Back</button>
                  <button type="button" className="sa-danger-button" disabled={savingId === selected.id || !rejectReason.trim()} onClick={() => reviewApplication(selected, 'REJECTED')}>{savingId === selected.id ? 'Saving...' : 'Confirm rejection'}</button>
                </div>
              </div>
            )}

            {selected.status === 'PAYMENT_PENDING' && (
              <div className="sa-form-field-full">
                <p className="sa-eyebrow">VERIFY ONBOARDING PAYMENT</p>
                <p>Approval does not activate the account. Verify the received payment here — the instructor then gets a secure activation link by email.</p>
                <label className="sa-filter-control">
                  <span>Payment reference (UTR / transaction ID)</span>
                  <input value={paymentRef} onChange={(event) => setPaymentRef(event.target.value)} placeholder="e.g. UTR123456789" />
                </label>
                <label className="sa-filter-control">
                  <span>Payment method</span>
                  <select value={paymentProvider} onChange={(event) => setPaymentProvider(event.target.value)}>
                    <option value="MANUAL">Manual / offline</option>
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">Bank transfer</option>
                    <option value="CASH">Cash</option>
                  </select>
                </label>
                <div className="sa-org-modal-actions">
                  <button type="button" className="sa-primary-button" disabled={savingId === selected.id || !paymentRef.trim() || onboardingFee == null} onClick={() => verifyApplicationPayment(selected)}>
                    {savingId === selected.id ? 'Verifying...' : 'Verify payment & create account'}
                  </button>
                </div>
              </div>
            )}

            {selected.status === 'PAYMENT_VERIFIED' && selected.createdInstructor && !selected.createdInstructor.isActive && (
              <div className="sa-form-field-full">
                <p className="sa-eyebrow">ACTIVATION</p>
                <p>The instructor account is awaiting activation. Resend the secure activation email if the link expired or was not received.</p>
                <div className="sa-org-modal-actions">
                  <button type="button" className="sa-primary-button" disabled={savingId === selected.id} onClick={() => resendActivationEmail(selected)}>
                    {savingId === selected.id ? 'Sending...' : 'Resend activation email'}
                  </button>
                </div>
              </div>
            )}

            <div className="sa-org-modal-actions sa-form-field-full">
              <button type="button" className="sa-modal-cancel" onClick={() => setSelected(null)}>Close</button>
            </div>
          </div>
        )}
        {selected?.kind === 'instructor' && (
          <div className="sa-details-grid">
            <div><span>Email</span><strong>{selected.email}</strong></div>
            <div><span>Account status</span><StatusBadge value={selected.isActive ? 'Active' : 'Inactive'} /></div>
            <div><span>Joined</span><strong>{formatDate(selected.createdAt)}</strong></div>
            <div><span>Course count</span><strong>{selected.courseCount ?? 0}</strong></div>
            <div className="sa-org-modal-actions">
              <button type="button" className={selected.isActive ? 'sa-modal-cancel' : 'sa-primary-button'} disabled={savingId === selected.id} onClick={() => setInstructorActive(selected, !selected.isActive)}>
                {savingId === selected.id ? 'Saving...' : selected.isActive ? 'Deactivate account' : 'Activate account'}
              </button>
              <button type="button" className="sa-modal-cancel" onClick={() => setSelected(null)}>Close</button>
            </div>
          </div>
        )}
        {selected?.kind === 'course' && (
          <div className="sa-details-grid">
            <div><span>Instructor</span><strong>{selected.instructor?.name || 'Unknown'}</strong></div>
            <div><span>Status</span><StatusBadge value={selected.status.replaceAll('_', ' ')} /></div>
            <div><span>Publishing fee</span><StatusBadge value={latestPublishingFee(selected).replaceAll('_', ' ')} /></div>
            <div><span>Created</span><strong>{formatDate(selected.createdAt)}</strong></div>
            <div className="sa-content-description"><span>Description</span><strong>{selected.description || 'No description provided.'}</strong></div>
            <div className="sa-org-modal-actions">
              {selected.status === 'SUBMITTED' && <>
                <button type="button" className="sa-modal-cancel" disabled={savingId === selected.id} onClick={() => reviewCourse(selected, 'REJECTED')}>Reject</button>
                <button type="button" className="sa-primary-button" disabled={savingId === selected.id} onClick={() => reviewCourse(selected, 'APPROVED')}>{savingId === selected.id ? 'Saving...' : 'Approve'}</button>
              </>}
              {selected.status === 'APPROVED' && <button type="button" className="sa-primary-button" disabled={savingId === selected.id} onClick={() => reviewCourse(selected, 'PUBLISHED')}>Publish</button>}
              <button type="button" className="sa-modal-cancel" onClick={() => setSelected(null)}>Close</button>
            </div>
          </div>
        )}
      </Modal>
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
