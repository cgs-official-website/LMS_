
import { useEffect, useRef, useState } from 'react'
import api from '../../services/api'
import './StudentFacultyCommunication.css'

function StudentFacultyCommunication() {
  const [faculty, setFaculty] = useState([])
  const [conversations, setConversations] = useState([])
  const [selected, setSelected] = useState(null)
  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const bottomRef = useRef(null)

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [facultyResponse, conversationResponse] = await Promise.all([
        api.get('/student/faculty'),
        api.get('/student/faculty/conversations'),
      ])

      setFaculty(facultyResponse.data.data || [])
      setConversations(conversationResponse.data.data || [])
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load faculty communication.'
      )
    } finally {
      setLoading(false)
    }
  }

  const loadMessages = async (conversationId) => {
    try {
      const response = await api.get(
        `/student/faculty/conversations/${conversationId}/messages`
      )
      setMessages(response.data.data || [])

      // Refresh conversations to update unread counts
      const conversationResponse = await api.get(
        '/student/faculty/conversations'
      )
      setConversations(conversationResponse.data.data || [])
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load conversation messages.'
      )
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const openFaculty = async (item) => {
    setError('')

    const existing = conversations.find(
      (conversation) =>
        conversation.faculty.id === item.facultyId &&
        conversation.subject.id === item.subjectId
    )

    if (existing) {
      setSelected({
        facultyId: item.facultyId,
        facultyName: item.facultyName,
        subjectId: item.subjectId,
        subjectName: item.subjectName,
        conversationId: existing.id,
      })
      await loadMessages(existing.id)
    } else {
      setSelected({
        facultyId: item.facultyId,
        facultyName: item.facultyName,
        subjectId: item.subjectId,
        subjectName: item.subjectName,
        conversationId: null,
      })
      setMessages([])
    }
  }

  const openConversation = async (conversation) => {
    setSelected({
      facultyId: conversation.faculty.id,
      facultyName: conversation.faculty.name,
      subjectId: conversation.subject.id,
      subjectName: conversation.subject.name,
      conversationId: conversation.id,
    })

    await loadMessages(conversation.id)
  }

  const sendMessage = async (event) => {
    event.preventDefault()

    if (!message.trim() || !selected || sending) return

    try {
      setSending(true)
      setError('')

      const response = await api.post('/student/faculty/messages', {
        facultyId: selected.facultyId,
        subjectId: selected.subjectId,
        content: message.trim(),
      })

      const newMessage = response.data.data

      setMessages((previous) => [...previous, newMessage])
      setMessage('')

      const conversationResponse = await api.get(
        '/student/faculty/conversations'
      )

      setConversations(conversationResponse.data.data || [])

      if (newMessage.conversationId) {
        setSelected((previous) => ({
          ...previous,
          conversationId: newMessage.conversationId,
        }))
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to send your message.'
      )
    } finally {
      setSending(false)
    }
  }

  const filteredFaculty = faculty.filter((item) => {
    const searchText = search.toLowerCase()

    return (
      item.facultyName.toLowerCase().includes(searchText) ||
      item.subjectName.toLowerCase().includes(searchText)
    )
  })

  const formatTime = (date) => {
    if (!date) return ''

    return new Date(date).toLocaleString([], {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (loading) {
    return (
      <div className="faculty-loading">
        <div className="faculty-spinner" />
        <p>Loading faculty communication...</p>
      </div>
    )
  }

  return (
    <div className="faculty-page">
      <div className="faculty-page-heading">
        <div>
          <span className="faculty-eyebrow">STUDENT SERVICES</span>
          <h1>Faculty Communication</h1>
          <p>Connect with your faculty and discuss your academic queries.</p>
        </div>

        <div className="faculty-heading-icon">✉</div>
      </div>

      {error && (
        <div className="faculty-error">
          {error}
          <button onClick={() => setError('')}>×</button>
        </div>
      )}

      <div className="faculty-chat-layout">
        <aside className="faculty-list-panel">
          <div className="faculty-panel-heading">
            <div>
              <h2>Faculty Members</h2>
              <span>{faculty.length} assigned subjects</span>
            </div>
          </div>

          <div className="faculty-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search faculty or subject..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="faculty-list">
            {filteredFaculty.length === 0 ? (
              <div className="faculty-empty-small">
                No faculty members found.
              </div>
            ) : (
              filteredFaculty.map((item) => {
                const isActive =
                  selected?.facultyId === item.facultyId &&
                  selected?.subjectId === item.subjectId

                return (
                  <button
                    className={`faculty-person ${isActive ? 'active' : ''}`}
                    key={`${item.facultyId}-${item.subjectId}`}
                    onClick={() => openFaculty(item)}
                  >
                    <div className="faculty-avatar">
                      {item.facultyName.charAt(0).toUpperCase()}
                    </div>

                    <div className="faculty-person-info">
                      <strong>{item.facultyName}</strong>
                      <span>{item.subjectName}</span>
                      <small>{item.email}</small>
                    </div>

                    <span className="faculty-arrow">›</span>
                  </button>
                )
              })
            )}
          </div>

          <div className="faculty-history-heading">
            <h3>Recent Conversations</h3>
          </div>

          <div className="faculty-conversation-list">
            {conversations.length === 0 ? (
              <p className="faculty-empty-small">
                No conversations yet.
              </p>
            ) : (
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  className={`faculty-conversation-item ${
                    selected?.conversationId === conversation.id
                      ? 'active'
                      : ''
                  }`}
                  onClick={() => openConversation(conversation)}
                >
                  <div className="faculty-avatar small">
                    {conversation.faculty.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="faculty-person-info">
                    <strong>{conversation.faculty.name}</strong>
                    <span>{conversation.subject.name}</span>
                    <small>
                      {conversation.lastMessage?.content ||
                        'Start a conversation'}
                    </small>
                  </div>

                  {conversation.unreadCount > 0 && (
                    <span className="faculty-unread">
                      {conversation.unreadCount}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </aside>

        <section className="faculty-message-panel">
          {selected ? (
            <>
              <div className="faculty-chat-header">
                <div className="faculty-avatar">
                  {selected.facultyName.charAt(0).toUpperCase()}
                </div>

                <div>
                  <h2>{selected.facultyName}</h2>
                  <span>{selected.subjectName}</span>
                </div>

                <span className="faculty-chat-label">
                  Faculty Discussion
                </span>
              </div>

              <div className="faculty-messages">
                {messages.length === 0 ? (
                  <div className="faculty-welcome">
                    <div className="faculty-welcome-icon">✉</div>
                    <h3>Start a conversation</h3>
                    <p>
                      Send your academic questions or discuss
                      subject-related topics with your faculty.
                    </p>
                  </div>
                ) : (
                  messages.map((item) => {
                    const isMine = item.senderId !== selected.facultyId

                    return (
                      <div
                        key={item.id}
                        className={`faculty-message-row ${
                          isMine ? 'mine' : 'theirs'
                        }`}
                      >
                        <div className="faculty-message-bubble">
                          <p>{item.content}</p>
                          <span>
                            {formatTime(item.createdAt)}
                          </span>
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form className="faculty-compose" onSubmit={sendMessage}>
                <input
                  type="text"
                  placeholder="Type your message..."
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={5000}
                />

                <button
                  type="submit"
                  disabled={!message.trim() || sending}
                >
                  {sending ? 'Sending...' : 'Send'}
                  <span>➤</span>
                </button>
              </form>

              <div className="faculty-compose-note">
                Keep your messages clear and related to academics.
              </div>
            </>
          ) : (
            <div className="faculty-no-selection">
              <div className="faculty-no-selection-icon">✉</div>
              <h2>Your faculty conversations</h2>
              <p>
                Select a faculty member to view your conversation
                or send a new message.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default StudentFacultyCommunication
