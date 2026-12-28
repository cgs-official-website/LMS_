
import { useEffect, useMemo, useState } from 'react'

function formatDiscussionDate(dateString) {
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

function InstructorDiscussions() {
  const [discussions, setDiscussions] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [replySaving, setReplySaving] = useState(false)
  const [statusSaving, setStatusSaving] = useState(false)

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [courseFilter, setCourseFilter] = useState('All')
  const [selectedDiscussionId, setSelectedDiscussionId] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [replyError, setReplyError] = useState('')

  const token = localStorage.getItem('nexora_token')

  // Fetch discussions from backend
  useEffect(() => {
    async function fetchDiscussions() {
      try {
        setLoading(true)
        setApiError('')

        if (!token) {
          throw new Error('Please log in again to continue.')
        }

        const response = await fetch('/api/instructor/discussions', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Failed to load discussions.')
        }

        setDiscussions(data.discussions || [])
      } catch (error) {
        setApiError(error.message || 'Something went wrong.')
      } finally {
        setLoading(false)
      }
    }

    fetchDiscussions()
  }, [token])

  const courses = useMemo(
    () => [...new Set(discussions.map((item) => item.course))],
    [discussions],
  )

  const selectedDiscussion = discussions.find(
    (item) => item.id === selectedDiscussionId,
  )

  const filteredDiscussions = discussions.filter((item) => {
    const search = searchTerm.toLowerCase()

    const matchesSearch =
      item.title.toLowerCase().includes(search) ||
      item.learner.toLowerCase().includes(search) ||
      item.course.toLowerCase().includes(search)

    const matchesStatus =
      statusFilter === 'All' || item.status === statusFilter

    const matchesCourse =
      courseFilter === 'All' || item.course === courseFilter

    return matchesSearch && matchesStatus && matchesCourse
  })

  const openCount = discussions.filter(
    (item) => item.status === 'Open',
  ).length

  const resolvedCount = discussions.filter(
    (item) => item.status === 'Resolved',
  ).length

  const totalReplies = discussions.reduce(
    (total, item) => total + (item.messages?.length || 0),
    0,
  )

  function openDiscussion(discussion) {
    setSelectedDiscussionId(discussion.id)
    setReplyText('')
    setReplyError('')
    setApiError('')
  }

  // Send reply and save it in backend
  async function sendReply() {
    const message = replyText.trim()

    if (!message) {
      setReplyError('Please write a reply before sending.')
      return
    }

    try {
      setReplySaving(true)
      setReplyError('')

      const response = await fetch(
        `/api/instructor/discussions/${selectedDiscussionId}/replies`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ message }),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to send reply.')
      }

      setDiscussions((current) =>
        current.map((item) =>
          item.id === selectedDiscussionId
            ? data.discussion
            : item,
        ),
      )

      setReplyText('')
      setReplyError('')
    } catch (error) {
      setReplyError(error.message || 'Could not send reply.')
    } finally {
      setReplySaving(false)
    }
  }

  // Update discussion status and save it in backend
  async function toggleDiscussionStatus() {
    if (!selectedDiscussion) return

    const newStatus =
      selectedDiscussion.status === 'Open' ? 'Resolved' : 'Open'

    try {
      setStatusSaving(true)
      setReplyError('')

      const response = await fetch(
        `/api/instructor/discussions/${selectedDiscussionId}/status`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: newStatus }),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update discussion status.')
      }

      setDiscussions((current) =>
        current.map((item) =>
          item.id === selectedDiscussionId
            ? data.discussion
            : item,
        ),
      )
    } catch (error) {
      setReplyError(error.message || 'Could not update discussion status.')
    } finally {
      setStatusSaving(false)
    }
  }

  return (
    <div className="instructor-discussions-page">
      <div className="instructor-discussions-header">
        <div>
          <span className="instructor-header-label">
            LEARNER COMMUNICATION
          </span>
          <h1>Discussions</h1>
          <p>
            Participate in course conversations, answer learner questions
            and manage discussion threads.
          </p>
        </div>

        <div className="instructor-discussions-header-count">
          <span>Courses Covered</span>
          <strong>{String(courses.length).padStart(2, '0')}</strong>
        </div>
      </div>

      <div className="instructor-discussions-stats">
        <div className="instructor-discussions-stat">
          <span>Total Discussions</span>
          <strong>{String(discussions.length).padStart(2, '0')}</strong>
          <small>Across your courses</small>
        </div>

        <div className="instructor-discussions-stat">
          <span>Open Discussions</span>
          <strong>{String(openCount).padStart(2, '0')}</strong>
          <small>Need attention</small>
        </div>

        <div className="instructor-discussions-stat">
          <span>Resolved Discussions</span>
          <strong>{String(resolvedCount).padStart(2, '0')}</strong>
          <small>Completed threads</small>
        </div>

        <div className="instructor-discussions-stat">
          <span>Total Messages</span>
          <strong>{String(totalReplies).padStart(2, '0')}</strong>
          <small>Conversation messages</small>
        </div>
      </div>

      <div className="instructor-discussions-content">
        <div className="instructor-discussions-section-heading">
          <div>
            <h2>Course Discussions</h2>
            <p>
              View learner questions and participate in course conversations.
            </p>
          </div>

          <span>{filteredDiscussions.length} threads found</span>
        </div>

        {apiError && (
          <div className="instructor-discussions-empty">
            <p>{apiError}</p>
          </div>
        )}

        {loading ? (
          <div className="instructor-discussions-empty">
            <p>Loading discussions...</p>
          </div>
        ) : (
          <>
            <div className="instructor-discussions-filters">
              <div className="instructor-discussions-search">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search topic, learner or course..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="All">All Status</option>
                <option value="Open">Open</option>
                <option value="Resolved">Resolved</option>
              </select>

              <select
                value={courseFilter}
                onChange={(event) => setCourseFilter(event.target.value)}
              >
                <option value="All">All Courses</option>
                {courses.map((course) => (
                  <option key={course} value={course}>
                    {course}
                  </option>
                ))}
              </select>
            </div>

            <div className="instructor-discussions-table-wrapper">
              <table className="instructor-discussions-table">
                <thead>
                  <tr>
                    <th>Discussion Topic</th>
                    <th>Started By</th>
                    <th>Course</th>
                    <th>Messages</th>
                    <th>Last Activity</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredDiscussions.map((discussion) => (
                    <tr key={discussion.id}>
                      <td>
                        <div className="instructor-discussion-topic">
                          <strong>{discussion.title}</strong>
                        </div>
                      </td>

                      <td>
                        <div className="instructor-discussion-learner">
                          <div className="instructor-discussion-avatar">
                            {discussion.initials}
                          </div>
                          <strong>{discussion.learner}</strong>
                        </div>
                      </td>

                      <td>
                        <span className="instructor-discussion-course">
                          {discussion.course}
                        </span>
                      </td>

                      <td>
                        <span className="instructor-discussion-message-count">
                          {discussion.messages?.length || 0}
                        </span>
                      </td>

                      <td>
                        <span className="instructor-discussion-date">
                          {formatDiscussionDate(discussion.date)}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`instructor-discussion-status ${discussion.status.toLowerCase()}`}
                        >
                          {discussion.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="instructor-discussion-view-btn"
                          onClick={() => openDiscussion(discussion)}
                        >
                          View Thread
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredDiscussions.length === 0 && (
                <div className="instructor-discussions-empty">
                  <h3>No discussions found</h3>
                  <p>Try changing your search or filter selection.</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {selectedDiscussion && (
        <div
          className="instructor-discussion-modal-backdrop"
          onClick={() => {
            if (!replySaving && !statusSaving) {
              setSelectedDiscussionId(null)
            }
          }}
        >
          <div
            className="instructor-discussion-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="instructor-discussion-modal-header">
              <div>
                <span className="instructor-header-label">
                  COURSE CONVERSATION
                </span>
                <h2>{selectedDiscussion.title}</h2>
                <p>{selectedDiscussion.course}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDiscussionId(null)}
                aria-label="Close discussion"
                disabled={replySaving || statusSaving}
              >
                ×
              </button>
            </div>

            <div className="instructor-discussion-thread">
              {selectedDiscussion.messages?.map((message) => (
                <div
                  key={message.id}
                  className={`instructor-discussion-message ${
                    message.role === 'Instructor' ? 'instructor-reply' : ''
                  }`}
                >
                  <div className="instructor-discussion-message-heading">
                    <strong>{message.author}</strong>
                    <span>{message.date}</span>
                  </div>
                  <p>{message.message}</p>
                  <span className="instructor-discussion-message-role">
                    {message.role}
                  </span>
                </div>
              ))}
            </div>

            <div className="instructor-discussion-reply-form">
              <label htmlFor="discussion-reply">
                Your Reply
              </label>
              <textarea
                id="discussion-reply"
                rows="4"
                value={replyText}
                onChange={(event) => {
                  setReplyText(event.target.value)
                  setReplyError('')
                }}
                placeholder="Write your response to the learner..."
                disabled={replySaving}
              />

              {replyError && (
                <p className="instructor-discussion-error">
                  {replyError}
                </p>
              )}
            </div>

            <div className="instructor-discussion-modal-actions">
              <button
                type="button"
                className="instructor-discussion-status-btn"
                onClick={toggleDiscussionStatus}
                disabled={statusSaving || replySaving}
              >
                {statusSaving
                  ? 'Updating...'
                  : selectedDiscussion.status === 'Open'
                    ? 'Mark as Resolved'
                    : 'Reopen Discussion'}
              </button>

              <div>
                <button
                  type="button"
                  className="instructor-discussion-cancel-btn"
                  onClick={() => setSelectedDiscussionId(null)}
                  disabled={replySaving || statusSaving}
                >
                  Close
                </button>

                <button
                  type="button"
                  className="instructor-discussion-send-btn"
                  onClick={sendReply}
                  disabled={replySaving || statusSaving}
                >
                  {replySaving ? 'Sending...' : 'Send Reply'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default InstructorDiscussions
