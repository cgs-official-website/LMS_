
import { useEffect, useState } from 'react'
import { apiRequest } from '../../services/api.js'
import {
  loadOrganisationAccess,
  loadSubscriptionPlans,
  PANEL_OPTIONS,
  panelsSuggestedForOrganisation,
  getPlanExpiryDate,
  saveOrganisationAccess,
} from '../data/subscriptions.js'

const initialForm = {
  name: '',
  type: 'COLLEGE',
  email: '',
  phone: '',
  registrationNumber: '',
  address: '',
  adminName: '',
  adminEmail: '',
  planId: '',
  startDate: new Date().toISOString().slice(0, 10),
  expiryDate: '',
  panels: [],
}

function OrganisationsPage() {
  const [organisations, setOrganisations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [saving, setSaving] = useState(false)
  const [editingOrganisation, setEditingOrganisation] = useState(null)
  const [detailsOrganisation, setDetailsOrganisation] = useState(null)
  const [deleteOrganisation, setDeleteOrganisation] = useState(null)
  const [createStep, setCreateStep] = useState(1)
  const [plans] = useState(loadSubscriptionPlans)
  const [organisationAccess, setOrganisationAccess] = useState(loadOrganisationAccess)
  const availablePlans = plans.filter((plan) => plan.audience === 'Institution' && plan.status === 'Active')
  const selectedPlan = availablePlans.find((plan) => String(plan.id) === String(form.planId))
  const suggestedPanels = panelsSuggestedForOrganisation(form.type, selectedPlan?.panels || [])

  async function loadOrganisations() {
    try {
      setLoading(true)
      setError('')
      const data = await apiRequest('/organisations')
      setOrganisations(data.organisations || [])
    } catch (err) {
      console.error('ORGANISATION LOAD ERROR:', err)
      setError(err.message || 'Unable to load organisations')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrganisations()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    if (createStep < 4) {
      if (createStep === 2 && !form.planId) {
        setError('Select an active institution plan before continuing.')
        return
      }
      if (createStep === 3 && form.panels.length === 0) {
        setError('Enable at least one panel included in the selected subscription plan.')
        return
      }
      setError('')
      setCreateStep((step) => step + 1)
      return
    }

    setSaving(true)
    setError('')

    try {
      const organisationPayload = {
        name: form.name,
        type: form.type,
        email: form.email,
        phone: form.phone,
        registrationNumber: form.registrationNumber,
        address: form.address,
      }
      let savedOrganisation
      if (editingOrganisation) {
        const data = await apiRequest(`/organisations/${editingOrganisation.id}`, {
          method: 'PUT',
          body: JSON.stringify(organisationPayload),
        })
        savedOrganisation = data.organisation || editingOrganisation
      } else {
        const data = await apiRequest('/organisations', {
          method: 'POST',
          body: JSON.stringify(organisationPayload),
        })
        savedOrganisation = data.organisation
      }

      if (!savedOrganisation?.id) {
        throw new Error('The organisation API did not return a saved organisation ID.')
      }

      const selectedPlan = availablePlans.find((plan) => String(plan.id) === String(form.planId))
      const accessRecord = {
        adminName: form.adminName.trim(),
        adminEmail: form.adminEmail.trim(),
        planId: selectedPlan?.id ?? null,
        planName: selectedPlan?.name || 'No plan assigned',
        planPrice: selectedPlan?.price || '',
        billingPeriod: selectedPlan?.period || '',
        startDate: form.startDate,
        expiryDate: form.expiryDate,
        subscriptionStatus: 'Active',
        panels: form.panels,
      }
      const nextAccess = { ...organisationAccess, [savedOrganisation.id]: accessRecord }
      setOrganisationAccess(nextAccess)
      saveOrganisationAccess(nextAccess)

      if (!editingOrganisation && savedOrganisation.status !== 'ACTIVE') {
        try {
          const activated = await apiRequest(`/organisations/${savedOrganisation.id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: 'ACTIVE' }),
          })
          savedOrganisation = activated.organisation || { ...savedOrganisation, status: 'ACTIVE' }
        } catch (activationError) {
          await loadOrganisations()
          setShowForm(false)
          setError(`Organisation was created, but activation failed: ${activationError.message || 'request failed'}`)
          return
        }
      }

      setForm(initialForm)
      setShowForm(false)
      setEditingOrganisation(null)
      setCreateStep(1)
      await loadOrganisations()
    } catch (err) {
      setError(err.message || 'Unable to create organisation')
    } finally {
      setSaving(false)
    }
  }

  function openCreate() {
    setEditingOrganisation(null)
    const firstPlan = availablePlans[0]
    const baseForm = {
      ...initialForm,
      planId: firstPlan ? String(firstPlan.id) : '',
      expiryDate: firstPlan ? getPlanExpiryDate(initialForm.startDate, firstPlan.period) : '',
      panels: [],
    }
    setForm(baseForm)
    setCreateStep(1)
    setError('')
    setShowForm(true)
  }

  function openEdit(org) {
    setEditingOrganisation(org)
    setForm({
      name: org.name || '',
      type: org.type || 'COLLEGE',
      email: org.email || '',
      phone: org.phone || '',
      registrationNumber: org.registrationNumber || '',
      address: org.address || '',
      adminName: organisationAccess[org.id]?.adminName || '',
      adminEmail: organisationAccess[org.id]?.adminEmail || '',
      planId: organisationAccess[org.id]?.planId ? String(organisationAccess[org.id].planId) : '',
      startDate: organisationAccess[org.id]?.startDate || initialForm.startDate,
      expiryDate: organisationAccess[org.id]?.expiryDate || '',
      panels: organisationAccess[org.id]?.panels || [],
    })
    setCreateStep(1)
    setError('')
    setShowForm(true)
  }

  function updateOrganisationField(event) {
    const { name, value } = event.target
    if (name === 'type') {
      const plan = availablePlans.find((item) => String(item.id) === String(form.planId))
      setForm((previous) => ({
        ...previous,
        type: value,
        panels: previous.panels.filter((panel) => panelsSuggestedForOrganisation(value, plan?.panels || []).includes(panel)),
      }))
      return
    }
    if (name === 'planId') {
      const plan = availablePlans.find((item) => String(item.id) === String(value))
      setForm((previous) => ({
        ...previous,
        planId: value,
        expiryDate: plan ? getPlanExpiryDate(previous.startDate, plan.period) : '',
        panels: previous.panels.filter((panel) => panelsSuggestedForOrganisation(previous.type, plan?.panels || []).includes(panel)),
      }))
      return
    }
    if (name === 'startDate') {
      const plan = availablePlans.find((item) => String(item.id) === String(form.planId))
      setForm((previous) => ({
        ...previous,
        startDate: value,
        expiryDate: plan ? getPlanExpiryDate(value, plan.period) : '',
      }))
      return
    }
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  function togglePanel(panelKey) {
    setForm((previous) => ({
      ...previous,
      panels: previous.panels.includes(panelKey)
        ? previous.panels.filter((panel) => panel !== panelKey)
        : [...previous.panels, panelKey],
    }))
  }

  async function updateStatus(org, status) {
    try {
      setSaving(true)
      setError('')
      await apiRequest(`/organisations/${org.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setDetailsOrganisation(null)
      await loadOrganisations()
    } catch (err) {
      setError(err.message || 'Unable to update organisation status')
    } finally {
      setSaving(false)
    }
  }

  const filteredOrganisations = organisations.filter((org) =>
    [org.name, org.email, org.type, org.status]
      .some((value) =>
        String(value || '').toLowerCase().includes(search.toLowerCase())
      )
  )

  const formatType = (type) =>
    ({
      SCHOOL: 'School',
      COLLEGE: 'College',
      TRAINING_INSTITUTE: 'Training Institute',
      CORPORATE: 'Corporate',
    })[type] || type

  return (
    <div className="sa-dashboard">
      <div className="sa-page-heading">
        <div>
          <p className="sa-eyebrow">PLATFORM MANAGEMENT</p>
          <h1>Organisation Management</h1>
          <p>Manage all institutions and organisations registered with NEXORA.</p>
        </div>

        <button
          className="sa-primary-button"
          onClick={openCreate}
        >
          + Add Organisation
        </button>
      </div>
      <p className="sa-demo-note">Organisation records, status and core details use the existing APIs. Admin information, subscriptions and panel entitlements are browser preview data.</p>

  
      {showForm && (
        <div className="sa-modal-overlay">
          <div className="sa-org-modal sa-org-wizard">
            <div className="sa-org-modal-header">
              <div>
                <p className="sa-eyebrow">ORGANISATION SETUP · PREVIEW ENTITLEMENTS</p>
                <h2>{editingOrganisation ? `Edit ${editingOrganisation.name}` : 'Add New Organisation'}</h2>
                <p>Organisation records use the existing API. Subscription and panel assignment are saved in this browser preview.</p>
              </div>
              <button type="button" className="sa-modal-close" onClick={() => { setShowForm(false); setEditingOrganisation(null) }} aria-label="Close setup">×</button>
            </div>

            <ol className="sa-wizard-steps" aria-label="Organisation setup steps">
              {['Organisation', 'Subscription', 'Panel access', 'Review & activate'].map((step, index) => (
                <li className={createStep === index + 1 ? 'sa-wizard-step sa-wizard-step--active' : createStep > index + 1 ? 'sa-wizard-step sa-wizard-step--done' : 'sa-wizard-step'} key={step}>
                  <span>{index + 1}</span>{step}
                </li>
              ))}
            </ol>
            {error && <p className="sa-form-error" role="alert">{error}</p>}

            <form className="sa-org-form" onSubmit={handleSubmit}>
              {createStep === 1 && (
                <>
                  <div className="sa-form-section-title">Organisation Information</div>
                  <label>Organisation Name *
                    <input name="name" value={form.name} onChange={updateOrganisationField} placeholder="Enter organisation name" required />
                  </label>
                  <label>Organisation Type *
                    <select name="type" value={form.type} onChange={updateOrganisationField} required>
                      <option value="SCHOOL">School</option>
                      <option value="COLLEGE">College / University</option>
                      <option value="TRAINING_INSTITUTE">Training Institute</option>
                      <option value="CORPORATE">Corporate</option>
                    </select>
                  </label>
                  <label>Registration Number
                    <input name="registrationNumber" value={form.registrationNumber} onChange={updateOrganisationField} placeholder="Enter registration number" />
                  </label>
                  <label>Contact Email *
                    <input name="email" type="email" value={form.email} onChange={updateOrganisationField} placeholder="admin@example.com" required />
                  </label>
                  <label>Contact Number
                    <input name="phone" value={form.phone} onChange={updateOrganisationField} placeholder="Enter phone number" />
                  </label>
                  <label className="sa-form-field-full">Address
                    <textarea name="address" value={form.address} onChange={updateOrganisationField} placeholder="Enter complete address" />
                  </label>
                  <div className="sa-form-section-title">Organisation Admin Information · Preview Only</div>
                  <label>Admin Name *
                    <input name="adminName" value={form.adminName} onChange={updateOrganisationField} placeholder="Organisation admin full name" required />
                  </label>
                  <label>Admin Email *
                    <input name="adminEmail" type="email" value={form.adminEmail} onChange={updateOrganisationField} placeholder="admin@example.com" required />
                  </label>
                </>
              )}

              {createStep === 2 && (
                <>
                  <div className="sa-form-section-title">Subscription Assignment</div>
                  <label className="sa-form-field-full">Institution Subscription Plan *
                    <select name="planId" value={form.planId} onChange={updateOrganisationField} required>
                      <option value="">Select an active institution plan</option>
                      {availablePlans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name} · {plan.price} / {plan.period}</option>)}
                    </select>
                  </label>
                  <label>Start Date *
                    <input name="startDate" type="date" value={form.startDate} onChange={updateOrganisationField} required />
                  </label>
                  <label>Expiry Date
                    <input name="expiryDate" type="date" value={form.expiryDate} readOnly />
                  </label>
                  {(() => {
                    const selectedPlan = availablePlans.find((plan) => String(plan.id) === String(form.planId))
                    return selectedPlan ? (
                      <div className="sa-form-field-full sa-subscription-plan-summary">
                        <strong>{selectedPlan.name}</strong>
                        <span>Price: {selectedPlan.price} / {selectedPlan.period}</span>
                        <span>Subscription status: Active after confirmation</span>
                        <span>Features: {selectedPlan.features.join(' · ')}</span>
                        <span>Plan panels: {PANEL_OPTIONS.filter((panel) => selectedPlan.panels?.includes(panel.key)).map((panel) => panel.label).join(', ') || 'No panels configured'}</span>
                      </div>
                    ) : <p className="sa-form-field-full">Select an active institution plan to preview price, billing, features and entitlements.</p>
                  })()}
                  {availablePlans.length === 0 && <p className="sa-form-field-full" role="alert">No active institution plans are available. Configure one in Subscription Plans first.</p>}
                </>
              )}

              {createStep === 3 && (
                <>
                  <div className="sa-form-section-title">Panel Access Configuration</div>
                  <p className="sa-form-field-full sa-demo-note">Suggested panels for {formatType(form.type)} are shown below. No panel is granted automatically; select only the panels this organisation has purchased and needs.</p>
                  <div className="sa-form-field-full sa-panel-suggestions">
                    <span>Suggested: {suggestedPanels.map((key) => PANEL_OPTIONS.find((panel) => panel.key === key)?.label).filter(Boolean).join(', ') || 'No panels are included in this plan for the selected organisation type.'}</span>
                    <button type="button" className="sa-modal-cancel" onClick={() => setForm((previous) => ({ ...previous, panels: suggestedPanels }))} disabled={!suggestedPanels.length}>Apply suggestions</button>
                  </div>
                  <fieldset className="sa-panel-fieldset sa-form-field-full">
                    <legend>Enabled panels</legend>
                    <div className="sa-panel-options">
                      {PANEL_OPTIONS.map((panel) => {
                        const plan = availablePlans.find((item) => String(item.id) === String(form.planId))
                        const panelAllowedByType = form.type !== 'CORPORATE' || ['learner', 'instructor'].includes(panel.key)
                        const includedInPlan = Boolean(plan?.panels?.includes(panel.key))
                        return (
                          <label key={panel.key}>
                            <input
                              type="checkbox"
                              checked={form.panels.includes(panel.key)}
                              onChange={() => togglePanel(panel.key)}
                              disabled={!includedInPlan || !panelAllowedByType}
                            />
                            {panel.label}
                            {!includedInPlan && <small>Not included in plan</small>}
                            {includedInPlan && !panelAllowedByType && <small>Not available for this organisation type</small>}
                          </label>
                        )
                      })}
                    </div>
                  </fieldset>
                  <div className="sa-preview-notice sa-form-field-full">Panel entitlements control which panels an organisation can offer. Each user still needs an authorised role and permissions. Individual learner subscriptions are limited to Learner Panel only.</div>
                </>
              )}

              {createStep === 4 && (
                <>
                  <div className="sa-form-section-title">Review and Activate</div>
                  <div className="sa-org-review-grid sa-form-field-full">
                    <div><span>Organisation</span><strong>{form.name} · {formatType(form.type)}</strong><small>{form.registrationNumber || 'Registration number not provided'}</small></div>
                    <div><span>Contact</span><strong>{form.email} · {form.phone || 'No contact number'}</strong><small>{form.address || 'Address not provided'}</small></div>
                    <div><span>Organisation Admin · Preview</span><strong>{form.adminName}</strong><small>{form.adminEmail}</small></div>
                    <div><span>Subscription</span><strong>{availablePlans.find((plan) => String(plan.id) === String(form.planId))?.name || 'No plan selected'}</strong><small>{availablePlans.find((plan) => String(plan.id) === String(form.planId))?.price || ''} · {form.startDate} to {form.expiryDate}</small></div>
                    <div className="sa-form-field-full"><span>Enabled Panels</span><strong>{PANEL_OPTIONS.filter((panel) => form.panels.includes(panel.key)).map((panel) => panel.label).join(', ')}</strong></div>
                  </div>
                  <div className="sa-preview-notice sa-form-field-full">The organisation will be created and activated using the existing organisation APIs. Admin information, subscription assignment and panel entitlements remain browser preview data until backend support is added.</div>
                </>
              )}

              <div className="sa-org-modal-actions">
                <button type="button" className="sa-modal-cancel" onClick={() => { setShowForm(false); setEditingOrganisation(null) }}>Cancel</button>
                {createStep > 1 && <button type="button" className="sa-modal-cancel" onClick={() => { setError(''); setCreateStep((step) => step - 1) }}>Back</button>}
                <button className="sa-primary-button" type="submit" disabled={saving || (createStep === 2 && availablePlans.length === 0)}>
                  {saving ? 'Saving...' : createStep < 4 ? 'Continue' : editingOrganisation ? 'Save Organisation & Preview Access' : 'Confirm & Activate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      <section className="sa-dashboard-section">
        <div className="sa-table-heading">
          <h2>Registered Organisations</h2>
          <input
            type="search"
            placeholder="Search organisations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error && <p role="alert">{error}</p>}
        {loading && <p>Loading organisations...</p>}

        {!loading && (
          <div className="sa-table-wrapper">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>Organisation</th>
                  <th>Type</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrganisations.map((org) => (
                  <tr key={org.id}>
                    <td><strong>{org.name}</strong></td>
                    <td>{formatType(org.type)}</td>
                    <td>{org.email}</td>
                    <td>
                      <span className={`sa-org-status sa-org-status--${org.status.toLowerCase()}`}>
                        {org.status}
                      </span>
                    </td>
                    <td>
                      <div className="sa-row-actions">
                        <button type="button" className="sa-view-button" onClick={() => setDetailsOrganisation(org)}>View</button>
                        <button type="button" className="sa-icon-button sa-icon-button--danger" onClick={() => setDeleteOrganisation(org)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredOrganisations.length === 0 && (
                  <tr>
                    <td colSpan="5">No organisations found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {detailsOrganisation && (
        <div className="sa-modal-overlay">
          <div className="sa-org-modal" role="dialog" aria-modal="true" aria-label="Organisation details">
            <div className="sa-org-modal-header">
              <div>
                <p className="sa-eyebrow">ORGANISATION DETAILS</p>
                <h2>{detailsOrganisation.name}</h2>
                <p>{formatType(detailsOrganisation.type)}</p>
              </div>
              <button type="button" className="sa-modal-close" onClick={() => setDetailsOrganisation(null)} aria-label="Close details">×</button>
            </div>
            <div className="sa-details-grid">
              <div><span>Email</span><strong>{detailsOrganisation.email}</strong></div>
              <div><span>Phone</span><strong>{detailsOrganisation.phone || 'Not provided'}</strong></div>
              <div><span>Registration Number</span><strong>{detailsOrganisation.registrationNumber || 'Not provided'}</strong></div>
              <div><span>Status</span><strong>{detailsOrganisation.status}</strong></div>
              <div className="sa-form-field-full"><span>Address</span><strong>{detailsOrganisation.address || 'Not provided'}</strong></div>
              <div><span>Assigned Subscription · Preview</span><strong>{organisationAccess[detailsOrganisation.id]?.planName || 'No plan assigned'}</strong></div>
              <div><span>Subscription Validity · Preview</span><strong>{organisationAccess[detailsOrganisation.id] ? `${organisationAccess[detailsOrganisation.id].startDate} – ${organisationAccess[detailsOrganisation.id].expiryDate}` : 'No dates assigned'}</strong></div>
              <div><span>Organisation Admin · Preview</span><strong>{organisationAccess[detailsOrganisation.id]?.adminName || 'Not provided'}</strong></div>
              <div><span>Admin Email · Preview</span><strong>{organisationAccess[detailsOrganisation.id]?.adminEmail || 'Not provided'}</strong></div>
              <div className="sa-form-field-full"><span>Enabled Panels · Preview</span><strong>{(organisationAccess[detailsOrganisation.id]?.panels || []).map((key) => PANEL_OPTIONS.find((panel) => panel.key === key)?.label).filter(Boolean).join(', ') || 'No panels configured'}</strong></div>
            </div>
            <div className="sa-org-modal-actions">
              <button
                type="button"
                className="sa-modal-cancel"
                onClick={() => {
                  setDetailsOrganisation(null)
                  openEdit(detailsOrganisation)
                }}
              >
                Edit
              </button>
              {['PENDING', 'ACTIVE', 'INACTIVE', 'SUSPENDED'].map((status) => (
                <button
                  type="button"
                  key={status}
                  className={detailsOrganisation.status === status ? 'sa-primary-button' : 'sa-modal-cancel'}
                  onClick={() => updateStatus(detailsOrganisation, status)}
                  disabled={saving || detailsOrganisation.status === status}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {deleteOrganisation && (
        <div className="sa-modal-overlay">
          <div className="sa-org-modal" role="alertdialog" aria-modal="true" aria-label="Delete organisation">
            <div className="sa-org-modal-header">
              <div>
                <p className="sa-eyebrow">PLEASE CONFIRM</p>
                <h2>Delete Organisation?</h2>
                <p>Delete <strong>{deleteOrganisation.name}</strong> from this view?</p>
                <p>This organisation delete API is not available yet, so this action will only remove the record from the frontend preview.</p>
              </div>
            </div>
            <div className="sa-org-modal-actions">
              <button type="button" className="sa-modal-cancel" onClick={() => setDeleteOrganisation(null)}>Cancel</button>
              <button
                type="button"
                className="sa-danger-button"
                onClick={() => {
                  setOrganisations((previous) => previous.filter((org) => org.id !== deleteOrganisation.id))
                  setDeleteOrganisation(null)
                }}
              >
                Delete Preview Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default OrganisationsPage
