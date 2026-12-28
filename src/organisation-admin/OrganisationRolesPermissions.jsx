import { useState, useEffect } from 'react'
import '../styles/organisation-roles-permissions.css'
const roleModules = {
  Teacher: [
    { name: 'Dashboard', actions: ['View', 'Edit'] },
    { name: 'My Courses', actions: ['View', 'Create', 'Edit', 'Delete'] },
    { name: 'Course Materials', actions: ['View', 'Upload', 'Edit', 'Delete', 'Download'] },
    { name: 'Assignments', actions: ['View', 'Create', 'Edit', 'Delete', 'Publish'] },
    { name: 'Assessments', actions: ['View', 'Create', 'Edit', 'Delete', 'Publish'] },
    { name: 'Student Management', actions: ['View', 'Create', 'Edit', 'Delete'] },
    { name: 'Submissions', actions: ['View', 'Download', 'Evaluate', 'Return'] },
    { name: 'Grade Management', actions: ['View', 'Create', 'Edit', 'Publish'] },
    { name: 'Student Progress', actions: ['View', 'Download', 'Create', 'Edit', 'Delete'] },
    { name: 'Discussions', actions: ['View', 'Create', 'Reply', 'Edit', 'Delete'] },
    { name: 'Calendar', actions: ['View', 'Create', 'Edit', 'Delete'] },
    { name: 'Profile', actions: ['View', 'Edit'] },
  ],
  Student: [
    { name: 'Dashboard', actions: ['View'] },
    { name: 'My Profile', actions: ['View', 'Edit'] },
    { name: 'My Subjects', actions: ['View'] },
    { name: 'My Timetable', actions: ['View'] },
    { name: 'Study Materials', actions: ['View', 'Download'] },
    { name: 'Assignments', actions: ['View', 'Download', 'Submit'] },
    { name: 'Examinations', actions: ['View', 'Attempt', 'Submit'] },
    { name: 'Results', actions: ['View', 'Download'] },
    { name: 'Announcements', actions: ['View'] },
    { name: 'Notifications', actions: ['View', 'Mark as Read'] },
  ],
}

