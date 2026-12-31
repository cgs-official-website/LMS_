
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerSettings.css'

const defaultPreferences = {
  courseUpdates: true,
  assignmentReminders: true,
  examinationNotifications: true,
  resultNotifications: true,
  certificateNotifications: true,
  announcements: true,
  emailNotifications: true
}

const defaultLearningPreferences = {
  preferredLanguage: 'English',
  difficultyLevel: 'BEGINNER',
  learningFormat: 'VIDEO',
  dailyLearningMinutes: 30,
  preferredStudyTime: 'ANYTIME'
}

const defaultPrivacyPreferences = {
  profileVisibility: 'PRIVATE',
  learningActivityVisible: false,
  progressSharing: false,
  analyticsConsent: false
}

function LearnerSettings() {
  const [activeTab, setActiveTab] = useState('account')

  // Account
  const [account, setAccount] = useState({
    name: '',
    email: ''
  })

  const [accountMessage, setAccountMessage] = useState('')
  const [accountError, setAccountError] = useState('')
  const [accountLoading, setAccountLoading] = useState(false)
  const [fetchLoading, setFetchLoading] = useState(true)

  // Password
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordLoading, setPasswordLoading] = useState(false)

  // Notifications
  const [preferences, setPreferences] = useState(defaultPreferences)
  const [notificationMessage, setNotificationMessage] = useState('')
  const [notificationError, setNotificationError] = useState('')
  const [notificationLoading, setNotificationLoading] = useState(false)
  const [notificationFetchLoading, setNotificationFetchLoading] =
    useState(false)

  // Learning Preferences
  const [learningPreferences, setLearningPreferences] = useState(
    defaultLearningPreferences
  )

  const [learningMessage, setLearningMessage] = useState('')
  const [learningError, setLearningError] = useState('')
  const [learningLoading, setLearningLoading] = useState(false)
  const [learningFetchLoading, setLearningFetchLoading] = useState(false)

  // Privacy
  const [privacyPreferences, setPrivacyPreferences] = useState(
    defaultPrivacyPreferences
  )

  const [privacyMessage, setPrivacyMessage] = useState('')
  const [privacyError, setPrivacyError] = useState('')
  const [privacyLoading, setPrivacyLoading] = useState(false)
  const [privacyFetchLoading, setPrivacyFetchLoading] = useState(false)

  useEffect(() => {
    fetchAccountDetails()
  }, [])

  // ACCOUNT FUNCTIONS

  const fetchAccountDetails = async () => {
    try {
      const response = await api.get('/auth/account')

      setAccount({
        name: response.data.user.name || '',
        email: response.data.user.email || ''
      })
    } catch (err) {
      setAccountError(
        err.response?.data?.message || 'Unable to load account details'
      )
    } finally {
      setFetchLoading(false)
    }
  }

  const handleAccountChange = (e) => {
    setAccount({
      ...account,
      [e.target.name]: e.target.value
    })
  }

  const handleAccountSubmit = async (e) => {
    e.preventDefault()
    setAccountMessage('')
    setAccountError('')
    setAccountLoading(true)

    try {
      const response = await api.put('/auth/account', account)

      setAccount({
        name: response.data.user.name,
        email: response.data.user.email
      })

      setAccountMessage(response.data.message)
    } catch (err) {
      setAccountError(
        err.response?.data?.message || 'Unable to update account'
      )
    } finally {
      setAccountLoading(false)
    }
  }

  // PASSWORD FUNCTIONS

  const handlePasswordChange = (e) => {
    setPasswordForm({
      ...passwordForm,
      [e.target.name]: e.target.value
    })
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setPasswordMessage('')
    setPasswordError('')

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New password and confirm password do not match')
      return
    }

    setPasswordLoading(true)

    try {
      const response = await api.put(
        '/auth/change-password',
        passwordForm
      )

      setPasswordMessage(response.data.message)

      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      })
    } catch (err) {
      setPasswordError(
        err.response?.data?.message || 'Unable to change password'
      )
    } finally {
      setPasswordLoading(false)
    }
  }

  // NOTIFICATION FUNCTIONS

  const fetchNotificationPreferences = async () => {
    setNotificationFetchLoading(true)
    setNotificationError('')
    setNotificationMessage('')

    try {
      const response = await api.get('/learner-notification-preferences')

      setPreferences({
        ...defaultPreferences,
        ...response.data.preferences
      })
    } catch (err) {
      setNotificationError(
        err.response?.data?.message ||
        'Unable to load notification preferences'
      )
    } finally {
      setNotificationFetchLoading(false)
    }
  }

  const handlePreferenceChange = (e) => {
    const { name, checked } = e.target

    setPreferences((previous) => ({
      ...previous,
      [name]: checked
    }))
  }

  const handleNotificationSubmit = async (e) => {
    e.preventDefault()
    setNotificationMessage('')
    setNotificationError('')
    setNotificationLoading(true)

    try {
      const response = await api.put(
        '/learner-notification-preferences',
        preferences
      )

      setPreferences({
        ...defaultPreferences,
        ...response.data.preferences
      })

      setNotificationMessage(response.data.message)
    } catch (err) {
      setNotificationError(
        err.response?.data?.message ||
        'Unable to save notification preferences'
      )
    } finally {
      setNotificationLoading(false)
    }
  }

  // LEARNING PREFERENCE FUNCTIONS

  const fetchLearningPreferences = async () => {
    setLearningFetchLoading(true)
    setLearningError('')
    setLearningMessage('')

    try {
      const response = await api.get('/learner-learning-preferences')

      setLearningPreferences({
        ...defaultLearningPreferences,
        ...response.data.preferences
      })
    } catch (err) {
      setLearningError(
        err.response?.data?.message ||
        'Unable to load learning preferences'
      )
    } finally {
      setLearningFetchLoading(false)
    }
  }

  const handleLearningChange = (e) => {
    const { name, value } = e.target

    setLearningPreferences((previous) => ({
      ...previous,
      [name]: name === 'dailyLearningMinutes'
        ? Number(value)
        : value
    }))
  }

  const handleLearningSubmit = async (e) => {
    e.preventDefault()
    setLearningMessage('')
    setLearningError('')

    setLearningLoading(true)

    try {
      const response = await api.put(
        '/learner-learning-preferences',
        learningPreferences
      )

      setLearningPreferences({
        ...defaultLearningPreferences,
        ...response.data.preferences
      })

      setLearningMessage(response.data.message)
    } catch (err) {
      setLearningError(
        err.response?.data?.message ||
        'Unable to save learning preferences'
      )
    } finally {
      setLearningLoading(false)
    }
  }

  // PRIVACY FUNCTIONS

  const fetchPrivacyPreferences = async () => {
    setPrivacyFetchLoading(true)
    setPrivacyError('')
    setPrivacyMessage('')

    try {
      const response = await api.get('/learner-privacy-preferences')

      setPrivacyPreferences({
        ...defaultPrivacyPreferences,
        ...response.data.preferences
      })
    } catch (err) {
      setPrivacyError(
        err.response?.data?.message ||
        'Unable to load privacy preferences'
      )
    } finally {
      setPrivacyFetchLoading(false)
    }
  }

  const handlePrivacyChange = (e) => {
    const { name, value, checked, type } = e.target

    setPrivacyPreferences((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handlePrivacySubmit = async (e) => {
    e.preventDefault()
    setPrivacyMessage('')
    setPrivacyError('')
    setPrivacyLoading(true)

    try {
      const response = await api.put(
        '/learner-privacy-preferences',
        privacyPreferences
      )

      setPrivacyPreferences({
        ...defaultPrivacyPreferences,
        ...response.data.preferences
      })

      setPrivacyMessage(response.data.message)
    } catch (err) {
      setPrivacyError(
        err.response?.data?.message ||
        'Unable to save privacy preferences'
      )
    } finally {
      setPrivacyLoading(false)
    }
  }

  // OPTIONS

  const notificationOptions = [
    {
      name: 'courseUpdates',
      label: 'Course Updates',
      description: 'Receive updates about your enrolled courses.'
    },
    {
      name: 'assignmentReminders',
      label: 'Assignment Reminders',
      description: 'Get reminders about upcoming assignments.'
    },
    {
      name: 'examinationNotifications',
      label: 'Examination Notifications',
      description: 'Receive examination schedules and updates.'
    },
    {
      name: 'resultNotifications',
      label: 'Results & Progress',
      description: 'Get notified when examination results are published.'
    },
    {
      name: 'certificateNotifications',
      label: 'Certificates',
      description: 'Receive updates when certificates become available.'
    },
    {
      name: 'announcements',
      label: 'Announcements',
      description: 'Receive important announcements.'
    },
    {
      name: 'emailNotifications',
      label: 'Email Notifications',
      description: 'Allow notification emails to be sent to your registered email.'
    }
  ]

  const privacyOptions = [
    {
      name: 'learningActivityVisible',
      label: 'Learning Activity Visibility',
      description: 'Allow others to see your learning activity.'
    },
    {
      name: 'progressSharing',
      label: 'Progress Sharing',
      description: 'Allow your learning progress to be shared.'
    },
    {
      name: 'analyticsConsent',
      label: 'Analytics Consent',
      description: 'Allow usage data to be used to improve the learning experience.'
    }
  ]

  return (
    <div className="learner-settings-page">

      <div className="settings-header">
        <h1>Settings</h1>
        <p>Manage your account and learning preferences.</p>
      </div>

      <div className="settings-container">

        {/* SIDEBAR */}

        <aside className="settings-sidebar">

          <button
            className={activeTab === 'account' ? 'active' : ''}
            onClick={() => setActiveTab('account')}
          >
            Account Settings
          </button>

          <button
            className={activeTab === 'password' ? 'active' : ''}
            onClick={() => setActiveTab('password')}
          >
            Change Password
          </button>

          <button
            className={activeTab === 'notifications' ? 'active' : ''}
            onClick={() => {
              setActiveTab('notifications')
              fetchNotificationPreferences()
            }}
          >
            Notification Preferences
          </button>

          <button
            className={activeTab === 'learning' ? 'active' : ''}
            onClick={() => {
              setActiveTab('learning')
              fetchLearningPreferences()
            }}
          >
            Learning Preferences
          </button>

          <button
            className={activeTab === 'privacy' ? 'active' : ''}
            onClick={() => {
              setActiveTab('privacy')
              fetchPrivacyPreferences()
            }}
          >
            Privacy Settings
          </button>

        </aside>

        {/* SETTINGS CONTENT */}

        <section className="settings-content">

          {/* ACCOUNT SETTINGS */}

          {activeTab === 'account' && (
            <div>
              <h2>Account Settings</h2>
              <p>Manage your personal account information.</p>

              {accountMessage && (
                <div className="settings-success">
                  {accountMessage}
                </div>
              )}

              {accountError && (
                <div className="settings-error">
                  {accountError}
                </div>
              )}

              {fetchLoading ? (
                <p>Loading account details...</p>
              ) : (
                <form
                  className="settings-password-form"
                  onSubmit={handleAccountSubmit}
                >
                  <label>Full Name</label>

                  <input
                    type="text"
                    name="name"
                    value={account.name}
                    onChange={handleAccountChange}
                    required
                  />

                  <label>Email Address</label>

                  <input
                    type="email"
                    name="email"
                    value={account.email}
                    onChange={handleAccountChange}
                    required
                  />

                  <button type="submit" disabled={accountLoading}>
                    {accountLoading ? 'Saving...' : 'Save Changes'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* CHANGE PASSWORD */}

          {activeTab === 'password' && (
            <div>
              <h2>Change Password</h2>
              <p>Keep your account secure with a strong password.</p>

              {passwordMessage && (
                <div className="settings-success">
                  {passwordMessage}
                </div>
              )}

              {passwordError && (
                <div className="settings-error">
                  {passwordError}
                </div>
              )}

              <form
                className="settings-password-form"
                onSubmit={handlePasswordSubmit}
              >
                <label>Current Password</label>

                <input
                  type="password"
                  name="currentPassword"
                  value={passwordForm.currentPassword}
                  onChange={handlePasswordChange}
                  required
                />

                <label>New Password</label>

                <input
                  type="password"
                  name="newPassword"
                  value={passwordForm.newPassword}
                  onChange={handlePasswordChange}
                  minLength="8"
                  required
                />

                <label>Confirm New Password</label>

                <input
                  type="password"
                  name="confirmPassword"
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordChange}
                  minLength="8"
                  required
                />

                <button type="submit" disabled={passwordLoading}>
                  {passwordLoading ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}

          {/* NOTIFICATION PREFERENCES */}

          {activeTab === 'notifications' && (
            <div>
              <h2>Notification Preferences</h2>
              <p>Choose which notifications you want to receive.</p>

              {notificationMessage && (
                <div className="settings-success">
                  {notificationMessage}
                </div>
              )}

              {notificationError && (
                <div className="settings-error">
                  {notificationError}
                </div>
              )}

              {notificationFetchLoading ? (
                <p>Loading notification preferences...</p>
              ) : (
                <form
                  className="notification-preferences-form"
                  onSubmit={handleNotificationSubmit}
                >
                  {notificationOptions.map((option) => (
                    <div
                      className="notification-option"
                      key={option.name}
                    >
                      <div className="notification-option-info">
                        <h3>{option.label}</h3>
                        <p>{option.description}</p>
                      </div>

                      <label className="notification-toggle">
                        <input
                          type="checkbox"
                          name={option.name}
                          checked={preferences[option.name]}
                          onChange={handlePreferenceChange}
                        />

                        <span className="notification-toggle-slider"></span>
                      </label>
                    </div>
                  ))}

                  <button
                    type="submit"
                    className="settings-save-btn"
                    disabled={notificationLoading}
                  >
                    {notificationLoading ? 'Saving...' : 'Save Preferences'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* LEARNING PREFERENCES */}

          {activeTab === 'learning' && (
            <div>
              <h2>Learning Preferences</h2>
              <p>Customize your learning experience based on your preferences.</p>

              {learningMessage && (
                <div className="settings-success">
                  {learningMessage}
                </div>
              )}

              {learningError && (
                <div className="settings-error">
                  {learningError}
                </div>
              )}

              {learningFetchLoading ? (
                <p>Loading learning preferences...</p>
              ) : (
                <form
                  className="notification-preferences-form"
                  onSubmit={handleLearningSubmit}
                >
                  <label>Preferred Language</label>

                  <select
                    name="preferredLanguage"
                    value={learningPreferences.preferredLanguage}
                    onChange={handleLearningChange}
                  >
                    <option value="English">English</option>
                    <option value="Tamil">Tamil</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Malayalam">Malayalam</option>
                    <option value="Telugu">Telugu</option>
                  </select>

                  <label>Difficulty Level</label>

                  <select
                    name="difficultyLevel"
                    value={learningPreferences.difficultyLevel}
                    onChange={handleLearningChange}
                  >
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>

                  <label>Preferred Learning Format</label>

                  <select
                    name="learningFormat"
                    value={learningPreferences.learningFormat}
                    onChange={handleLearningChange}
                  >
                    <option value="VIDEO">Video Lessons</option>
                    <option value="READING">Reading Materials</option>
                    <option value="INTERACTIVE">Interactive Learning</option>
                  </select>

                  <label>Daily Learning Time (Minutes)</label>

                  <input
                    type="number"
                    name="dailyLearningMinutes"
                    min="5"
                    max="480"
                    value={learningPreferences.dailyLearningMinutes}
                    onChange={handleLearningChange}
                    required
                  />

                  <label>Preferred Study Time</label>

                  <select
                    name="preferredStudyTime"
                    value={learningPreferences.preferredStudyTime}
                    onChange={handleLearningChange}
                  >
                    <option value="MORNING">Morning</option>
                    <option value="AFTERNOON">Afternoon</option>
                    <option value="EVENING">Evening</option>
                    <option value="ANYTIME">Anytime</option>
                  </select>

                  <button
                    type="submit"
                    className="settings-save-btn"
                    disabled={learningLoading}
                  >
                    {learningLoading
                      ? 'Saving...'
                      : 'Save Learning Preferences'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* PRIVACY SETTINGS */}

          {activeTab === 'privacy' && (
            <div>
              <h2>Privacy Settings</h2>
              <p>Control how your profile and learning information are shared.</p>

              {privacyMessage && (
                <div className="settings-success">
                  {privacyMessage}
                </div>
              )}

              {privacyError && (
                <div className="settings-error">
                  {privacyError}
                </div>
              )}

              {privacyFetchLoading ? (
                <p>Loading privacy preferences...</p>
              ) : (
                <form
                  className="notification-preferences-form"
                  onSubmit={handlePrivacySubmit}
                >
                  <div className="privacy-profile-option">
                    <label htmlFor="profileVisibility">
                      Profile Visibility
                    </label>

                    <p>Choose who can view your learner profile.</p>

                    <select
                      id="profileVisibility"
                      name="profileVisibility"
                      value={privacyPreferences.profileVisibility}
                      onChange={handlePrivacyChange}
                    >
                      <option value="PRIVATE">Private</option>
                      <option value="PUBLIC">Public</option>
                    </select>
                  </div>

                  {privacyOptions.map((option) => (
                    <div
                      className="notification-option"
                      key={option.name}
                    >
                      <div className="notification-option-info">
                        <h3>{option.label}</h3>
                        <p>{option.description}</p>
                      </div>

                      <label className="notification-toggle">
                        <input
                          type="checkbox"
                          name={option.name}
                          checked={privacyPreferences[option.name]}
                          onChange={handlePrivacyChange}
                        />

                        <span className="notification-toggle-slider"></span>
                      </label>
                    </div>
                  ))}

                  <button
                    type="submit"
                    className="settings-save-btn"
                    disabled={privacyLoading}
                  >
                    {privacyLoading
                      ? 'Saving...'
                      : 'Save Privacy Settings'}
                  </button>
                </form>
              )}
            </div>
          )}

        </section>
      </div>
    </div>
  )
}

export default LearnerSettings
