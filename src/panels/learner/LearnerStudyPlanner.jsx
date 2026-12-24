
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerStudyPlanner.css'

function LearnerStudyPlanner() {
  const [plans, setPlans] = useState([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editingId, setEditingId] = useState(null)

  const token = localStorage.getItem('token')

  const config = {
    headers: { Authorization: `Bearer ${token}` }
  }

  const fetchPlans = async () => {
    try {
      setLoading(true)
      const response = await api.get('/study-plans', config)
      setPlans(response.data)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load study plans.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPlans()
  }, [])

  const resetForm = () => {
    setTitle('')
    setDescription('')
    setTargetDate('')
    setEditingId(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!title.trim()) {
      setError('Please enter a study task title.')
      return
    }

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const data = {
        title: title.trim(),
        description: description.trim(),
        targetDate: targetDate || null
      }

      if (editingId) {
        await api.put(`/study-plans/${editingId}`, data, config)
        setSuccess('Study task updated successfully.')
      } else {
        await api.post('/study-plans', data, config)
        setSuccess('Study task added successfully.')
      }

      resetForm()
      await fetchPlans()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save study task.')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (plan) => {
    setEditingId(plan.id)
    setTitle(plan.title)
    setDescription(plan.description || '')
    setTargetDate(
      plan.targetDate ? new Date(plan.targetDate).toISOString().split('T')[0] : ''
    )
    setSuccess('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleComplete = async (plan) => {
    try {
      await api.put(`/study-plans/${plan.id}`, {
        isCompleted: !plan.isCompleted
      }, config)

      setSuccess(
        plan.isCompleted ? 'Task marked as pending.' : 'Task completed!'
      )
      await fetchPlans()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update task.')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this study task?')) {
      return
    }

    try {
      await api.delete(`/study-plans/${id}`, config)
      setSuccess('Study task deleted successfully.')
      await fetchPlans()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to delete task.')
    }
  }

  const pendingCount = plans.filter(plan => !plan.isCompleted).length
  const completedCount = plans.filter(plan => plan.isCompleted).length

  return (
    <div className="study-planner-page">
      <div className="study-planner-header">
        <div>
          <h1>Personal Study Planner</h1>
          <p>Plan your learning tasks and track your daily progress.</p>
        </div>
      </div>

      <div className="study-planner-stats">
        <div className="study-stat-card">
          <span>Total Tasks</span>
          <h2>{plans.length}</h2>
        </div>
        <div className="study-stat-card">
          <span>Pending Tasks</span>
          <h2>{pendingCount}</h2>
        </div>
        <div className="study-stat-card">
          <span>Completed Tasks</span>
          <h2>{completedCount}</h2>
        </div>
      </div>

      <div className="study-planner-form-card">
        <h2>{editingId ? 'Edit Study Task' : 'Add New Study Task'}</h2>

        <form onSubmit={handleSubmit}>
          <label>Task Title</label>
          <input
            type="text"
            placeholder="Example: Study JavaScript basics"
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
          />

          <label>Description</label>
          <textarea
            placeholder="Enter your study details..."
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows="3"
          />

          <label>Target Date</label>
          <input
            type="date"
            value={targetDate}
            onChange={e => setTargetDate(e.target.value)}
          />

          <div className="study-form-actions">
            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Task' : 'Add Task'}
            </button>

            {editingId && (
              <button type="button" className="study-cancel-btn" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {error && <p className="study-message study-error">{error}</p>}
      {success && <p className="study-message study-success">{success}</p>}

      <div className="study-planner-list">
        <h2>My Study Tasks</h2>

        {loading ? (
          <p>Loading study tasks...</p>
        ) : plans.length === 0 ? (
          <div className="study-empty-state">
            <h3>No study tasks yet</h3>
            <p>Add your first study task using the form above.</p>
          </div>
        ) : (
          plans.map(plan => (
            <div
              className={`study-task-card ${plan.isCompleted ? 'completed' : ''}`}
              key={plan.id}
            >
              <div className="study-task-content">
                <h3>{plan.title}</h3>
                {plan.description && <p>{plan.description}</p>}
                <small>
                  Target Date:{' '}
                  {plan.targetDate
                    ? new Date(plan.targetDate).toLocaleDateString()
                    : 'Not set'}
                </small>
                <span className={`study-task-status ${plan.isCompleted ? 'done' : ''}`}>
                  {plan.isCompleted ? 'Completed' : 'Pending'}
                </span>
              </div>

              <div className="study-task-actions">
                <button onClick={() => handleComplete(plan)}>
                  {plan.isCompleted ? 'Mark Pending' : 'Complete'}
                </button>
                <button className="study-edit-btn" onClick={() => handleEdit(plan)}>
                  Edit
                </button>
                <button className="study-delete-btn" onClick={() => handleDelete(plan.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default LearnerStudyPlanner
