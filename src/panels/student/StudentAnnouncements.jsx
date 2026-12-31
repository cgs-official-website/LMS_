
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './StudentAnnouncements.css'

function StudentAnnouncements() {
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await api.get('/student/announcements')

        setAnnouncements(response.data.announcements || [])
      } catch (err) {
        console.error('Announcements error:', err)
        setError(
          err.response?.data?.message ||
          'Unable to load announcements. Please try again.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchAnnouncements()
  }, [])

  const formatDate = (date) => {
    if (!date) return 'Date unavailable'

    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className="student-announcements-page">
        <p className="announcements-loading">Loading announcements...</p>
      </div>
    )
  }

  return (
    <div className="student-announcements-page">
      <div className="announcements-header">
        <div>
          <h1>Announcements</h1>
          <p>Stay updated with important institutional announcements.</p>
        </div>

        <span className="announcement-count">
          {announcements.length} Announcements
        </span>
      </div>

      {error && (
        <div className="announcements-error">
          {error}
        </div>
      )}

      {!error && announcements.length === 0 && (
        <div className="announcements-empty">
          <h3>No announcements yet</h3>
          <p>
            There are currently no published announcements for your
            institution or class.
          </p>
        </div>
      )}

      <div className="announcements-list">
        {announcements.map((announcement) => (
          <article
            className="announcement-card"
            key={announcement.id}
          >
            <div className="announcement-card-header">
              <h3>{announcement.title}</h3>

              <span className="announcement-status">
                Published
              </span>
            </div>

            <p className="announcement-content">
              {announcement.content}
            </p>

            <div className="announcement-details">
              <span>
                By: {announcement.createdBy?.name || 'Institution'}
              </span>

              <span>
                Date: {formatDate(
                  announcement.publishedAt || announcement.createdAt
                )}
              </span>

              <span>
                {announcement.class
                  ? `Class: ${announcement.class.name}${announcement.class.section ? ` - ${announcement.class.section}` : ''}`
                  : 'Institution-wide'}
              </span>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

export default StudentAnnouncements
