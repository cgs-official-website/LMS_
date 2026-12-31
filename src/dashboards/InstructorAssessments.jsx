import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api.js'

const STATUS_LABELS = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  CLOSED: 'Closed',
  IN_PROGRESS: 'In Progress',
  SUBMITTED: 'Submitted',
  GRADED: 'Graded',
}

const emptyForm = {
  title: '',
  courseId: '',
  instructions: '',
  questions: '',
  durationMinutes: '',
  passingScore: '',
  status: 'DRAFT',
}

const statusClass = (status) =>
  `instructor-assessment-status instructor-assessment-status--${(status || 'draft').toLowerCase()}`

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  }) : '—'

function InstructorAssessments() {
  const [assessments, setAssessments] = useState([])
  const [courses, setCourses] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [courseFilter, setCourseFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [attemptsFor, setAttemptsFor] = useState(null)
  const [attempts, setAttempts] = useState([])
  const [attemptsLoading, setAttemptsLoading] = useState(false)
  const [gradeInputs, setGradeInputs] = useState({})
  const [gradingId, setGradingId] = useState(null)
  const [form, setForm] = useState(emptyForm)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadAssessments = async () => {
    try {
      setLoading(true)
      setError('')
      const [assessmentData, courseData] = await Promise.all([
        apiRequest('/instructor/assessments'),
        apiRequest('/instructor/courses'),
      ])
      setAssessments(assessmentData.assessments || [])
      setCourses(courseData.courses || [])
    } catch (err) {
      setError(err.message || 'Unable to load assessments.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAssessments()
  }, [])

  useEffect(() => {
    if (!form.courseId && courses.length > 0) {
      setForm((previous) => ({ ...previous, courseId: courses[0].id }))
    }
  }, [courses, form.courseId])

  const filteredAssessments = useMemo(() => {
    return assessments.filter((assessment) => {
      const matchesSearch =
        (assessment.title || '').toLowerCase().includes(search.toLowerCase()) ||
        (assessment.course?.title || '').toLowerCase().includes(search.toLowerCase())
      const matchesStatus = statusFilter === 'All' || assessment.status === statusFilter
      const matchesCourse = courseFilter === 'All' || assessment.courseId === courseFilter
      return matchesSearch && matchesStatus && matchesCourse
    })
  }, [assessments, search, statusFilter, courseFilter])

  const publishedCount = assessments.filter((a) => a.status === 'PUBLISHED').length
  const totalAttempts = assessments.reduce((t, a) => t + (a.attemptCount || 0), 0)
  const totalGraded = assessments.reduce((t, a) => t + (a.gradedCount || 0), 0)

  const resetForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm({ ...emptyForm, courseId: courses[0]?.id || '' })
  }

  const openCreateForm = () => {
    setEditingId(null)
    setForm({ ...emptyForm, courseId: courses[0]?.id || '' })
    setShowForm(true)
    setError('')
  }

  const openEditForm = (assessment) => {
    setEditingId(assessment.id)
    setForm({
      title: assessment.title || '',
      courseId: assessment.courseId,
      instructions: assessment.instructions || '',
      questions: Array.isArray(assessment.questions)
        ? JSON.stringify(assessment.questions, null, 2)
        : '',
      durationMinutes: assessment.durationMinutes ?? '',
      passingScore: assessment.passingScore ?? '',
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

    let questions
    try {
      questions = JSON.parse(form.questions)
    } catch {
      setError('Questions must be valid JSON (an array of question objects).')
      return
    }
    if (!Array.isArray(questions) || questions.length === 0 ||
        questions.some((q) => !q || typeof q !== 'object' || Array.isArray(q))) {
      setError('Questions must be a non-empty array of question objects.')
      return
    }

    try {
      setSaving(true)
      setError('')
      setNotice('')

      const isEditing = editingId !== null
      const editingAssessment = isEditing
        ? assessments.find((a) => a.id === editingId)
        : null
      const isDraft = !editingAssessment || editingAssessment.status === 'DRAFT'

      // Non-draft assessments only allow status changes on the backend.
      const payload = isDraft
        ? {
            title: form.title,
            instructions: form.instructions || null,
            questions,
            durationMinutes: form.durationMinutes === '' ? null : Number(form.durationMinutes),
            passingScore: form.passingScore === '' ? null : Number(form.passingScore),
            status: form.status,
          }
        : { status: form.status }

      const data = isEditing
        ? await apiRequest(`/instructor/assessments/${editingId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiRequest(`/instructor/courses/${form.courseId}/assessments`, {
            method: 'POST',
            body: JSON.stringify({ ...payload, courseId: form.courseId }),
          })

      if (isEditing) {
        setAssessments((previous) =>
          previous.map((item) => (item.id === editingId ? { ...item, ...data.assessment } : item))
        )
      } else {
        await loadAssessments()
      }

      setNotice(isEditing ? 'Assessment updated.' : 'Assessment created.')
      resetForm()
    } catch (err) {
      setError(err.message || 'Unable to save assessment.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this assessment?')) return
    try {
      setError('')
      setNotice('')
      await apiRequest(`/instructor/assessments/${id}`, { method: 'DELETE' })
      setAssessments((previous) => previous.filter((item) => item.id !== id))
    } catch (err) {
      setError(err.message || 'Unable to delete assessment.')
    }
  }

  const loadAttempts = async (assessment) => {
    try {
      setAttemptsFor(assessment.id)
      setAttemptsLoading(true)
      setError('')
      setGradeInputs({})
      const data = await apiRequest(`/instructor/assessments/${assessment.id}/attempts`)
      setAttempts(data.attempts || [])
    } catch (err) {
      setError(err.message || 'Unable to load attempts.')
      setAttempts([])
    } finally {
      setAttemptsLoading(false)
    }
  }

  const handleGrade = async (attempt) => {
    const raw = gradeInputs[attempt.id]
    const score = Number(raw)
    if (raw === undefined || raw === '' || !Number.isFinite(score) || score < 0) {
      setError('Enter a valid non-negative score.')
      return
    }
    try {
      setGradingId(attempt.id)
      setError('')
      const data = await apiRequest(`/instructor/assessments/attempts/${attempt.id}/grade`, {
        method: 'POST',
        body: JSON.stringify({ score }),
      })
      setAttempts((previous) =>
        previous.map((item) => (item.id === attempt.id ? { ...item, ...data.attempt } : item))
      )
      setNotice(`Score saved for ${attempt.user?.name || 'learner'}.`)
    } catch (err) {
      setError(err.message || 'Unable to save score.')
    } finally {
      setGradingId(null)
    }
  }

  const editingAssessment = editingId
    ? assessments.find((a) => a.id === editingId)
    : null
  const editingIsDraft = !editingAssessment || editingAssessment.status === 'DRAFT'

  return (
    <div className="instructor-assessments-page">
      <div className="instructor-page-header">
        <div>
          <span className="instructor-eyebrow">INSTRUCTOR WORKSPACE</span>
          <h1>Assessments</h1>
          <p>Create, organize and monitor quizzes, examinations and assessments.</p>
        </div>

        <button className="instructor-primary-btn" onClick={openCreateForm}>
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
          <span>Total Attempts</span>
          <strong>{totalAttempts}</strong>
          <small>Responses received</small>
        </div>
        <div className="instructor-assessment-stat">
          <span>Graded</span>
          <strong>{totalGraded}</strong>
          <small>Scored attempts</small>
        </div>
      </div>

      {error && <div className="instructor-assessment-empty"><p role="alert">{error}</p></div>}
      {notice && <div className="instructor-assessment-empty"><p role="status">{notice}</p></div>}

      {showForm && (
        <form className="instructor-assessment-form" onSubmit={handleSubmit}>
          <div className="instructor-assessment-form-heading">
            <div>
              <h2>{editingId !== null ? 'Edit Assessment' : 'Create New Assessment'}</h2>
              <p>Enter the assessment details below.</p>
            </div>
            <button type="button" className="instructor-secondary-btn" onClick={resetForm}>
              Cancel
            </button>
          </div>

          {!editingIsDraft && (
            <p>
              This assessment is {STATUS_LABELS[editingAssessment?.status]?.toLowerCase() || 'published'}.
              Only its status can be changed — content is locked.
            </p>
          )}

          <div className="instructor-assessment-form-grid">
            <label>
              Assessment Title
              <input name="title" value={form.title} onChange={handleChange}
                placeholder="Enter assessment title" required disabled={!editingIsDraft} />
            </label>

            <label>
              Course
              <select name="courseId" value={form.courseId} onChange={handleChange}
                disabled={editingId !== null || !editingIsDraft}>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.title}</option>
                ))}
              </select>
            </label>

            <label>
              Instructions
              <input name="instructions" value={form.instructions} onChange={handleChange}
                placeholder="Optional instructions for learners" disabled={!editingIsDraft} />
            </label>

            <label>
              Duration (minutes)
              <input type="number" name="durationMinutes" min="1" value={form.durationMinutes}
                onChange={handleChange} disabled={!editingIsDraft} />
            </label>

            <label>
              Passing Score (%)
              <input type="number" name="passingScore" min="0" max="100" step="0.01"
                value={form.passingScore} onChange={handleChange} disabled={!editingIsDraft} />
            </label>

            <label>
              Status
              <select name="status" value={form.status} onChange={handleChange}>
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                {editingIsDraft && <option value="CLOSED">Closed</option>}
              </select>
            </label>
          </div>

          {editingIsDraft && (
            <label style={{ display: 'block', marginTop: '12px' }}>
              Questions (JSON array of question objects)
              <textarea
                name="questions"
                value={form.questions}
                onChange={handleChange}
                rows={8}
                required
                placeholder='[{"question":"What is 2+2?","options":["3","4","5"],"answer":"4"}]'
                style={{ width: '100%', fontFamily: 'monospace' }}
              />
            </label>
          )}

          <button type="submit" className="instructor-primary-btn" disabled={saving}>
            {saving ? 'Saving...' : editingId !== null ? 'Save Changes' : 'Create Assessment'}
          </button>
        </form>
      )}

      <div className="instructor-assessment-toolbar">
        <div>
          <h2>Assessment Library</h2>
          <p>Manage and review your course assessments.</p>
        </div>

        <div className="instructor-assessment-filters">
          <input type="search" placeholder="Search assessments..." value={search}
            onChange={(event) => setSearch(event.target.value)} />

          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="All">All Status</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="CLOSED">Closed</option>
          </select>

          <select value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)}>
            <option value="All">All Courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>{course.title}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="instructor-assessment-list">
        {loading ? (
          <div className="instructor-assessment-empty"><p>Loading assessments...</p></div>
        ) : filteredAssessments.length === 0 ? (
          <div className="instructor-assessment-empty">
            <h3>No assessments found</h3>
            <p>{assessments.length === 0
              ? 'No assessments yet — create your first one.'
              : 'Try changing your search or filters.'}</p>
          </div>
        ) : (
          filteredAssessments.map((assessment) => (
            <article className="instructor-assessment-card" key={assessment.id}>
              <div className="instructor-assessment-icon">A</div>

              <div className="instructor-assessment-details">
                <span className="instructor-assessment-type-label">Assessment</span>
                <h3>{assessment.title}</h3>
                <p>{assessment.course?.title || '—'}</p>

                <div className="instructor-assessment-meta">
                  <span>{assessment.questionCount ?? 0} Questions</span>
                  {assessment.durationMinutes != null && (
                    <span>{assessment.durationMinutes} Minutes</span>
                  )}
                  {assessment.passingScore != null && (
                    <span>Pass: {Number(assessment.passingScore)}%</span>
                  )}
                  <span>{assessment.submittedCount || 0}/{assessment.learnerCount || 0} Submissions</span>
                  {assessment.avgScore != null && (
                    <span>Avg score: {Number(assessment.avgScore).toFixed(1)}</span>
                  )}
                  <span>Created: {formatDate(assessment.createdAt)}</span>
                </div>
              </div>

              <span className={statusClass(assessment.status)}>
                {STATUS_LABELS[assessment.status] || assessment.status}
              </span>

              <div className="instructor-assessment-actions">
                <button className="instructor-secondary-btn"
                  onClick={() => (attemptsFor === assessment.id ? setAttemptsFor(null) : loadAttempts(assessment))}>
                  {attemptsFor === assessment.id ? 'Hide Attempts' : 'Attempts'}
                </button>
                <button className="instructor-secondary-btn" onClick={() => openEditForm(assessment)}>
                  Edit
                </button>
                {assessment.status === 'DRAFT' && (
                  <button className="instructor-delete-btn" onClick={() => handleDelete(assessment.id)}>
                    Delete
                  </button>
                )}
              </div>

              {attemptsFor === assessment.id && (
                <div style={{ width: '100%', marginTop: '12px' }}>
                  {attemptsLoading ? (
                    <p>Loading attempts...</p>
                  ) : attempts.length === 0 ? (
                    <p>No attempts yet.</p>
                  ) : (
                    attempts.map((attempt) => (
                      <div key={attempt.id}
                        style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '8px 0', borderTop: '1px solid #e8ded4', flexWrap: 'wrap' }}>
                        <div style={{ flex: '1 1 200px' }}>
                          <strong>{attempt.user?.name || 'Unknown learner'}</strong>
                          <span style={{ marginLeft: '8px', color: '#6d5a68' }}>{attempt.user?.email}</span>
                          <div style={{ fontSize: '0.85em', color: '#6d5a68' }}>
                            {STATUS_LABELS[attempt.status] || attempt.status}
                            {' · '}Started {formatDate(attempt.startedAt)}
                            {attempt.submittedAt && ` · Submitted ${formatDate(attempt.submittedAt)}`}
                            {attempt.score != null && ` · Score ${Number(attempt.score)}`}
                          </div>
                        </div>
                        {(attempt.status === 'SUBMITTED' || attempt.status === 'IN_PROGRESS') && (
                          <span style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                            <input
                              type="number" min="0" step="0.01" placeholder="Score"
                              value={gradeInputs[attempt.id] ?? ''}
                              onChange={(e) => setGradeInputs((p) => ({ ...p, [attempt.id]: e.target.value }))}
                              style={{ width: '90px' }}
                            />
                            <button className="instructor-secondary-btn"
                              disabled={gradingId === attempt.id}
                              onClick={() => handleGrade(attempt)}>
                              {gradingId === attempt.id ? 'Saving...' : 'Grade'}
                            </button>
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  )
}

export default InstructorAssessments