function OrganisationRolesPermissions() {
  const [activeRole, setActiveRole] = useState('Teacher')
  const [permissions, setPermissions] = useState({
    Teacher: {},
    Student: {},
  })
  
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  useEffect(() => {
    async function loadPermissions() {
      try {
        const token = localStorage.getItem('nexoraToken')
  
        if (!token) {
          console.warn('Preview mode: No login token found.')
          setIsLoading(false)
          return
        }
  
        const response = await fetch(
          'http://localhost:5000/api/organisation-permissions',
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )
  
        const data = await response.json()
  
        if (!response.ok) {
          throw new Error(data.message || 'Unable to load permissions')
        }
  
        setPermissions({
          Teacher: data.permissions?.Teacher || {},
          Student: data.permissions?.Student || {},
        })
      } catch (error) {
        console.error('Load permissions error:', error)
        alert(error.message || 'Unable to load permissions.')
      } finally {
        setIsLoading(false)
      }
    }
  
    loadPermissions()
  }, [])

  const modules = roleModules[activeRole]

  const selectedCount = Object.values(
    permissions[activeRole]
  ).filter(Boolean).length

  const totalCount = modules.reduce(
    (total, module) => total + module.actions.length,
    0
  )

  function togglePermission(moduleName, action) {
    const key = `${moduleName}:${action}`

    setPermissions((previous) => ({
      ...previous,
      [activeRole]: {
        ...previous[activeRole],
        [key]: !previous[activeRole][key],
      },
    }))
  }

  function selectAll() {
    const updatedRole = {}

    modules.forEach((module) => {
      module.actions.forEach((action) => {
        updatedRole[`${module.name}:${action}`] = true
      })
    })

    setPermissions((previous) => ({
      ...previous,
      [activeRole]: updatedRole,
    }))
  }

  function clearAll() {
    setPermissions((previous) => ({
      ...previous,
      [activeRole]: {},
    }))
  }

  async function handleSave() {
    try {
      setIsSaving(true)
  
      const token = localStorage.getItem('nexoraToken')
  
      if (!token) {
        throw new Error('Please log in again.')
      }
  
      const role = activeRole.toUpperCase()
  
      const response = await fetch(
        `http://localhost:5000/api/organisation-permissions/${role}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            permissions: permissions[activeRole],
          }),
        }
      )
  
      const data = await response.json()
  
      if (!response.ok) {
        throw new Error(data.message || 'Unable to save permissions')
      }
  
      alert(`${activeRole} permissions saved successfully!`)
    } catch (error) {
      console.error('Save permissions error:', error)
      alert(error.message || 'Unable to save permissions.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="rp-page">
      {isLoading && <p>Loading saved permissions...</p>}
      <div className="rp-page-header">
        <div>
          <span className="rp-eyebrow">ACCESS CONTROL</span>
          <h1>Roles &amp; Permissions</h1>
          <p>
            Manage module access and permissions for teachers and students
            within your organisation.
          </p>
        </div>
      </div>

      <div className="rp-summary-grid">
        <div className="rp-summary-card">
          <span className="rp-summary-icon">T</span>
          <div>
            <h3>Teacher</h3>
            <p>{roleModules.Teacher.length} available modules</p>
          </div>
          <span className="rp-summary-number">
  {roleModules.Teacher.length}
</span>
        </div>

        <div className="rp-summary-card">
          <span className="rp-summary-icon">S</span>
          <div>
            <h3>Student</h3>
            <p>{roleModules.Student.length} available modules</p>
          </div>
          
        </div>
      </div>

      <section className="rp-main-card">
        <div className="rp-section-heading">
          <div>
            <h2>Configure Role Access</h2>
            <p>
              Select a role and choose the actions it can perform in each
              module.
            </p>
          </div>
        </div>

        <div className="rp-role-tabs">
          <button
            type="button"
            className={activeRole === 'Teacher' ? 'active' : ''}
            onClick={() => setActiveRole('Teacher')}
          >
            <span className="rp-tab-letter">T</span>
            Teacher
            <span className="rp-tab-count">{roleModules.Teacher.length}</span>
          </button>

          <button
            type="button"
            className={activeRole === 'Student' ? 'active' : ''}
            onClick={() => setActiveRole('Student')}
          >
            <span className="rp-tab-letter">S</span>
            Student
            <span className="rp-tab-count">{roleModules.Student.length}</span>
          </button>
        </div>

        <div className="rp-permission-toolbar">
          <div>
            <h3>{activeRole} Module Permissions</h3>
            <p>
              {selectedCount} of {totalCount} permissions selected
            </p>
          </div>

          <div className="rp-toolbar-actions">
            <button type="button" className="rp-light-button" onClick={clearAll}>
              Clear All
            </button>
            <button type="button" className="rp-dark-button" onClick={selectAll}>
              Select All
            </button>
          </div>
        </div>

        <div className="rp-progress-track">
          <div
            className="rp-progress-fill"
            style={{
              width: `${totalCount ? (selectedCount / totalCount) * 100 : 0}%`,
            }}
          />
        </div>

        <div className="rp-module-grid">
          {modules.map((module, index) => {
            const moduleSelected = module.actions.filter(
              (action) =>
                permissions[activeRole][`${module.name}:${action}`]
            ).length

            return (
              <article className="rp-module-card" key={module.name}>
                <div className="rp-module-heading">
                  <div className="rp-module-number">
                    {String(index + 1).padStart(2, '0')}
                  </div>

                  <div className="rp-module-title">
                    <h3>{module.name}</h3>
                    <p>
                      {moduleSelected} of {module.actions.length} selected
                    </p>
                  </div>
                </div>

                <div className="rp-permission-options">
                  {module.actions.map((action) => {
                    const key = `${module.name}:${action}`

                    return (
                      <label className="rp-permission-option" key={key}>
                        <input
                          type="checkbox"
                          checked={!!permissions[activeRole][key]}
                          onChange={() =>
                            togglePermission(module.name, action)
                          }
                        />
                        <span>{action}</span>
                      </label>
                    )
                  })}
                </div>
              </article>
            )
          })}
        </div>

        <div className="rp-save-footer">
          <div>
            <strong>{activeRole} permissions</strong>
            <p>
              {selectedCount} permissions currently selected
            </p>
          </div>

          <button
  type="button"
  className="rp-save-button"
  onClick={handleSave}
  disabled={isSaving || isLoading}
>
  {isLoading
    ? 'Loading...'
    : isSaving
      ? 'Saving...'
      : 'Save Permissions'}
</button>
        </div>
      </section>
    </div>
  )
}

export default OrganisationRolesPermissions
