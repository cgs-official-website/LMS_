
import { useEffect, useMemo, useState } from 'react'

const emptyForm = {
  title: '',
  course: '',
  type: 'Quiz',
  questions: '',
  duration: '',
  totalMarks: '',
  dueDate: '',
  status: 'Draft',
}

function formatAssessmentDate(dateString) {
  if (!dateString) return 'Not set'

  const [year, month, day] = dateString.split('-')

  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
  ).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function InstructorAssessments() {
  const [assessments, setAssessments] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const API_URL = '/api/instructor/assessments'

  const getToken = () => localStorage.getItem('nexora_token')

  const loadAssessments = async (signal) => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
        signal,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load assessments.')
      }

      setAssessments(data.assessments || [])
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Unable to load assessments.')
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false)
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    loadAssessments(controller.signal)

    return () => controller.abort()
  }, [])

  const filteredAssessments = useMemo(() => {
    return assessments.filter((assessment) => {
      const matchesSearch =
        (assessment.title || '').toLowerCase().includes(search.toLowerCase()) ||
        (assessment.course || '').toLowerCase().includes(search.toLowerCase())

      const matchesStatus =
        statusFilter === 'All' || assessment.status === statusFilter

      const matchesType =
        typeFilter === 'All' || assessment.type === typeFilter

      return matchesSearch && matchesStatus && matchesType
    })
  }, [assessments, search, statusFilter, typeFilter])

  const publishedCount = assessments.filter(
    (item) => item.status === 'Published',
  ).length

  const totalSubmissions = assessments.reduce(
    (total, item) => total + (Number(item.submissions) || 0),
    0,
  )

  const totalLearners = assessments.reduce(
    (total, item) => total + (Number(item.learners) || 0),
    0,
  )

  const resetForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  const openCreateForm = () => {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
    setError('')
  }

  const openEditForm = (assessment) => {
    setEditingId(assessment.id)
    setForm({
      title: assessment.title,
      course: assessment.course,
      type: assessment.type,
      questions: assessment.questions,
      duration: assessment.duration,
      totalMarks: assessment.totalMarks,
      dueDate: assessment.dueDate,
      status: assessment.status,
    })
    setShowForm(true)
    setError('')
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')

      const assessmentData = {
        ...form,
        questions: Number(form.questions),
        duration: Number(form.duration),
        totalMarks: Number(form.totalMarks),
      }

      const isEditing = editingId !== null

      const response = await fetch(
        isEditing ? `${API_URL}/${editingId}` : API_URL,
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify(assessmentData),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save assessment.')
      }

      await loadAssessments()
      resetForm()
    } catch (err) {
      setError(err.message || 'Unable to save assessment.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this assessment?')) {
      return
    }

    try {
      setError('')

      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete assessment.')
      }

      setAssessments((previous) =>
        previous.filter((item) => item.id !== id),
      )
    } catch (err) {
      setError(err.message || 'Unable to delete assessment.')
    }
  }

  return (
    <div className="instructor-assessments-page">
      <div className="instructor-page-header">
        <div>
          <span className="instructor-header-label">ASSESSMENT MANAGEMENT</span>
          <h1>Assessments</h1>
          <p>Create, organize and monitor quizzes, examinations and assessments.</p>
        </div>

        <button
          className="instructor-primary-btn"
          onClick={openCreateForm}
        >
          + Create Assessment
        </button>
      </div>

      <div className="instructor-assessment-stats">
        <div className="instructor-assessment-stat">
          <span>Total Assessments</span>
          <strong>{assessments.length.toString().padStart(2, '0')}</strong>
          <small>Created assessments</small>
        </div>

        <div className="instructor-assessment-stat">
          <span>Published</span>
          <strong>{publishedCount.toString().padStart(2, '0')}</strong>
          <small>Available to learners</small>
        </div>

        <div className="instructor-assessment-stat">
          <span>Total Submissions</span>
          <strong>{totalSubmissions}</strong>
          <small>Responses received</small>
        </div>

        <div className="instructor-assessment-stat">
          <span>Learner Enrolments</span>
          <strong>{totalLearners}</strong>
          <small>Across listed assessments</small>
        </div>
      </div>

      {error && (
        <div className="instructor-assessment-empty">
          <p>{error}</p>
        </div>
      )}

      {showForm && (
        <form
          className="instructor-assessment-form"
          onSubmit={handleSubmit}
        >
          <div className="instructor-assessment-form-heading">
            <div>
              <h2>{editingId !== null ? 'Edit Assessment' : 'Create New Assessment'}</h2>
              <p>Enter the assessment details below.</p>
            </div>

            <button
              type="button"
              className="instructor-secondary-btn"
              onClick={resetForm}
            >
              Cancel
            </button>
          </div>

          <div className="instructor-assessment-form-grid">
            <label>
              Assessment Title
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Enter assessment title"
                required
              />
            </label>

            <label>
              Course Name
              <input
                name="course"
                value={form.course}
                onChange={handleChange}
                placeholder="Enter course name"
                required
              />
            </label>

            <label>
              Assessment Type
              <select name="type" value={form.type} onChange={handleChange}>
                <option>Quiz</option>
                <option>Examination</option>
                <option>Assignment</option>
              </select>
            </label>

            <label>
              Number of Questions
              <input
                type="number"
                name="questions"
                min="1"
                value={form.questions}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Duration (minutes)
              <input
                type="number"
                name="duration"
                min="1"
                value={form.duration}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Total Marks
              <input
                type="number"
                name="totalMarks"
                min="1"
                value={form.totalMarks}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Due Date
              <input
                type="date"
                name="dueDate"
                value={form.dueDate}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Status
              <select name="status" value={form.status} onChange={handleChange}>
                <option>Draft</option>
                <option>Published</option>
                <option>Closed</option>
              </select>
            </label>
          </div>

          <button
            type="submit"
            className="instructor-primary-btn"
            disabled={saving}
          >
            {saving
              ? 'Saving...'
              : editingId !== null
                ? 'Save Changes'
                : 'Create Assessment'}
          </button>
        </form>
      )}

      <div className="instructor-assessment-toolbar">
        <div>
          <h2>Assessment Library</h2>
          <p>Manage and review your course assessments.</p>
        </div>

        <div className="instructor-assessment-filters">
          <input
            type="search"
            placeholder="Search assessments..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
            <option value="Closed">Closed</option>
          </select>

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="All">All Types</option>
            <option value="Quiz">Quiz</option>
            <option value="Examination">Examination</option>
            <option value="Assignment">Assignment</option>
          </select>
        </div>
      </div>

      <div className="instructor-assessment-list">
        {loading ? (
          <div className="instructor-assessment-empty">
            <p>Loading assessments...</p>
          </div>
        ) : filteredAssessments.length === 0 ? (
          <div className="instructor-assessment-empty">
            <h3>No assessments found</h3>
            <p>Try changing your search or filters.</p>
          </div>
        ) : (
          filteredAssessments.map((assessment) => (
            <article className="instructor-assessment-card" key={assessment.id}>
              <div className="instructor-assessment-icon">
                {assessment.type === 'Quiz'
                  ? 'Q'
                  : assessment.type === 'Examination'
                    ? 'E'
                    : 'A'}
              </div>

              <div className="instructor-assessment-details">
                <span className="instructor-assessment-type-label">
                  {assessment.type}
                </span>

                <h3>{assessment.title}</h3>
                <p>{assessment.course}</p>

                <div className="instructor-assessment-meta">
                  <span>{assessment.questions} Questions</span>
                  <span>{assessment.duration} Minutes</span>
                  <span>{assessment.totalMarks} Marks</span>
                  <span>
                    {assessment.submissions || 0}/{assessment.learners || 0} Submissions
                  </span>
                  <span>Due: {formatAssessmentDate(assessment.dueDate)}</span>
                </div>
              </div>

              <span
                className={`instructor-assessment-status instructor-assessment-status--${(assessment.status || 'draft').toLowerCase()}`}
              >
                {assessment.status}
              </span>

              <div className="instructor-assessment-actions">
                <button
                  className="instructor-secondary-btn"
                  onClick={() => openEditForm(assessment)}
                >
                  Edit
                </button>

                <button
                  className="instructor-delete-btn"
                  onClick={() => handleDelete(assessment.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  )
}

export default InstructorAssessments
