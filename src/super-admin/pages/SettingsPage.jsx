import { useEffect, useState } from 'react'
import { PageHeader, Toast } from '../components/UI.jsx'
import { apiRequest } from '../../services/api.js'

export default function SettingsPage() {
  const [toast, setToast] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [enforcementNote, setEnforcementNote] = useState('')
  const [settings, setSettings] = useState({
    platformName: 'NEXORA',
    contactEmail: 'support@nexora.example',
    logoDisplay: true,
    passwordLength: '12',
    passwordExpiry: '90',
    sessionTimeout: '30',
    singleSession: true,
    emailNotifications: true,
    platformNotifications: true,
    billingCycle: 'Annual',
    renewalReminder: '30',
    maintenanceMode: false,
  })

  useEffect(() => {
    let active = true
    apiRequest('/super-admin/settings')
      .then((data) => {
        if (!active) return
        const saved = data.settings || {}
        setSettings((current) => ({
          ...current,
          ...saved,
          passwordExpiry: saved.passwordExpiryDays ?? current.passwordExpiry,
          sessionTimeout: saved.sessionTimeoutMinutes ?? current.sessionTimeout,
          renewalReminder: saved.renewalReminderDays ?? current.renewalReminder,
        }))
        setEnforcementNote(data.enforcementNote || '')
      })
      .catch((requestError) => { if (active) setError(requestError.message || 'Unable to load platform settings') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function update(event) {
    const { name, value, type, checked } = event.target
    setSettings((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }))
  }

  async function save(event) {
    event.preventDefault()
    try {
      setSaving(true)
      setError('')
      const { passwordExpiry, sessionTimeout, renewalReminder, ...current } = settings
      const data = await apiRequest('/super-admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          settings: {
            ...current,
            passwordExpiryDays: passwordExpiry,
            sessionTimeoutMinutes: sessionTimeout,
            renewalReminderDays: renewalReminder,
          },
        }),
      })
      setEnforcementNote(data.enforcementNote || '')
      setToast(data.message || 'Platform settings saved')
    } catch (requestError) {
      setError(requestError.message || 'Unable to save platform settings')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="sa-dashboard" onSubmit={save}>
      <PageHeader
        eyebrow="PLATFORM CONFIGURATION"
        title="Platform Settings"
        description="Persist platform configuration records. Operational enforcement remains owned by the services listed below."
        status={loading ? 'Loading' : error ? 'Connection Error' : 'Live Data'}
        action={<button type="submit" className="sa-primary-button" disabled={saving || loading}>{saving ? 'Saving...' : 'Save Changes'}</button>}
      />
      {error && <p className="sa-form-error" role="alert">{error}</p>}
      {enforcementNote && <div className="sa-preview-notice">{enforcementNote}</div>}
      <div className="sa-settings-sections">
        <section className="sa-dashboard-section sa-settings-section">
          <h2>General Settings</h2>
          <div className="sa-settings-fields">
            <label>Platform Name<input name="platformName" value={settings.platformName} onChange={update} required /></label>
            <label>Contact Email<input name="contactEmail" type="email" value={settings.contactEmail} onChange={update} required /></label>
            <label className="sa-toggle-row"><span><strong>Logo Display</strong><small>Show the NEXORA brand in platform headers</small></span><input type="checkbox" name="logoDisplay" checked={settings.logoDisplay} onChange={update} /></label>
          </div>
        </section>
        <section className="sa-dashboard-section sa-settings-section">
          <h2>Security Settings</h2>
          <div className="sa-settings-fields">
            <label>Minimum Password Length<select name="passwordLength" value={settings.passwordLength} onChange={update}><option>8</option><option>12</option><option>16</option></select></label>
            <label>Password Expiry<select name="passwordExpiry" value={settings.passwordExpiry} onChange={update}><option>30</option><option>60</option><option>90</option><option>Never</option></select></label>
            <label>Session Timeout<select name="sessionTimeout" value={settings.sessionTimeout} onChange={update}><option>15</option><option>30</option><option>60</option><option>120</option></select></label>
            <label className="sa-toggle-row"><span><strong>Single Active Session</strong><small>Require one active login per account</small></span><input type="checkbox" name="singleSession" checked={settings.singleSession} onChange={update} /></label>
          </div>
        </section>
        <section className="sa-dashboard-section sa-settings-section">
          <h2>Notification Settings</h2>
          <div className="sa-settings-fields">
            <label className="sa-toggle-row"><span><strong>Email Notifications</strong><small>Send operational alerts by email</small></span><input type="checkbox" name="emailNotifications" checked={settings.emailNotifications} onChange={update} /></label>
            <label className="sa-toggle-row"><span><strong>Platform Notifications</strong><small>Show in-app platform updates</small></span><input type="checkbox" name="platformNotifications" checked={settings.platformNotifications} onChange={update} /></label>
          </div>
        </section>
        <section className="sa-dashboard-section sa-settings-section">
          <h2>Subscription Settings</h2>
          <div className="sa-settings-fields">
            <label>Default Billing<select name="billingCycle" value={settings.billingCycle} onChange={update}><option>Monthly</option><option>Quarterly</option><option>Annual</option></select></label>
            <label>Renewal Reminder<select name="renewalReminder" value={settings.renewalReminder} onChange={update}><option>7</option><option>15</option><option>30</option><option>60</option></select></label>
          </div>
        </section>
        <section className="sa-dashboard-section sa-settings-section">
          <h2>Maintenance Settings</h2>
          <div className="sa-settings-fields">
            <label className="sa-toggle-row sa-toggle-row--danger"><span><strong>Maintenance Mode</strong><small>Stored as configuration only; does not stop the live application yet</small></span><input type="checkbox" name="maintenanceMode" checked={settings.maintenanceMode} onChange={update} /></label>
          </div>
        </section>
      </div>
      <Toast message={toast} onClose={() => setToast('')} />
    </form>
  )
}
