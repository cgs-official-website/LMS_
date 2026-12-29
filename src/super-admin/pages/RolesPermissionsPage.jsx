import { useEffect, useRef, useState } from 'react'
import { apiRequest } from '../../services/api.js'
import { PageHeader, Toast } from '../components/UI.jsx'

const ROLES = [
  { key: 'ORGANISATION_ADMIN', label: 'Organisation Admin', description: 'Manages permitted activity within an assigned organisation.' },
  { key: 'LEARNER', label: 'Individual Learner', description: 'Uses the LMS as an individual learner. Course purchases and subscription entitlements are managed separately.' },
  { key: 'INSTRUCTOR', label: 'Independent Instructor', description: 'Creates and manages instructor-owned courses and learning content.' },
]
const MANAGED_ROLE_KEYS = ROLES.map((role) => role.key)
const ACTION_COLUMNS = [
  { key: 'view', label: 'View' },
  { key: 'create', label: 'Create' },
  { key: 'update', label: 'Update' },
  { key: 'delete', label: 'Delete' },
]
const ACTION_COLUMN_BY_SUFFIX = {
  view: 'view',
  create: 'create',
  edit: 'update',
  delete: 'delete',
}

function humanizeKeyPart(value) {
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function groupPermissionsByFeature(permissions) {
  const groups = new Map()

  permissions.forEach((permission) => {
    const segments = permission.key.split('.')
    const featureKey = segments[1] || 'general'
    const suffix = segments[segments.length - 1]
    const actionColumn = ACTION_COLUMN_BY_SUFFIX[suffix]
    const subFeatureParts = actionColumn ? segments.slice(2, -1) : []
    const groupKey = [featureKey, ...subFeatureParts].join('.')
    let group = groups.get(groupKey)

    if (!group) {
      const featureLabel = humanizeKeyPart(featureKey)
      const subFeatureLabel = subFeatureParts.map(humanizeKeyPart).join(' / ')
      group = {
        key: groupKey,
        label: subFeatureLabel ? `${featureLabel} / ${subFeatureLabel}` : featureLabel,
        permissions: [],
        actions: {},
        special: [],
      }
      groups.set(groupKey, group)
    }

    group.permissions.push(permission)
    if (actionColumn) group.actions[actionColumn] = permission
    else group.special.push(permission)
  })

  return Array.from(groups.values())
}

function parsePermissionRoles(data) {
  if (!Array.isArray(data?.roles)) {
    throw new Error('The permissions API returned an invalid response.')
  }

  const permissionsByRole = new Map(data.roles.map((item) => [item.role, item]))
  return ROLES.map(({ key }) => {
    const rolePermissions = permissionsByRole.get(key)
    if (!rolePermissions || !Array.isArray(rolePermissions.permissions)) {
      throw new Error(`The permissions API did not return ${key}.`)
    }
    return rolePermissions
  })
}

function hasPermissionChanges(role, draftRoles, savedRoles) {
  const getGrantedKeys = (roles) => (
    (roles.find((item) => item.role === role)?.permissions || [])
      .filter((permission) => permission.granted)
      .map((permission) => permission.key)
      .sort()
  )

  return JSON.stringify(getGrantedKeys(draftRoles)) !== JSON.stringify(getGrantedKeys(savedRoles))
}

function PermissionCheckbox({ checked, indeterminate = false, ...props }) {
  const inputRef = useRef(null)

  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate
  }, [indeterminate])

  return <input ref={inputRef} type="checkbox" checked={checked} {...props} />
}

