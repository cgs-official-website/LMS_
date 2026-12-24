
import { useEffect, useState } from 'react'

const emptyForm = {
  title: '',
  course: '',
  type: 'Quiz',
  totalMarks: '',
  duration: '',
}

function TeacherAssessments() {
  const [assessments, setAssessments] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [formData, setFormData] = useState(emptyForm)
  const [loading, setLoading] = useState(true)

  // Load Assessments from Backend
  useEffect(() => {
    const controller = new AbortController()

    const fetchAssessments = async () => {
      try {
        const token = localStorage.getItem('nexora_token')

        const response = await fetch('/api/teacher/assessments', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load assessments.')
        }

        setAssessments(
          Array.isArray(data.assessments) ? data.assessments : []
        )
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Unable to load assessments:', error)
          alert(error.message || 'Unable to load assessments.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchAssessments()

    return () => controller.abort()
  }, [])

  // Create Assessment
  const handleAddAssessment = async (event) => {
    event.preventDefault()

    try {
      const token = localStorage.getItem('nexora_token')

      const response = await fetch('/api/teacher/assessments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: formData.title.trim(),
          course: formData.course.trim(),
          type: formData.type,
          totalMarks: Number(formData.totalMarks),
          duration: Number(formData.duration),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to create assessment.')
      }

      setAssessments((previous) => [
        ...previous,
        data.assessment,
      ])

      setFormData(emptyForm)
      setShowForm(false)

      alert('Assessment created successfully!')
    } catch (error) {
      console.error('Create assessment error:', error)
      alert(error.message || 'Unable to create assessment.')
    }
  }

  // Delete Assessment
  const handleDeleteAssessment = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this assessment?'
    )

    if (!confirmed) return

    try {
      const token = localStorage.getItem('nexora_token')

      const response = await fetch(
        `/api/teacher/assessments/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete assessment.')
      }

      setAssessments((previous) =>
        previous.filter((item) => item.id !== id)
      )

      alert('Assessment deleted successfully!')
    } catch (error) {
      console.error('Delete assessment error:', error)
      alert(error.message || 'Unable to delete assessment.')
    }
  }

  // Search Assessments
  const filteredAssessments = assessments.filter((item) =>
    `${item.title || ''} ${item.course || ''} ${item.type || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  return (
    <div className="teacher-dashboard teacher-assessments-page">

      <header className="dashboard-header">
        <h1>Assessments</h1>
        <p>Create and manage quizzes and examinations.</p>
      </header>

      {/* Assessment Statistics */}
      <section className="dashboard-overview">

        <div className="dashboard-card">
          <h3>{assessments.length}</h3>
          <p>Total Assessments</p>
        </div>

        <div className="dashboard-card">
          <h3>
            {assessments.filter((item) => item.type === 'Quiz').length}
          </h3>
          <p>Quizzes</p>
        </div>

        <div className="dashboard-card">
          <h3>
            {assessments.filter((item) => item.type === 'Exam').length}
          </h3>
          <p>Examinations</p>
        </div>

      </section>

      <section className="teacher-courses-section">

        {/* Assessment Toolbar */}
        <div
          className="teacher-courses-toolbar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <h2>Assessment List</h2>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginLeft: 'auto',
            }}
          >
            <input
              type="search"
              placeholder="Search assessments..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <button
              type="button"
              onClick={() => {
                if (showForm) {
                  setShowForm(false)
                  setFormData(emptyForm)
                } else {
                  setFormData(emptyForm)
                  setShowForm(true)
                }
              }}
            >
              {showForm ? 'Cancel' : '+ Create Assessment'}
            </button>
          </div>
        </div>

        {/* Create Assessment Form */}
        {showForm && (
          <form
            className="teacher-course-form"
            onSubmit={handleAddAssessment}
          >

            <h2>Create New Assessment</h2>

            <label>Assessment Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  title: event.target.value,
                })
              }
              required
            />

            <label>Course Name</label>
            <input
              type="text"
              value={formData.course}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  course: event.target.value,
                })
              }
              required
            />

            <label>Assessment Type</label>
            <select
              value={formData.type}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  type: event.target.value,
                })
              }
            >
              <option value="Quiz">Quiz</option>
              <option value="Exam">Exam</option>
            </select>

            <label>Total Marks</label>
            <input
              type="number"
              min="1"
              value={formData.totalMarks}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  totalMarks: event.target.value,
                })
              }
              required
            />

            <label>Duration (minutes)</label>
            <input
              type="number"
              min="1"
              value={formData.duration}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  duration: event.target.value,
                })
              }
              required
            />

            <button type="submit">
              Save as Draft
            </button>

          </form>
        )}

        {/* Assessment List */}
        <div className="teacher-course-list">

          {loading ? (
            <p>Loading assessments...</p>
          ) : filteredAssessments.length > 0 ? (
            filteredAssessments.map((item) => (
              <article
                className="teacher-course-card assessment-card"
                key={item.id}
              >

                {/* Assessment Icon */}
                <div className="assessment-icon">
                  <span>
                    {item.type === 'Exam' ? '📋' : '📝'}
                  </span>
                </div>

                {/* Assessment Details */}
                <div className="assessment-card-content">

                  <span className="teacher-course-category">
                    {item.type}
                  </span>

                  <h3>{item.title}</h3>

                  <p className="assessment-course-name">
                    📚 {item.course}
                  </p>

                  <div className="assessment-meta">
                    <span>🎯 Total Marks: {item.totalMarks}</span>
                    <span>⏱ Duration: {item.duration} minutes</span>
                    <span>Status: {item.status || 'Draft'}</span>
                  </div>

                </div>

                {/* Delete Button */}
                <div className="teacher-course-actions">
                  <button
                    type="button"
                    className="course-action-btn"
                    onClick={() => handleDeleteAssessment(item.id)}
                  >
                    Delete
                  </button>
                </div>

              </article>
            ))
          ) : (
            <p>No assessments found.</p>
          )}

        </div>

      </section>
    </div>
  )
}

export default TeacherAssessments
