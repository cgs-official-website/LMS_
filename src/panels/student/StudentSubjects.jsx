
import { useEffect, useMemo, useState } from 'react'
import api from '../../services/api'
import './StudentSubjects.css'

function StudentSubjects() {
  const [subjects, setSubjects] = useState([])
  const [className, setClassName] = useState('')
  const [section, setSection] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchSubjects()
  }, [])

  const fetchSubjects = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/student/subjects')

      setSubjects(response.data.subjects || [])
      setClassName(response.data.className || '')
      setSection(response.data.section || '')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load your subjects.'
      )
    } finally {
      setLoading(false)
    }
  }

  const filteredSubjects = useMemo(() => {
    const value = search.trim().toLowerCase()

    if (!value) return subjects

    return subjects.filter((subject) =>
      [subject.name, subject.code, subject.description]
        .filter(Boolean)
        .some((item) => item.toLowerCase().includes(value))
    )
  }, [subjects, search])

  if (loading) {
    return <div className="student-subject-loading">Loading subjects...</div>
  }

  return (
    <div className="student-subject-page">
      <div className="student-subject-header">
        <div>
          <h1>My Subjects</h1>
          <p>View the subjects assigned to your class.</p>
        </div>
      </div>

      <div className="student-subject-summary">
        <div className="student-subject-count-icon">📚</div>
        <div>
          <span>Total Subjects</span>
          <h2>{subjects.length}</h2>
        </div>
      </div>

      <div className="student-subject-toolbar">
        <div>
          <h2>Subject List</h2>
          <p>
            {className
              ? `Class: ${className}${section ? ` - ${section}` : ''}`
              : 'Your assigned subjects'}
          </p>
        </div>

        <input
          type="search"
          placeholder="Search subjects..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search subjects"
        />
      </div>

      {error && (
        <div className="student-subject-error">
          {error}
          <button onClick={fetchSubjects}>Retry</button>
        </div>
      )}

      {!error && subjects.length === 0 && (
        <div className="student-subject-empty">
          <div>📖</div>
          <h3>No Subjects Assigned</h3>
          <p>Your institution has not assigned subjects to your class yet.</p>
        </div>
      )}

      {!error && subjects.length > 0 && filteredSubjects.length === 0 && (
        <div className="student-subject-empty">
          <h3>No Matching Subjects</h3>
          <p>Try searching with another subject name or code.</p>
        </div>
      )}

      <div className="student-subject-grid">
        {filteredSubjects.map((subject) => (
          <div className="student-subject-card" key={subject.id}>
            <div className="student-subject-card-top">
              <div className="student-subject-icon">📘</div>
              <span className="student-subject-status">Active</span>
            </div>

            <h3>{subject.name}</h3>

            <p className="student-subject-code">
              Code: {subject.code || 'Not assigned'}
            </p>

            <p className="student-subject-description">
              {subject.description || 'No description available.'}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

export default StudentSubjects