export default function RolesPermissionsPage() {
  const [selectedRoleKey, setSelectedRoleKey] = useState(ROLES[0].key)
  const [permissions, setPermissions] = useState([])
  const [savedPermissions, setSavedPermissions] = useState([])
  const [permissionsLoading, setPermissionsLoading] = useState(true)
  const [permissionsError, setPermissionsError] = useState('')
  const [savingRole, setSavingRole] = useState('')
  const [toast, setToast] = useState('')

  async function loadPermissions() {
    setPermissionsLoading(true)
    setPermissionsError('')
    try {
      const data = await apiRequest('/permissions/roles')
      const loadedPermissions = parsePermissionRoles(data)
      setPermissions(loadedPermissions)
      setSavedPermissions(loadedPermissions)
    } catch (error) {
      setPermissionsError(error.message || 'Unable to load role permissions.')
    } finally {
      setPermissionsLoading(false)
    }
  }

  useEffect(() => {
    let active = true

    apiRequest('/permissions/roles')
      .then((data) => {
        const loadedPermissions = parsePermissionRoles(data)
        if (active) {
          setPermissions(loadedPermissions)
          setSavedPermissions(loadedPermissions)
          setPermissionsError('')
        }
      })
      .catch((error) => {
        if (active) setPermissionsError(error.message || 'Unable to load role permissions.')
      })
      .finally(() => {
        if (active) setPermissionsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const selectedRole = permissions.find((role) => role.role === selectedRoleKey)
  const permissionGroups = selectedRole
    ? groupPermissionsByFeature(selectedRole.permissions)
    : []
  const hasChanges = selectedRole
    ? hasPermissionChanges(selectedRole.role, permissions, savedPermissions)
    : false

  function togglePermission(role, permissionKey) {
    if (!MANAGED_ROLE_KEYS.includes(role)) return
    setPermissions((previous) => previous.map((roleItem) => (
      roleItem.role !== role
        ? roleItem
        : {
          ...roleItem,
          permissions: roleItem.permissions.map((permission) => permission.key !== permissionKey
            ? permission
            : { ...permission, granted: !permission.granted }),
        }
    )))
  }

  function setFeaturePermissions(role, permissionKeys, granted) {
    if (!MANAGED_ROLE_KEYS.includes(role)) return
    const keys = new Set(permissionKeys)
    setPermissions((previous) => previous.map((roleItem) => (
      roleItem.role !== role
        ? roleItem
        : {
          ...roleItem,
          permissions: roleItem.permissions.map((permission) => (
            keys.has(permission.key) ? { ...permission, granted } : permission
          )),
        }
    )))
  }

  function cancelChanges(role) {
    const savedRole = savedPermissions.find((item) => item.role === role)
    if (!savedRole) return
    setPermissions((previous) => previous.map((item) => item.role === role ? savedRole : item))
  }

  async function savePermissions(role) {
    const rolePermissions = permissions.find((item) => item.role === role)
    if (!rolePermissions || !MANAGED_ROLE_KEYS.includes(role)) return

    const permissionKeys = rolePermissions.permissions
      .filter((permission) => permission.granted)
      .map((permission) => permission.key)

    try {
      setSavingRole(role)
      setPermissionsError('')
      const result = await apiRequest(`/permissions/roles/${role}`, {
        method: 'PUT',
        body: JSON.stringify({ permissionKeys }),
      })
      setPermissions((previous) => previous.map((item) => item.role === role ? result.role : item))
      setSavedPermissions((previous) => previous.map((item) => item.role === role ? result.role : item))
      setToast(`${rolePermissions.label} permissions saved successfully.`)

      try {
        const data = await apiRequest('/permissions/roles')
        const refreshedPermissions = parsePermissionRoles(data)
        setPermissions(refreshedPermissions)
        setSavedPermissions(refreshedPermissions)
      } catch (error) {
        setPermissionsError(`Permissions were saved, but reloading them failed: ${error.message || 'request failed'}`)
      }
    } catch (error) {
      setPermissionsError(error.message || `Unable to save ${rolePermissions.label} permissions.`)
    } finally {
      setSavingRole('')
    }
  }

  return (
    <div className="sa-dashboard sa-preview-page">
      <PageHeader
        eyebrow="ACCESS GOVERNANCE"
        title="Roles & Permissions"
        description="Choose a role to review and configure its permissions."
        status="Backend permission policy"
      />
      <div className="sa-access-rule">
        <strong>Permission policy, not subscription access</strong>
        <p>These settings define allowed actions, not record ownership. Protected business routes must also enforce own-record or active-organisation scope. Subscription entitlements remain separate.</p>
        <span>Role permissions ≠ user role ≠ subscription entitlements</span>
      </div>

      {permissionsLoading && <p className="sa-preview-notice" role="status">Loading saved role permissions...</p>}
      {permissionsError && (
        <p className="sa-form-error" role="alert">
          {permissionsError}
          <button type="button" className="sa-text-button" onClick={loadPermissions}>Retry</button>
        </p>
      )}

      <section className="sa-permission-role-picker" aria-labelledby="role-picker-heading">
        <div className="sa-permission-role-picker-heading">
          <div>
            <h2 id="role-picker-heading">Choose a role</h2>
            <p>Select one of the three roles managed by Super Admin.</p>
          </div>
          <span className="sa-status">3 managed roles</span>
        </div>
        <div className="sa-permission-role-options" role="group" aria-label="Select a role">
          {ROLES.map((role) => (
            <button
              type="button"
              aria-pressed={selectedRoleKey === role.key}
              className="sa-permission-role-option"
              key={role.key}
              onClick={() => setSelectedRoleKey(role.key)}
            >
              <span className="sa-permission-role-symbol">{role.label.split(' ').map((word) => word[0]).join('')}</span>
              <strong>{role.label}</strong>
              <small>{role.description}</small>
            </button>
          ))}
        </div>
      </section>

      {selectedRole && (
        <section className="sa-dashboard-section sa-permission-section">
          <div className="sa-permission-matrix-heading">
            <div>
              <span className="sa-permission-role-key">{selectedRole.role}</span>
              <h2>{selectedRole.label} permissions</h2>
              <p>Choose actions by feature. “All” includes that feature’s available actions and any special permissions.</p>
            </div>
            <span className="sa-status">Saved to backend</span>
          </div>

          <div className="sa-permission-table-wrapper">
            <table className="sa-table sa-permission-matrix-table">
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  <th scope="col">All</th>
                  {ACTION_COLUMNS.map((column) => <th scope="col" key={column.key}>{column.label}</th>)}
                  <th scope="col">Other permissions</th>
                </tr>
              </thead>
              <tbody>
                {permissionGroups.map((group) => {
                  const grantedCount = group.permissions.filter((permission) => permission.granted).length
                  const allGranted = grantedCount === group.permissions.length
                  const someGranted = grantedCount > 0 && !allGranted
                  const groupPermissionKeys = group.permissions.map((permission) => permission.key)
                  const scopeLabel = group.permissions[0]?.scope === 'organisation'
                    ? 'Assigned organisation'
                    : 'Own account'

                  return (
                    <tr key={group.key}>
                      <td>
                        <div className="sa-permission-feature">
                          <strong>{group.label}</strong>
                          <small>{scopeLabel}</small>
                        </div>
                      </td>
                      <td className="sa-permission-checkbox-cell">
                        <PermissionCheckbox
                          checked={allGranted}
                          indeterminate={someGranted}
                          aria-label={`All available permissions for ${group.label}`}
                          disabled={Boolean(savingRole)}
                          onChange={(event) => setFeaturePermissions(selectedRole.role, groupPermissionKeys, event.target.checked)}
                        />
                      </td>
                      {ACTION_COLUMNS.map((column) => {
                        const permission = group.actions[column.key]
                        return (
                          <td className="sa-permission-checkbox-cell" key={column.key}>
                            {permission
                              ? (
                                <PermissionCheckbox
                                  checked={permission.granted}
                                  aria-label={`${column.label} ${group.label}`}
                                  title={permission.description}
                                  disabled={Boolean(savingRole)}
                                  onChange={() => togglePermission(selectedRole.role, permission.key)}
                                />
                              )
                              : <span className="sa-permission-unavailable" aria-label={`${column.label} unavailable for ${group.label}`} title={`No ${column.label.toLowerCase()} permission exists for this feature`}>—</span>}
                          </td>
                        )
                      })}
                      <td>
                        {group.special.length > 0
                          ? (
                            <div className="sa-permission-special-list">
                              {group.special.map((permission) => (
                                <label className="sa-permission-special-item" key={permission.key}>
                                  <PermissionCheckbox
                                    checked={permission.granted}
                                    aria-label={permission.label}
                                    title={permission.key}
                                    disabled={Boolean(savingRole)}
                                    onChange={() => togglePermission(selectedRole.role, permission.key)}
                                  />
                                  <span>
                                    <strong>{permission.label}</strong>
                                    <small>{permission.description}</small>
                                  </span>
                                </label>
                              ))}
                            </div>
                          )
                          : <span className="sa-permission-no-special">None</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="sa-permission-legend">— means the permission catalog does not define that action for this feature.</p>

          <div className="sa-permission-save-bar">
            <p role="status">{hasChanges ? 'You have unsaved changes.' : 'Permissions are up to date.'}</p>
            <div>
              <button
                type="button"
                className="sa-secondary-button"
                onClick={() => cancelChanges(selectedRole.role)}
                disabled={!hasChanges || Boolean(savingRole)}
              >
                Cancel changes
              </button>
              <button
                type="button"
                className="sa-primary-button"
                onClick={() => savePermissions(selectedRole.role)}
                disabled={!hasChanges || Boolean(savingRole)}
              >
                {savingRole === selectedRole.role ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </section>
      )}

      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
