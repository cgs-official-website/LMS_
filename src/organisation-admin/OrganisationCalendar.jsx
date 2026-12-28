
import { useEffect, useState } from 'react'
import './organisation-calendar.css'

const API_URL = 'http://localhost:5000/api/calendar'

const emptyForm = {
  title: '',
  description: '',
  date: '',
  type: 'Event',
}

const getLocalDate = (value) => {
  const date = new Date(value)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getLocalTime = (value) => {
  if (!value) return ''
  const date = new Date(value)
  return `${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes()
  ).padStart(2, '0')}`
}

const toISODateTime = (date) => {
  return new Date(`${date}T00:00:00`).toISOString()
}

function OrganisationCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [events, setEvents] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState(emptyForm)

  const token = localStorage.getItem('nexoraToken')

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  // Load events from PostgreSQL
  const fetchEvents = async () => {
    try {
      setError('')

      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load calendar events.')
      }

      setEvents(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchEvents()
  }, [])

  const changeMonth = (direction) => {
    setCurrentDate(new Date(year, month + direction, 1))
  }

  const openCreateForm = () => {
    setEditingEvent(null)
    setFormData(emptyForm)
    setError('')
    setShowForm(true)
  }

  const openEditForm = (event) => {
    setEditingEvent(event)

    setFormData({
      title: event.title,
      description: event.description || '',
      date: getLocalDate(event.startDateTime),
      type: event.eventType,
    })

    setError('')
    setShowForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!token) {
      setError('Please log in again.')
      return
    }

    try {
      setIsSaving(true)
      setError('')

      const startDateTime = toISODateTime(formData.date)

const payload = {
  title: formData.title.trim(),
  description: formData.description,
  eventType: formData.type,
  startDateTime,
  endDateTime: null,
}

      const url = editingEvent
        ? `${API_URL}/${editingEvent.id}`
        : API_URL

      const response = await fetch(url, {
        method: editingEvent ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save event.')
      }

      await fetchEvents()

      setShowForm(false)
      setEditingEvent(null)
      setFormData(emptyForm)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event?')) {
      return
    }

    try {
      setError('')

      const response = await fetch(`${API_URL}/${eventId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete event.')
      }

      await fetchEvents()
    } catch (err) {
      setError(err.message)
    }
  }

  const upcomingEvents = [...events]
    .filter(
      (event) =>
        getLocalDate(event.startDateTime) >= getLocalDate(new Date())
    )
    .sort(
      (a, b) =>
        new Date(a.startDateTime) - new Date(b.startDateTime)
    )

  return (
    <div className="organisation-calendar">
      <div className="organisation-calendar-header">
        <div>
          <p className="calendar-eyebrow">
            ORGANISATION MANAGEMENT
          </p>
          <h1>Calendar Management</h1>
          <p>
            Manage important events for all Teachers and Students.
          </p>
        </div>

        <button onClick={openCreateForm}>
          + Create Event
        </button>
      </div>

      {error && !showForm && (
        <p role="alert" className="calendar-error">
          {error}
        </p>
      )}

      <div className="organisation-calendar-content">
        <section className="organisation-calendar-card">
          <div className="organisation-calendar-toolbar">
            <h2>
              {currentDate.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </h2>

            <div className="organisation-calendar-navigation">
              <button onClick={() => changeMonth(-1)}>‹</button>
              <button onClick={() => changeMonth(1)}>›</button>
            </div>
          </div>

          <div className="organisation-calendar-grid">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
              (day) => (
                <div
                  className="organisation-calendar-weekday"
                  key={day}
                >
                  {day}
                </div>
              )
            )}

            {Array.from({ length: firstDay }, (_, index) => (
              <div
                className="organisation-calendar-day empty"
                key={`empty-${index}`}
              />
            ))}

            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = index + 1

              const dateString = [
                year,
                String(month + 1).padStart(2, '0'),
                String(day).padStart(2, '0'),
              ].join('-')

              const dayEvents = events.filter(
                (event) =>
                  getLocalDate(event.startDateTime) === dateString
              )

              return (
                <div
                  className="organisation-calendar-day"
                  key={day}
                >
                  <span>{day}</span>

                  {dayEvents.map((event) => (
  <button
    type="button"
    className="organisation-calendar-event-title"
    key={event.id}
    title={event.title}
    onClick={() => setSelectedEvent(event)}
  >
    {event.title}
  </button>
))}
                </div>
              )
            })}
          </div>
        </section>

        <aside className="organisation-upcoming-card">
          <div className="organisation-events-heading">
            <h2>Upcoming Events</h2>
            <span>{upcomingEvents.length}</span>
          </div>

          {isLoading ? (
            <p>Loading events...</p>
          ) : upcomingEvents.length === 0 ? (
            <p>No upcoming events added yet.</p>
          ) : (
            upcomingEvents.map((event) => (
              <div className="organisation-event-item" key={event.id}>
            
                <div className="organisation-event-date-badge">
                  <strong>
                    {new Date(event.startDateTime).getDate()}
                  </strong>
                  <span>
                    {new Date(event.startDateTime).toLocaleDateString('en-IN', {
                      month: 'short',
                    })}
                  </span>
                </div>
            
                <div className="organisation-event-details">
            
                  <span
                    className={`organisation-event-type ${event.eventType.toLowerCase()}`}
                  >
                    {event.eventType}
                  </span>
            
                  <h3>{event.title}</h3>
            
                  {event.description && (
                    <p>{event.description}</p>
                  )}
            
                  <div className="organisation-event-actions">
                    <button onClick={() => openEditForm(event)}>
                      Edit
                    </button>
            
                    <button onClick={() => handleDelete(event.id)}>
                      Delete
                    </button>
                  </div>
            
                </div>
              </div>
            ))
          )}
        </aside>
      </div>
      {selectedEvent && (
  <div className="organisation-event-modal">
    <div className="organisation-event-modal-content">

      <div className="organisation-events-heading">
        <h2>Event Details</h2>
        <button
          type="button"
          onClick={() => setSelectedEvent(null)}
        >
          ✕
        </button>
      </div>

      <span className={`organisation-event-type ${selectedEvent.eventType.toLowerCase()}`}>
        {selectedEvent.eventType}
      </span>

      <h2>{selectedEvent.title}</h2>

      <p>
        {new Date(selectedEvent.startDateTime).toLocaleDateString(
          'en-IN',
          {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }
        )}
      </p>

      <p>
        {selectedEvent.description || 'No description available.'}
      </p>

      <div className="organisation-event-modal-actions">
        <button
          type="button"
          onClick={() => {
            openEditForm(selectedEvent)
            setSelectedEvent(null)
          }}
        >
          Edit Event
        </button>

        <button
          type="button"
          onClick={() => {
            handleDelete(selectedEvent.id)
            setSelectedEvent(null)
          }}
        >
          Delete Event
        </button>
      </div>

    </div>
  </div>
)}

      {showForm && (
        <div className="organisation-event-modal">
          <div className="organisation-event-modal-content">
            <h2>
              {editingEvent ? 'Edit Event' : 'Create Organisation Event'}
            </h2>

            <form
              className="organisation-event-form"
              onSubmit={handleSubmit}
            >
              <label>
                Event Title
                <input
                  required
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      title: e.target.value,
                    })
                  }
                  placeholder="Enter event title"
                />
              </label>

              <label>
                Description
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      description: e.target.value,
                    })
                  }
                  placeholder="Enter event description"
                />
              </label>

              <label>
                Event Date
                <input
                  required
                  type="date"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      date: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Event Type
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      type: e.target.value,
                    })
                  }
                >
                  <option value="Event">Event</option>
                  <option value="Assignment">Assignment</option>
                  <option value="Examination">Examination</option>
                </select>
              </label>

              {error && (
                <p role="alert" className="calendar-error">
                  {error}
                </p>
              )}

              <div className="organisation-event-modal-actions">
                <button type="submit" disabled={isSaving}>
                  {isSaving
                    ? 'Saving...'
                    : editingEvent
                      ? 'Update Event'
                      : 'Save Event'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setEditingEvent(null)
                    setFormData(emptyForm)
                    setError('')
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default OrganisationCalendar
