import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerGoals.css'

function LearnerGoals() {
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)

  const [form, setForm] = useState({
    title: '',
    description: '',
    targetDate: ''
  })

  const fetchGoals = async () => {
    try {
      const response = await api.get('/learner-goals')
      setGoals(response.data)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load goals')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchGoals()
  }, [])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const resetForm = () => {
    setForm({ title: '', description: '', targetDate: '' })
    setEditingId(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    try {
      const payload = {
        ...form,
        targetDate: form.targetDate || null
      }

      if (editingId) {
        await api.put(`/learner-goals/${editingId}`, payload)
        setMessage('Learning goal updated successfully')
      } else {
        await api.post('/learner-goals', payload)
        setMessage('Learning goal created successfully')
      }

      resetForm()
      await fetchGoals()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save goal')
    }
  }

  const handleEdit = (goal) => {
    setEditingId(goal.id)

    setForm({
      title: goal.title,
      description: goal.description || '',
      targetDate: goal.targetDate
        ? new Date(goal.targetDate).toISOString().split('T')[0]
        : ''
    })

    setMessage('')
    setError('')
  }

  const updateProgress = async (goal, progress) => {
    try {
      const status = progress === 100 ? 'COMPLETED' : 'ACTIVE'

      await api.put(`/learner-goals/${goal.id}`, {
        progress,
        status
      })

      setMessage('Goal progress updated')
      await fetchGoals()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update progress')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this goal?')) return

    try {
      await api.delete(`/learner-goals/${id}`)
      setMessage('Goal deleted successfully')
      await fetchGoals()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to delete goal')
    }
  }

  const completedGoals = goals.filter(
    goal => goal.status === 'COMPLETED'
  ).length

  return (
    <div className="learner-goals-page">
      <div className="goals-header">
        <div>
          <h1>Learning Goals & Milestones</h1>
          <p>Set your learning targets and track your progress.</p>
        </div>

        <div className="goals-summary">
          <div>
            <strong>{goals.length}</strong>
            <span>Total Goals</span>
          </div>
          <div>
            <strong>{completedGoals}</strong>
            <span>Completed</span>
          </div>
        </div>
      </div>

      {message && <div className="goals-success">{message}</div>}
      {error && <div className="goals-error">{error}</div>}

      <div className="goals-layout">
        <section className="goals-form-card">
          <h2>{editingId ? 'Edit Learning Goal' : 'Create a Learning Goal'}</h2>

          <form onSubmit={handleSubmit}>
            <label>Goal Title</label>
            <input
              type="text"
              name="title"
              placeholder="e.g. Learn React.js"
              value={form.title}
              onChange={handleChange}
              required
            />

            <label>Description</label>
            <textarea
              name="description"
              placeholder="Describe what you want to achieve..."
              value={form.description}
              onChange={handleChange}
              rows="4"
            />

            <label>Target Completion Date</label>
            <input
              type="date"
              name="targetDate"
              value={form.targetDate}
              onChange={handleChange}
            />

            <div className="goals-form-actions">
              <button type="submit">
                {editingId ? 'Update Goal' : 'Add Goal'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="goals-cancel-btn"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="goals-list-section">
          <h2>My Learning Goals</h2>

          {loading ? (
            <p className="goals-empty">Loading goals...</p>
          ) : goals.length === 0 ? (
            <div className="goals-empty">
              <h3>No learning goals yet</h3>
              <p>Create your first goal to start tracking your progress.</p>
            </div>
          ) : (
            <div className="goals-list">
              {goals.map(goal => (
                <article className="goal-card" key={goal.id}>
                  <div className="goal-card-header">
                    <div>
                      <h3>{goal.title}</h3>
                      <span className={`goal-status ${goal.status.toLowerCase()}`}>
                        {goal.status === 'COMPLETED' ? 'Completed' : 'Active'}
                      </span>
                    </div>
                  </div>

                  {goal.description && (
                    <p className="goal-description">{goal.description}</p>
                  )}

                  <p className="goal-date">
                    Target Date:{' '}
                    {goal.targetDate
                      ? new Date(goal.targetDate).toLocaleDateString()
                      : 'Not set'}
                  </p>

                  <div className="goal-progress-heading">
                    <span>Progress</span>
                    <strong>{goal.progress}%</strong>
                  </div>

                  <input
                    className="goal-progress-slider"
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={goal.progress}
                    onChange={(e) =>
                      updateProgress(goal, Number(e.target.value))
                    }
                    aria-label={`Progress for ${goal.title}`}
                  />

                  <div className="goal-card-actions">
                    <button onClick={() => handleEdit(goal)}>Edit</button>
                    <button
                      className="goal-delete-btn"
                      onClick={() => handleDelete(goal.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default LearnerGoals