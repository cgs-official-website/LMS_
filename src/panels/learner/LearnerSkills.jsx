import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerSkills.css'

function LearnerSkills() {
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)

  const [form, setForm] = useState({
    skillName: '',
    category: '',
    level: 'BEGINNER'
  })

  const fetchSkills = async () => {
    try {
      const response = await api.get('/learner-skills')
      setSkills(response.data)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load skills')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSkills()
  }, [])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const resetForm = () => {
    setForm({ skillName: '', category: '', level: 'BEGINNER' })
    setEditingId(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    try {
      if (editingId) {
        await api.put(`/learner-skills/${editingId}`, form)
        setMessage('Skill updated successfully')
      } else {
        await api.post('/learner-skills', form)
        setMessage('Skill added successfully')
      }

      resetForm()
      await fetchSkills()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save skill')
    }
  }

  const handleEdit = (skill) => {
    setEditingId(skill.id)
    setForm({
      skillName: skill.skillName,
      category: skill.category || '',
      level: skill.level
    })
    setMessage('')
    setError('')
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this skill?')) {
      return
    }

    try {
      await api.delete(`/learner-skills/${id}`)
      setMessage('Skill deleted successfully')
      await fetchSkills()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to delete skill')
    }
  }

  const getLevelLabel = (level) => {
    return level.charAt(0) + level.slice(1).toLowerCase()
  }

  return (
    <div className="learner-skills-page">
      <div className="skills-header">
        <div>
          <h1>My Skills & Competencies</h1>
          <p>Track your skills, monitor your competency levels and identify areas for improvement.</p>
        </div>
        <div className="skills-count">
          <strong>{skills.length}</strong>
          <span>Total Skills</span>
        </div>
      </div>

      {message && <div className="skills-success">{message}</div>}
      {error && <div className="skills-error">{error}</div>}

      <div className="skills-content">
        <section className="skills-form-card">
          <h2>{editingId ? 'Update Skill' : 'Add a New Skill'}</h2>

          <form onSubmit={handleSubmit}>
            <label>Skill Name</label>
            <input
              type="text"
              name="skillName"
              placeholder="e.g. JavaScript"
              value={form.skillName}
              onChange={handleChange}
              required
            />

            <label>Category</label>
            <input
              type="text"
              name="category"
              placeholder="e.g. Programming"
              value={form.category}
              onChange={handleChange}
            />

            <label>Competency Level</label>
            <select
              name="level"
              value={form.level}
              onChange={handleChange}
            >
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>

            <div className="skills-form-actions">
              <button type="submit">
                {editingId ? 'Update Skill' : 'Add Skill'}
              </button>

              {editingId && (
                <button type="button" className="skills-cancel-btn" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="skills-list-section">
          <div className="skills-list-heading">
            <h2>Your Skills</h2>
            <span>{skills.length} recorded</span>
          </div>

          {loading ? (
            <p className="skills-empty">Loading skills...</p>
          ) : skills.length === 0 ? (
            <div className="skills-empty">
              <h3>No skills added yet</h3>
              <p>Add your first skill using the form.</p>
            </div>
          ) : (
            <div className="skills-grid">
              {skills.map((skill) => (
                <div className="skill-card" key={skill.id}>
                  <div className="skill-card-top">
                    <h3>{skill.skillName}</h3>
                    <span className={`skill-level ${skill.level.toLowerCase()}`}>
                      {getLevelLabel(skill.level)}
                    </span>
                  </div>

                  <p className="skill-category">
                    {skill.category || 'Uncategorized'}
                  </p>

                  <div className="skill-card-actions">
                    <button onClick={() => handleEdit(skill)}>
                      Edit
                    </button>
                    <button
                      className="skill-delete-btn"
                      onClick={() => handleDelete(skill.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default LearnerSkills