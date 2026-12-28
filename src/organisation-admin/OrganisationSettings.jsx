import { useState } from 'react'

function OrganisationSettings() {
  const [selectedCategory, setSelectedCategory] = useState(
    'Organisation Information'
  )
  const [organisationName, setOrganisationName] = useState('')
const [organisationType, setOrganisationType] = useState('')
const [officialEmail, setOfficialEmail] = useState('')
const [contactNumber, setContactNumber] = useState('')
const [website, setWebsite] = useState('')
const [address, setAddress] = useState('')
const [city, setCity] = useState('')
const [state, setState] = useState('')
const [postalCode, setPostalCode] = useState('')
const [country, setCountry] = useState('India')
const [academicYear, setAcademicYear] = useState('')
const [termSystem, setTermSystem] = useState('')
const [defaultLanguage, setDefaultLanguage] = useState('English')
const [gradingScale, setGradingScale] = useState('')
const [dateFormat, setDateFormat] = useState('DD/MM/YYYY')
const [notificationPreference, setNotificationPreference] = useState('All Notifications')
const [timezone, setTimezone] = useState('Asia/Kolkata')
const [settingsSaved, setSettingsSaved] = useState(false)
const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
const resetCurrentSection = () => {
  if (selectedCategory === 'Organisation Information') {
    setOrganisationName('')
    setOrganisationType('')
  } else if (selectedCategory === 'Contact Information') {
    setOfficialEmail('')
    setContactNumber('')
    setWebsite('')
  } else if (selectedCategory === 'Address Details') {
    setAddress('')
    setCity('')
    setState('')
    setPostalCode('')
    setCountry('India')
  } else if (selectedCategory === 'Academic Configuration') {
    setAcademicYear('')
    setTermSystem('')
    setDefaultLanguage('English')
    setGradingScale('')
  } else if (selectedCategory === 'Account Preferences') {
    setDateFormat('DD/MM/YYYY')
    setNotificationPreference('All Notifications')
    setTimezone('Asia/Kolkata')
  }

  setSettingsSaved(false)
  setHasUnsavedChanges(false)
}
    const settingsCategories = [
      {
        title: 'Organisation Information',
        icon: '🏢',
        description: 'View organisation name and type.',
      },
      {
        title: 'Contact Information',
        icon: '📞',
        description: 'Manage official email and contact details.',
      },
      {
        title: 'Address Details',
        icon: '📍',
        description: 'View organisation address information.',
      },
      {
        title: 'Academic Configuration',
        icon: '🎓',
        description: 'Manage academic preferences and structure.',
      },
      {
        title: 'Account Preferences',
        icon: '⚙️',
        description: 'Manage organisation account preferences.',
      },
    ]
  
    return (
      <div className="org-dashboard">
        <div className="org-dashboard-heading">
          <div>
            <p className="org-login-label">CONFIGURATION</p>
            <h1>Organisation Settings</h1>
            <p>Manage your organisation's settings and preferences.</p>
          </div>
        </div>
  
        <div className="org-user-management-card">
          <h2>Settings Workspace</h2>
          <p>
            View and manage your organisation configuration
            from one central place.
          </p>
        </div>
  
        <div className="org-user-category-grid">
          {settingsCategories.map((category) => (
            <div
            className={`org-user-category ${
              selectedCategory === category.title ? 'org-settings-card-active' : ''
            }`}
            key={category.title}
            onClick={() => {
              if (hasUnsavedChanges) {
                const confirmed = window.confirm(
                  'You have unsaved changes. Do you want to leave this section without saving?'
                )
            
                if (!confirmed) return
              }
            
              setSelectedCategory(category.title)
              setSettingsSaved(false)
              setHasUnsavedChanges(false)
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
            
                if (hasUnsavedChanges) {
                  const confirmed = window.confirm(
                    'You have unsaved changes. Do you want to leave this section without saving?'
                  )
            
                  if (!confirmed) return
                }
            
                setSelectedCategory(category.title)
                setSettingsSaved(false)
                setHasUnsavedChanges(false)
              }
            }}
          >
              <span>{category.icon}</span>
              <h3>{category.title}</h3>
              <p>{category.description}</p>
            </div>
          ))}
        </div>
        <div
  className="org-settings-selected-panel"
  onChange={() => setHasUnsavedChanges(true)}
>
          <div className="org-settings-panel-heading">
            <span>⚙️</span>
            <div>
              <h2>{selectedCategory}</h2>
              <p>
                {settingsCategories.find(
                  (category) => category.title === selectedCategory
                )?.description}
              </p>
            </div>
            {selectedCategory === 'Organisation Information' && (
  <div className="org-settings-form">
    <div className="org-settings-field">
      <label>Organisation Name</label>
      <input
        type="text"
        placeholder="Enter organisation name"
        value={organisationName}
        onChange={(e) => setOrganisationName(e.target.value)}
      />
    </div>

    <div className="org-settings-field">
      <label>Organisation Type</label>
      <select
        value={organisationType}
        onChange={(e) => setOrganisationType(e.target.value)}
      >
        <option value="">Select Organisation Type</option>
        <option value="School">School</option>
        <option value="College / University">College / University</option>
        <option value="Corporate">Corporate</option>
        <option value="Training Institute">Training Institute</option>
      </select>
    </div>
  </div>
)}
{selectedCategory === 'Contact Information' && (
  <div className="org-settings-form">
    <div className="org-settings-field">
      <label>Official Email</label>
      <input
        type="email"
        placeholder="Enter official email"
        value={officialEmail}
        onChange={(e) => setOfficialEmail(e.target.value)}
      />
    </div>

    <div className="org-settings-field">
      <label>Contact Number</label>
      <input
        type="tel"
        placeholder="Enter contact number"
        value={contactNumber}
        onChange={(e) => setContactNumber(e.target.value)}
      />
    </div>

    <div className="org-settings-field">
      <label>Official Website</label>
      <input
        type="url"
        placeholder="Enter website URL"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
      />
    </div>
  </div>
)}
{selectedCategory === 'Address Details' && (
  <div className="org-settings-form">
    <div className="org-settings-field">
      <label>Street Address</label>
      <textarea
        placeholder="Enter street address"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
      />
    </div>

    <div className="org-settings-field">
      <label>City</label>
      <input
        type="text"
        placeholder="Enter city"
        value={city}
        onChange={(e) => setCity(e.target.value)}
      />
    </div>

    <div className="org-settings-field">
      <label>State</label>
      <input
        type="text"
        placeholder="Enter state"
        value={state}
        onChange={(e) => setState(e.target.value)}
      />
    </div>

    <div className="org-settings-field">
      <label>Postal Code</label>
      <input
        type="text"
        placeholder="Enter postal code"
        value={postalCode}
        onChange={(e) => setPostalCode(e.target.value)}
      />
    </div>

    <div className="org-settings-field">
      <label>Country</label>
      <input
        type="text"
        value={country}
        onChange={(e) => setCountry(e.target.value)}
      />
    </div>
  </div>
)}
{selectedCategory === 'Academic Configuration' && (
  <div className="org-settings-form">
    <div className="org-settings-field">
      <label>Academic Year</label>
      <input
        type="text"
        placeholder="Example: 2026-2027"
        value={academicYear}
        onChange={(e) => setAcademicYear(e.target.value)}
      />
    </div>

    <div className="org-settings-field">
      <label>Term / Semester System</label>
      <select
        value={termSystem}
        onChange={(e) => setTermSystem(e.target.value)}
      >
        <option value="">Select Term System</option>
        <option value="Semester">Semester</option>
        <option value="Trimester">Trimester</option>
        <option value="Quarter">Quarter</option>
        <option value="Annual">Annual</option>
      </select>
    </div>

    <div className="org-settings-field">
      <label>Default Language</label>
      <select
        value={defaultLanguage}
        onChange={(e) => setDefaultLanguage(e.target.value)}
      >
        <option value="English">English</option>
        <option value="Tamil">Tamil</option>
        <option value="Hindi">Hindi</option>
      </select>
    </div>

    <div className="org-settings-field">
      <label>Grading Scale</label>
      <select
        value={gradingScale}
        onChange={(e) => setGradingScale(e.target.value)}
      >
        <option value="">Select Grading Scale</option>
        <option value="Percentage">Percentage</option>
        <option value="CGPA">CGPA</option>
        <option value="GPA">GPA</option>
        <option value="Grade">Letter Grades</option>
      </select>
    </div>
  </div>
)}
{selectedCategory === 'Account Preferences' && (
  <div className="org-settings-form">
    <div className="org-settings-field">
      <label>Date Format</label>
      <select
        value={dateFormat}
        onChange={(e) => setDateFormat(e.target.value)}
      >
        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
      </select>
    </div>

    <div className="org-settings-field">
      <label>Notification Preference</label>
      <select
        value={notificationPreference}
        onChange={(e) => setNotificationPreference(e.target.value)}
      >
        <option value="All Notifications">All Notifications</option>
        <option value="Important Only">Important Only</option>
        <option value="None">None</option>
      </select>
    </div>

    <div className="org-settings-field">
      <label>Timezone</label>
      <select
        value={timezone}
        onChange={(e) => setTimezone(e.target.value)}
      >
        <option value="Asia/Kolkata">India (Asia/Kolkata)</option>
        <option value="UTC">UTC</option>
        <option value="Europe/London">London</option>
        <option value="America/New_York">New York</option>
      </select>
    </div>
  </div>
)}
<div className="org-settings-save-area">
  <button
    type="button"
    onClick={() => {
      setSettingsSaved(true)
      setHasUnsavedChanges(false)
    }}
  >
    Save Settings
  </button>
  <button
  type="button"
  className="org-settings-reset-button"
  onClick={() => {
    const confirmed = window.confirm(
      `Are you sure you want to reset ${selectedCategory}?`
    )
  
    if (confirmed) {
      resetCurrentSection()
    }
  }}
>
  Reset Changes
</button>

  {settingsSaved && (
    <p className="org-settings-success">
      Settings saved successfully!
    </p>
  )}
</div>
          </div>
        </div>
      </div>
    )
  }
  
  export default OrganisationSettings
  