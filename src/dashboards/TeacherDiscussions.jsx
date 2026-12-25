
import { useEffect, useState } from 'react'

function TeacherDiscussions() {
  const [discussions, setDiscussions] = useState([])
  const [selectedDiscussion, setSelectedDiscussion] = useState(null)
  const [reply, setReply] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function fetchDiscussions() {
      try {
        const token = localStorage.getItem('nexora_token')

        if (!token) throw new Error('Please login again.')

        const response = await fetch('/api/teacher/discussions', {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load discussions.')
        }

        const loadedDiscussions = (data.discussions || []).map(
          (discussion) => ({
            ...discussion,
            replies: Array.isArray(discussion.replies)
              ? discussion.replies
              : [],
          })
        )

        setDiscussions(loadedDiscussions)
        setError('')
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load discussions.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    fetchDiscussions()

    return () => controller.abort()
  }, [])

  const filteredDiscussions = discussions.filter((discussion) =>
    `${discussion.student} ${discussion.course} ${discussion.subject}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const handleReply = async (event) => {
    event.preventDefault()

    if (!reply.trim() || !selectedDiscussion || saving) return

    try {
      setSaving(true)

      const token = localStorage.getItem('nexora_token')

      if (!token) throw new Error('Please login again.')

      const response = await fetch(
        `/api/teacher/discussions/${selectedDiscussion.id}/replies`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ reply: reply.trim() }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to send reply.')
      }

      const updatedDiscussion = {
        ...data.discussion,
        replies: Array.isArray(data.discussion.replies)
          ? data.discussion.replies
          : [],
      }

      setDiscussions((previous) =>
        previous.map((discussion) =>
          discussion.id === updatedDiscussion.id
            ? updatedDiscussion
            : discussion
        )
      )

      setSelectedDiscussion(updatedDiscussion)
      setReply('')
      setError('')
      alert('Reply sent successfully!')
    } catch (err) {
      alert(err.message || 'Unable to send reply.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="teacher-dashboard discussions-page">
        <header className="dashboard-header">
          <div>
            <span className="discussion-eyebrow">TEACHER WORKSPACE</span>
            <h1>Discussion & Communication</h1>
            <p>Loading discussions...</p>
          </div>
        </header>
      </div>
    )
  }

  if (error && discussions.length === 0) {
    return (
      <div className="teacher-dashboard discussions-page">
        <header className="dashboard-header">
          <div>
            <span className="discussion-eyebrow">TEACHER WORKSPACE</span>
            <h1>Discussion & Communication</h1>
            <p>{error}</p>
          </div>
        </header>
      </div>
    )
  }

  // Separate Discussion Details Page
  if (selectedDiscussion) {
    return (
      <div className="teacher-dashboard discussions-page">
        <header className="dashboard-header">
          <button
  type="button"
  className="discussion-back-btn"
  onClick={() => setSelectedDiscussion(null)}
>
  ← Back
</button>

          <span className="discussion-eyebrow">CONVERSATION DETAILS</span>
          <h1>{selectedDiscussion.subject}</h1>
          <p>
            {selectedDiscussion.student} · {selectedDiscussion.course}
          </p>
        </header>

        <section className="discussion-detail dashboard-card">
          <div className="discussion-original-message">
            <strong>Student's Question</strong>
            <p>{selectedDiscussion.message}</p>
            <span>{selectedDiscussion.date}</span>
          </div>

          <div className="discussion-replies">
            <h3>Replies ({selectedDiscussion.replies.length})</h3>

            {selectedDiscussion.replies.length === 0 ? (
              <p className="discussion-no-replies">
                No replies yet. Send the first response.
              </p>
            ) : (
              selectedDiscussion.replies.map((item, index) => (
                <div
                  className="discussion-reply-item"
                  key={`${selectedDiscussion.id}-${index}`}
                >
                  <strong>Teacher</strong>
                  <p>{item}</p>
                </div>
              ))
            )}
          </div>

          <form className="discussion-reply-form" onSubmit={handleReply}>
            <label htmlFor="discussionReply">Write your reply</label>

            <textarea
              id="discussionReply"
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              placeholder="Type your response to the student..."
              required
            />

            <button
              type="submit"
              className="discussion-send-button"
              disabled={saving}
            >
              {saving ? 'Sending...' : 'Send Reply'}
            </button>
          </form>
        </section>
      </div>
    )
  }

  // Main Discussion List Page
  return (
    <div className="teacher-dashboard discussions-page">
      <header className="dashboard-header">
        <div>
          <span className="discussion-eyebrow">TEACHER WORKSPACE</span>
          <h1>Discussion & Communication</h1>
          <p>
            Manage student questions and communicate with your learners.
          </p>
        </div>
      </header>

      <section className="dashboard-overview discussion-overview">
        <div className="dashboard-card discussion-stat">
          <span>Total Discussions</span>
          <h3>{discussions.length}</h3>
          <p>All student conversations</p>
        </div>

        <div className="dashboard-card discussion-stat">
          <span>Awaiting Reply</span>
          <h3>
            {discussions.filter((item) => item.replies.length === 0).length}
          </h3>
          <p>Questions needing attention</p>
        </div>

        <div className="dashboard-card discussion-stat">
          <span>Replied</span>
          <h3>
            {discussions.filter((item) => item.replies.length > 0).length}
          </h3>
          <p>Conversations answered</p>
        </div>
      </section>

      <section className="discussion-section">
        <div className="discussion-section-header">
          <div>
            <h2>Student Discussions</h2>
            <p>Review questions and respond to students.</p>
          </div>

          <input
            className="discussion-search"
            type="search"
            placeholder="Search discussions..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="discussion-list">
          {filteredDiscussions.length === 0 ? (
            <div className="discussion-empty">
              No discussions found.
            </div>
          ) : (
            filteredDiscussions.map((discussion) => (
              <article
                className="dashboard-card discussion-card"
                key={discussion.id}
              >
                <div className="discussion-card-top">
                  <div>
                    <h3>{discussion.subject}</h3>
                    <span className="discussion-course">
                      {discussion.course}
                    </span>
                  </div>

                  <span
                    className={`discussion-status ${
                      discussion.replies.length > 0 ? 'replied' : 'pending'
                    }`}
                  >
                    {discussion.replies.length > 0
                      ? 'Replied'
                      : 'Awaiting Reply'}
                  </span>
                </div>

                <div className="discussion-student">
                  <span className="discussion-avatar">
                    {discussion.student.charAt(0)}
                  </span>

                  <div>
                    <strong>{discussion.student}</strong>
                    <span>{discussion.date}</span>
                  </div>
                </div>

                <p className="discussion-message">
                  {discussion.message}
                </p>

                <div className="discussion-card-footer">
                  <span>
                    {discussion.replies.length}{' '}
                    {discussion.replies.length === 1 ? 'reply' : 'replies'}
                  </span>

                  <button
                    type="button"
                    className="discussion-open-button"
                    onClick={() => {
                      setSelectedDiscussion(discussion)
                      setReply('')
                    }}
                  >
                    Open Discussion →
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

export default TeacherDiscussions
