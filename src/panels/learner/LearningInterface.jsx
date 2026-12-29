
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../services/api'
import './LearningInterface.css'

function LearningInterface() {
  const { courseId } = useParams()
  const navigate = useNavigate()

  const [course, setCourse] = useState(null)
  const [lessons, setLessons] = useState([])
  const [selectedLesson, setSelectedLesson] = useState(null)

  const [progress, setProgress] = useState({
    completedLessons: 0,
    totalLessons: 0,
    percentage: 0
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Personal Notes
  const [notes, setNotes] = useState([])
  const [notesLoading, setNotesLoading] = useState(false)
  const [noteTitle, setNoteTitle] = useState('')
  const [noteContent, setNoteContent] = useState('')
  const [editingNoteId, setEditingNoteId] = useState(null)
  const [noteMessage, setNoteMessage] = useState('')
  const [noteError, setNoteError] = useState('')
  const [noteSaving, setNoteSaving] = useState(false)

  const token = localStorage.getItem('token')

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }

  const fetchLearningData = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get(
        `/learner-learning/${courseId}`,
        authConfig
      )

      const data = response.data

      setCourse(data.course)
      setLessons(data.lessons || [])
      setProgress({
  completedLessons: data.progress?.completedLessons ?? 0,
  totalLessons: data.progress?.totalLessons ?? 0,
  percentage: data.progress?.completionPercentage ?? 0
})

      if (data.lessons?.length > 0) {
        const savedLesson = data.lessons.find(
          lesson => !lesson.isCompleted
        )

        setSelectedLesson(savedLesson || data.lessons[0])
      } else {
        setSelectedLesson(null)
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load course lessons.'
      )
    } finally {
      setLoading(false)
    }
  }

  const fetchNotes = async () => {
    try {
      setNotesLoading(true)
      setNoteError('')

      const response = await api.get(
        `/learner-notes/${courseId}`,
        authConfig
      )

      setNotes(response.data.notes || [])
    } catch (err) {
      setNoteError(
        err.response?.data?.message ||
        'Unable to load your notes.'
      )
    } finally {
      setNotesLoading(false)
    }
  }

  useEffect(() => {
    fetchLearningData()
    fetchNotes()
  }, [courseId])

  const handleCompleteLesson = async () => {
    if (!selectedLesson || selectedLesson.isCompleted) return

    try {
      setSaving(true)
      setError('')

      await api.patch(
        `/learner-learning/${courseId}/lessons/${selectedLesson.id}`,
        {
          isCompleted: true
        },
        authConfig
      )

      await fetchLearningData()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to update lesson progress.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Create or update note
  const handleSaveNote = async (e) => {
    e.preventDefault()

    if (!noteTitle.trim() || !noteContent.trim()) {
      setNoteError('Please enter both note title and content.')
      return
    }

    try {
      setNoteSaving(true)
      setNoteError('')
      setNoteMessage('')

      const noteData = {
        title: noteTitle,
        content: noteContent,
        lessonId: selectedLesson?.id || null
      }

      let response

      if (editingNoteId) {
        response = await api.put(
          `/learner-notes/${editingNoteId}`,
          noteData,
          authConfig
        )
      } else {
        response = await api.post(
          `/learner-notes/${courseId}`,
          noteData,
          authConfig
        )
      }

      setNoteMessage(
        response.data.message || 'Note saved successfully!'
      )

      setNoteTitle('')
      setNoteContent('')
      setEditingNoteId(null)

      await fetchNotes()
    } catch (err) {
      setNoteError(
        err.response?.data?.message ||
        'Unable to save note.'
      )
    } finally {
      setNoteSaving(false)
    }
  }

  // Edit note
  const handleEditNote = (note) => {
    setEditingNoteId(note.id)
    setNoteTitle(note.title)
    setNoteContent(note.content)
    setNoteError('')
    setNoteMessage('')

    document.getElementById('personal-notes-section')?.scrollIntoView({
      behavior: 'smooth'
    })
  }

  // Delete note
  const handleDeleteNote = async (noteId) => {
    if (!window.confirm('Are you sure you want to delete this note?')) {
      return
    }

    try {
      setNoteError('')
      setNoteMessage('')

      const response = await api.delete(
        `/learner-notes/${noteId}`,
        authConfig
      )

      setNoteMessage(
        response.data.message || 'Note deleted successfully!'
      )

      if (editingNoteId === noteId) {
        resetNoteForm()
      }

      await fetchNotes()
    } catch (err) {
      setNoteError(
        err.response?.data?.message ||
        'Unable to delete note.'
      )
    }
  }

  const resetNoteForm = () => {
    setEditingNoteId(null)
    setNoteTitle('')
    setNoteContent('')
    setNoteError('')
  }

  if (loading) {
    return <div className="learning-loading">Loading your course...</div>
  }

  if (error && !course) {
    return (
      <div className="learning-error">
        <p>{error}</p>
        <button onClick={() => navigate('/learner/my-learning')}>
          Back to My Learning
        </button>
      </div>
    )
  }

  if (!course) return null

  return (
    <div className="learning-interface">

      <header className="learning-header">
        <button
          className="learning-back-btn"
          onClick={() => navigate('/learner/my-learning')}
        >
          ← My Learning
        </button>

        <div>
          <h2>{course.title}</h2>
          <p>Continue your learning journey</p>
        </div>
      </header>

      <section className="learning-progress-card">
        <div className="learning-progress-info">
          <span>Course Progress</span>
          <strong>{progress.percentage || 0}%</strong>
        </div>

        <div className="learning-progress-track">
          <div
            className="learning-progress-fill"
            style={{ width: `${progress.percentage || 0}%` }}
          />
        </div>

        <p>
          {progress.completedLessons || 0} of{' '}
          {progress.totalLessons || 0} lessons completed
        </p>
      </section>

      {error && <div className="learning-message">{error}</div>}

      <div className="learning-content-layout">

        <aside className="lesson-sidebar">
          <h3>Course Lessons</h3>

          {lessons.length === 0 ? (
            <p className="learning-empty">
              No published lessons available yet.
            </p>
          ) : (
            lessons.map((lesson, index) => (
              <button
                key={lesson.id}
                className={`lesson-item ${
                  selectedLesson?.id === lesson.id ? 'selected' : ''
                }`}
                onClick={() => setSelectedLesson(lesson)}
              >
                <span className="lesson-number">
                  {lesson.isCompleted ? '✓' : index + 1}
                </span>

                <span className="lesson-item-details">
                  <strong>{lesson.title}</strong>
                  <small>
                    {lesson.isCompleted ? 'Completed' : 'Not completed'}
                  </small>
                </span>
              </button>
            ))
          )}
        </aside>

        <main className="lesson-viewer">

          {!selectedLesson ? (
            <div className="lesson-placeholder">
              <h3>No lessons available</h3>
              <p>Published lessons will appear here.</p>
            </div>
          ) : (
            <>
              <div className="lesson-heading">
                <span>LESSON</span>
                <h2>{selectedLesson.title}</h2>

                {selectedLesson.description && (
                  <p>{selectedLesson.description}</p>
                )}
              </div>

              <div className="lesson-main-content">
                {selectedLesson.content ? (
                  <div className="lesson-text-content">
                    {selectedLesson.content}
                  </div>
                ) : (
                  <p className="learning-empty">
                    No lesson text content available.
                  </p>
                )}
              </div>

              {selectedLesson.materials?.length > 0 && (
                <section className="lesson-materials">
                  <h3>Learning Materials</h3>

                  {selectedLesson.materials.map(material => (
                    <div className="material-item" key={material.id}>
                      <div>
                        <strong>{material.title}</strong>
                        <small>{material.type}</small>
                      </div>

                      {material.type === 'VIDEO' ? (
                        <video
                          className="material-video"
                          controls
                          src={material.fileUrl}
                        >
                          Your browser does not support video.
                        </video>
                      ) : (
                        <a
                          href={material.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Open Material ↗
                        </a>
                      )}
                    </div>
                  ))}
                </section>
              )}

              <div className="lesson-footer">
                {selectedLesson.isCompleted ? (
                  <span className="lesson-completed-label">
                    ✓ Lesson Completed
                  </span>
                ) : (
                  <button
                    className="complete-lesson-btn"
                    onClick={handleCompleteLesson}
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Mark as Completed'}
                  </button>
                )}
              </div>
            </>
          )}
        </main>
      </div>

      {/* PERSONAL LEARNING NOTES */}
      <section
        className="personal-notes-section"
        id="personal-notes-section"
      >
        <div className="personal-notes-heading">
          <div>
            <h2>My Personal Notes</h2>
            <p>Save important points while learning.</p>
          </div>
          <span>{notes.length} Notes</span>
        </div>

        <form className="personal-note-form" onSubmit={handleSaveNote}>
          <h3>
            {editingNoteId ? 'Edit Note' : 'Create a New Note'}
          </h3>

          <label htmlFor="note-title">Note Title</label>
          <input
            id="note-title"
            type="text"
            placeholder="Enter note title"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            maxLength={150}
            required
          />

          <label htmlFor="note-content">Note Content</label>
          <textarea
            id="note-content"
            placeholder="Write your learning notes here..."
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            rows="5"
            required
          />

          {noteError && (
            <p className="note-error" role="alert">{noteError}</p>
          )}

          {noteMessage && (
            <p className="note-success" role="status">{noteMessage}</p>
          )}

          <div className="note-form-actions">
            <button type="submit" disabled={noteSaving}>
              {noteSaving
                ? 'Saving...'
                : editingNoteId
                  ? 'Update Note'
                  : 'Save Note'}
            </button>

            {editingNoteId && (
              <button
                type="button"
                className="note-cancel-btn"
                onClick={resetNoteForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="personal-notes-list">
          <h3>Saved Notes</h3>

          {notesLoading ? (
            <p>Loading notes...</p>
          ) : notes.length === 0 ? (
            <div className="notes-empty">
              <h4>No notes saved yet</h4>
              <p>Create your first personal learning note above.</p>
            </div>
          ) : (
            notes.map(note => (
              <article className="personal-note-card" key={note.id}>
                <div className="personal-note-card-header">
                  <div>
                    <h4>{note.title}</h4>
                    <small>
                      {note.lessonId
                        ? lessons.find(l => l.id === note.lessonId)?.title ||
                          'Lesson'
                        : 'General Course Note'}
                    </small>
                  </div>

                  <span>
                    {new Date(note.updatedAt).toLocaleDateString('en-IN')}
                  </span>
                </div>

                <p className="personal-note-content">{note.content}</p>

                <div className="personal-note-actions">
                  <button
                    type="button"
                    onClick={() => handleEditNote(note)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteNote(note.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

    </div>
  )
}

export default LearningInterface
