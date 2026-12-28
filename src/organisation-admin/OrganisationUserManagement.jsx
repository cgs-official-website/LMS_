import { useState, useEffect } from 'react'
import OrganisationExportButton from '../components/OrganisationExportButton'
const demoUsers = [
  {
    id: 'demo-1',
    user: {
      id: 'user-1',
      name: 'Arun Kumar',
      email: 'arun@example.com',
      isActive: true,
      roles: [{ role: 'STUDENT' }],
    },
  },
  {
    id: 'demo-2',
    user: {
      id: 'user-2',
      name: 'Priya Sharma',
      email: 'priya@example.com',
      isActive: true,
      roles: [{ role: 'TEACHER' }],
    },
  },
]
function OrganisationUserManagement() {
  const [activeFilter, setActiveFilter] = useState('All')
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [users, setUsers] = useState([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState('')
const [searchTerm, setSearchTerm] = useState('')
const [showAddForm, setShowAddForm] = useState(false)
const [newMember, setNewMember] = useState({
  name: '',
  email: '',
  password: '',
  role: 'STUDENT',
})
const [successMessage, setSuccessMessage] = useState('')
const [formError, setFormError] = useState('')
const [saving, setSaving] = useState(false)
const [editingMember, setEditingMember] = useState(null)
const [editName, setEditName] = useState('')
const [editError, setEditError] = useState('')
useEffect(() => {
  const fetchOrganisationUsers = async () => {
    try {
      const token = localStorage.getItem('nexoraToken')

      const response = await fetch(
        'http://localhost:5000/api/organisation-users',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load users')
      }

      setUsers(data.users || [])
    } catch (err) {
      setUsers(demoUsers)
      setError('')
    } finally {
      setLoading(false)
    }
  }

  fetchOrganisationUsers()
}, [])
    const userCategories = [
      {
        title: 'Students',
        icon: '🎓',
        description: 'Manage student accounts and learning details.',
      },
      {
        title: 'Teachers / Faculty',
        icon: '👩‍🏫',
        description: 'Manage teachers and faculty members.',
      },
      
    ]
    const filteredCategories = userCategories.filter((category) =>
      activeFilter === 'All' || category.title === activeFilter
    )
    const categoryRoles = {
      'Students': ['STUDENT'],
      'Teachers / Faculty': ['TEACHER'],
    }
    const getCategoryCount = (categoryTitle) => {
      const allowedRoles = categoryRoles[categoryTitle] || []
    
      return users.filter((member) =>
        member.user?.roles?.some((item) =>
          allowedRoles.includes(item.role)
        )
      ).length
    }
    const activeUsers = users.filter(
      (member) => member.user?.isActive
    ).length
    
    const inactiveUsers = users.filter(
      (member) => !member.user?.isActive
    ).length
    const handleAddMember = async (e) => {
      e.preventDefault()
    
      setFormError('')
      setSuccessMessage('')
    
      if (!newMember.name.trim() || !newMember.email.trim() || !newMember.password) {
        setFormError('Please fill in all fields.')
        return
      }
    
      if (newMember.password.length < 8) {
        setFormError('Password must contain at least 8 characters.')
        return
      }
    
      try {
        setSaving(true)
    
        const token = localStorage.getItem('nexoraToken')
    
        if (!token) {
          throw new Error('Please log in with an Organisation Admin account.')
        }
    
        const response = await fetch(
          'http://localhost:5000/api/organisation-users',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(newMember),
          }
        )
    
        const data = await response.json()
    
        if (!response.ok) {
          throw new Error(data.message || 'Unable to add member.')
        }
    
        setSuccessMessage('Member added successfully!')
    
        setNewMember({
          name: '',
          email: '',
          password: '',
          role: 'STUDENT',
        })
    
        const refreshResponse = await fetch(
          'http://localhost:5000/api/organisation-users',
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )
    
        const refreshedData = await refreshResponse.json()
    
        if (!refreshResponse.ok) {
          throw new Error(refreshedData.message || 'Member added, but list refresh failed.')
        }
    
        setUsers(refreshedData.users || [])
        setShowAddForm(false)
    
      } catch (err) {
        setFormError(err.message)
      } finally {
        setSaving(false)
      }
    }
    const handleEditMember = async (e) => {
      e.preventDefault()
      setEditError('')
    
      if (!editName.trim()) {
        setEditError('Name cannot be empty.')
        return
      }
      if (editingMember.id.startsWith('demo-')) {
        setUsers((prevUsers) =>
          prevUsers.map((member) =>
            member.id === editingMember.id
              ? {
                  ...member,
                  user: {
                    ...member.user,
                    name: editName.trim(),
                  },
                }
              : member
          )
        )
      
        setEditingMember(null)
        setEditName('')
        return
      }
    
      try {
        const token = localStorage.getItem('nexoraToken')
    
        const response = await fetch(
          `http://localhost:5000/api/organisation-users/${editingMember.id}`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ name: editName }),
          }
        )
    
        const data = await response.json()
    
        if (!response.ok) {
          throw new Error(data.message || 'Unable to update member.')
        }
    
        const refreshResponse = await fetch(
          'http://localhost:5000/api/organisation-users',
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )
    
        const refreshedData = await refreshResponse.json()
    
        if (!refreshResponse.ok) {
          throw new Error('Member updated, but list refresh failed.')
        }
    
        setUsers(refreshedData.users || [])
        setEditingMember(null)
        setEditName('')
      } catch (err) {
        setEditError(err.message)
      }
    }
    const handleDeleteMember = async (member) => {
      const confirmed = window.confirm(
        `Are you sure you want to delete ${member.user.name}?`
      )
    
      if (!confirmed) return
    
      // Demo members are removed locally
      if (member.id.startsWith('demo-')) {
        setUsers((prevUsers) =>
          prevUsers.filter((item) => item.id !== member.id)
        )
        return
      }
    
      const token = localStorage.getItem('nexoraToken')
    
      if (!token) {
        alert('Please log in with an Organisation Admin account.')
        return
      }
    
      try {
        const response = await fetch(
          `http://localhost:5000/api/organisation-users/${member.userId}`,
          {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )
    
        const data = await response.json()
    
        if (!response.ok) {
          throw new Error(data.message || 'Failed to delete member.')
        }
    
        setUsers((prevUsers) =>
          prevUsers.filter((item) => item.id !== member.id)
        )
    
        alert(data.message || 'Member removed successfully.')
      } catch (error) {
        alert(error.message || 'Unable to delete member.')
      }
    }
    const filteredUsers = users.filter((member) => {
      const user = member.user
      const roles = user?.roles?.map((item) => item.role) || []
    
      const matchesCategory = categoryRoles[selectedCategory]?.some(
        (role) => roles.includes(role)
      )
    
      const matchesSearch = user?.name
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase())
    
      return matchesCategory && matchesSearch
    })
    if (selectedCategory) {
      return (
        <div className="org-dashboard">
          <button
            type="button"
            className="org-filter-button"
            onClick={() => setSelectedCategory(null)}
          >
            ← Back to User Management
          </button>
    
          <div className="org-dashboard-heading">
            <p className="org-login-label">USER MANAGEMENT</p>
            <h1>{selectedCategory}</h1>
            <p>Search and manage individual members in this category.</p>
          </div>
          {editingMember && (
  <div className="org-user-management-card">
    <h2>Edit Member</h2>

    <form onSubmit={handleEditMember}>
      <input
        type="text"
        placeholder="Member Name"
        value={editName}
        onChange={(e) => setEditName(e.target.value)}
      />

      {editError && (
        <p className="org-form-error">{editError}</p>
      )}

      <button type="submit" className="org-primary-button">
        Save Changes
      </button>

      <button
        type="button"
        className="org-filter-button"
        onClick={() => setEditingMember(null)}
      >
        Cancel
      </button>
    </form>
  </div>
)}
    
          <div className="org-user-management-card">
  <input
    type="text"
    placeholder={`Search ${selectedCategory} by name...`}
    className="org-user-search"
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
  />

  {loading && <p>Loading organisation members...</p>}

  {error && <p>{error}</p>}

  {!loading && !error && filteredUsers.length > 0 && (
    <div className="org-member-list">
      {filteredUsers.map((member) => (
        <div className="org-status-card" key={member.id}>
          <h3>{member.user.name}</h3>
          <p>{member.user.email}</p>
          <p>
            Role: {member.user.roles.map((item) => item.role).join(', ')}
          </p>
          <p>
            Account: {member.user.isActive ? 'Active' : 'Inactive'}
          </p>
          <button
  type="button"
  className="org-primary-button"
  onClick={() => {
    setEditingMember(member)
    setEditName(member.user.name)
    setEditError('')
  }}
>
  Edit Member
</button>
<button
  type="button"
  className="org-delete-button"
  onClick={() => handleDeleteMember(member)}
>
  Delete Member
</button>
        </div>
      ))}
    </div>
  )}

  {!loading && !error && filteredUsers.length === 0 && (
    <div className="org-empty-state">
      <h3>No Members Found</h3>
      <p>No members are available in this category.</p>
    </div>
  )}
</div>
        </div>
      )
    }
    return (
      <div className="org-dashboard">
        <div className="org-dashboard-heading org-reports-heading">
        
  <div>
    <p className="org-login-label">MANAGEMENT</p>
    <h1>User Management</h1>
    <p>Manage users within your organisation.</p>
  </div>
  <div className="org-user-heading-actions">
  <button
    type="button"
    className="org-primary-button"
    onClick={() => {
      setShowAddForm(!showAddForm)
      setFormError('')
      setSuccessMessage('')
    }}
  >
    + Add Member
  </button>

  <OrganisationExportButton
    data={users.map((member) => ({
      Name: member.user.name,
      Email: member.user.email,
      Role: member.user.roles.map((item) => item.role).join(', '),
      Status: member.user.isActive ? 'Active' : 'Inactive',
    }))}
    fileName="organisation-users"
  />
</div>
</div>
{showAddForm && (
  <div className="org-user-management-card">
    
    <h2>Add New Member</h2>

    <form onSubmit={handleAddMember}>
      <input
        type="text"
        placeholder="Full Name"
        value={newMember.name}
        onChange={(e) =>
          setNewMember({ ...newMember, name: e.target.value })
        }
      />

      <input
        type="email"
        placeholder="Email Address"
        value={newMember.email}
        onChange={(e) =>
          setNewMember({ ...newMember, email: e.target.value })
        }
      />

      <input
        type="password"
        placeholder="Password (minimum 8 characters)"
        value={newMember.password}
        onChange={(e) =>
          setNewMember({ ...newMember, password: e.target.value })
        }
      />

      <select
        value={newMember.role}
        onChange={(e) =>
          setNewMember({ ...newMember, role: e.target.value })
        }
      >
        <option value="STUDENT">Student</option>
        <option value="TEACHER">Teacher / Faculty</option>
        
      </select>

      {formError && (
  <p className="org-form-error">{formError}</p>
)}

{successMessage && (
  <p className="org-form-success">{successMessage}</p>
)}

      <button
  type="submit"
  className="org-primary-button"
  disabled={saving}
>
  {saving ? 'Adding Member...' : 'Add Member'}
</button>
      <button
        type="button"
        className="org-filter-button"
        onClick={() => setShowAddForm(false)}
      >
        Cancel
      </button>
    </form>
  </div>
)}
<div className="org-user-management-card">
  <h2>Manage Users</h2>
  <p>
    Select a user category to manage the members
    of your organisation.
  </p>

<div className="org-user-filters">
  {['All', 'Students', 'Teachers / Faculty'].map((filter) => (
    <button
      key={filter}
      type="button"
      className={activeFilter === filter ? 'org-filter-active' : 'org-filter-button'}
      onClick={() => setActiveFilter(filter)}
    >
      {filter}
    </button>
  ))}
</div>
</div>
<div className="org-user-status-overview">
  <h2>User Status Overview</h2>

  <div className="org-user-status-grid">
    <div className="org-status-card">
      <span className="org-status-dot active"></span>
      <h3>Active: {activeUsers}</h3>
<p>Users with active accounts</p>
    </div>

    <div className="org-status-card">
      <span className="org-status-dot inactive"></span>
      <h3>Inactive: {inactiveUsers}</h3>
<p>Users with inactive accounts</p>
    </div>

    <div className="org-status-card">
      <span className="org-status-dot pending"></span>
      <h3>Pending</h3>
      <p>Invitations awaiting acceptance</p>
    </div>
  </div>

  <p className="org-status-note">
    Status counts will appear when organisation user data is connected.
  </p>
</div>

  
<div className="org-user-category-grid org-user-management-category-grid">
        {filteredCategories.length > 0 ? (
  filteredCategories.map((category) => (
    <div
  className="org-user-category"
  key={category.title}
  role="button"
  tabIndex={0}
  onClick={() => setSelectedCategory(category.title)}
>
      <span>{category.icon}</span>
      <h3>{category.title}</h3>
<p>{category.description}</p>

<span className="org-category-count">
  {getCategoryCount(category.title)} Members
</span>
    </div>
  ))
) : (
  <div className="org-empty-state">
    <h3>No Categories Found</h3>
    <p>Try searching with a different category name.</p>
  </div>
)}
        </div>
      </div>
    )
  }
  
  export default OrganisationUserManagement
  