
import { useEffect, useMemo, useState } from 'react'

const API_URL = '/api/instructor/calendar'

const initialEventForm = {
  title: '',
  type: 'Live Class',
  course: 'Full Stack Web Development',
  date: '2026-12-17',
  time: '10:00',
  duration: '60 minutes',
  description: '',
}

const eventTypes = [
  'Live Class',
  'Assignment Deadline',
  'Assessment',
  'Other',
]

function getDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatCalendarDate(dateString) {
  if (!dateString) return ''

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

function InstructorCalendar() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [displayedMonth, setDisplayedMonth] = useState(
    new Date(2026, 11, 1),
  )
  const [selectedDate, setSelectedDate] = useState('2026-12-17')
  const [typeFilter, setTypeFilter] = useState('All')
  const [showEventForm, setShowEventForm] = useState(false)
  const [eventForm, setEventForm] = useState(initialEventForm)
  const [formError, setFormError] = useState('')

  // Fetch calendar events from backend
  useEffect(() => {
    async function fetchEvents() {
      try {
        setLoading(true)
        setError('')

        const token = localStorage.getItem('nexora_token')

        const response = await fetch(API_URL, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Failed to load calendar events.')
        }

        setEvents(data.events || [])
      } catch (err) {
        setError(err.message || 'Unable to load calendar events.')
      } finally {
        setLoading(false)
      }
    }

    fetchEvents()
  }, [])

  const monthName = displayedMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const calendarDays = useMemo(() => {
    const year = displayedMonth.getFullYear()
    const month = displayedMonth.getMonth()

    const firstDay = new Date(year, month, 1)
    const totalDays = new Date(year, month + 1, 0).getDate()
    const startingDay = (firstDay.getDay() + 6) % 7

    const days = [
      ...Array(startingDay).fill(null),
      ...Array.from({ length: totalDays }, (_, index) => index + 1),
    ]

    while (days.length % 7 !== 0) {
      days.push(null)
    }

    return days
  }, [displayedMonth])

  const monthEvents = events.filter((event) => {
    const [year, month] = event.date.split('-')

    return (
      Number(year) === displayedMonth.getFullYear() &&
      Number(month) === displayedMonth.getMonth() + 1
    )
  })

  const selectedEvents = events
    .filter(
      (event) =>
        event.date === selectedDate &&
        (typeFilter === 'All' || event.type === typeFilter),
    )
    .sort((a, b) => a.time.localeCompare(b.time))

  const totalClasses = events.filter(
    (event) => event.type === 'Live Class',
  ).length

  const totalDeadlines = events.filter(
    (event) => event.type === 'Assignment Deadline',
  ).length

  const totalAssessments = events.filter(
    (event) => event.type === 'Assessment',
  ).length

  function changeMonth(amount) {
    setDisplayedMonth((current) =>
      new Date(
        current.getFullYear(),
        current.getMonth() + amount,
        1,
      ),
    )

    const nextMonth = new Date(
      displayedMonth.getFullYear(),
      displayedMonth.getMonth() + amount,
      1,
    )

    setSelectedDate(getDateKey(nextMonth))
  }

  function openAddEvent() {
    setEventForm({
      ...initialEventForm,
      date: selectedDate,
    })
    setFormError('')
    setShowEventForm(true)
  }

  // Add event using backend API
  async function handleAddEvent(event) {
    event.preventDefault()

    if (
      !eventForm.title.trim() ||
      !eventForm.date ||
      !eventForm.time
    ) {
      setFormError('Please complete all required fields.')
      return
    }

    try {
      setSaving(true)
      setFormError('')

      const token = localStorage.getItem('nexora_token')

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(eventForm),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to save event.')
      }

      setEvents((current) => [...current, data.event])
      setSelectedDate(data.event.date)

      const [year, month] = data.event.date.split('-')

      setDisplayedMonth(
        new Date(Number(year), Number(month) - 1, 1),
      )

      setShowEventForm(false)
      setEventForm(initialEventForm)
      setFormError('')
    } catch (err) {
      setFormError(err.message || 'Unable to save event.')
    } finally {
      setSaving(false)
    }
  }

  // Delete event using backend API
  async function deleteEvent(eventId) {
    try {
      setDeletingId(eventId)
      setError('')

      const token = localStorage.getItem('nexora_token')

      const response = await fetch(`${API_URL}/${eventId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete event.')
      }

      setEvents(data.events || [])
    } catch (err) {
      setError(err.message || 'Unable to delete event.')
    } finally {
      setDeletingId(null)
    }
  }

  function getEventClass(type) {
    if (type === 'Live Class') return 'live-class'
    if (type === 'Assignment Deadline') return 'deadline'
    if (type === 'Assessment') return 'assessment'

    return 'other'
  }

  return (
    <div className="instructor-calendar-page">
      <div className="instructor-calendar-header">
        <div>
          <span className="instructor-header-label">
            TIME & EVENT MANAGEMENT
          </span>
          <h1>Calendar & Schedule</h1>
          <p>
            Organise your teaching schedule, track important deadlines
            and manage upcoming learning activities.
          </p>
        </div>

        <div className="instructor-calendar-header-count">
          <span>Current Month</span>
          <strong>{monthName}</strong>
        </div>
      </div>

      {error && (
        <p className="instructor-calendar-error">{error}</p>
      )}

      <div className="instructor-calendar-stats">
        <div className="instructor-calendar-stat">
          <span>Total Events</span>
          <strong>{events.length.toString().padStart(2, '0')}</strong>
          <small>All scheduled activities</small>
        </div>

        <div className="instructor-calendar-stat">
          <span>Live Classes</span>
          <strong>{totalClasses.toString().padStart(2, '0')}</strong>
          <small>Teaching sessions</small>
        </div>

        <div className="instructor-calendar-stat">
          <span>Assignment Deadlines</span>
          <strong>{totalDeadlines.toString().padStart(2, '0')}</strong>
          <small>Submission deadlines</small>
        </div>

        <div className="instructor-calendar-stat">
          <span>Assessments</span>
          <strong>{totalAssessments.toString().padStart(2, '0')}</strong>
          <small>Scheduled evaluations</small>
        </div>
      </div>

      <div className="instructor-calendar-main">
        <div className="instructor-calendar-month-section">
          <div className="instructor-calendar-month-header">
            <div>
              <h2>{monthName}</h2>
              <p>View and manage your monthly schedule.</p>
            </div>

            <div className="instructor-calendar-navigation">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
              >
                ‹
              </button>

              <button
                type="button"
                onClick={() => {
                  const currentMonth = new Date(2026, 11, 1)
                  setDisplayedMonth(currentMonth)
                  setSelectedDate('2026-12-17')
                }}
              >
                Today
              </button>

              <button
                type="button"
                onClick={() => changeMonth(1)}
                aria-label="Next month"
              >
                ›
              </button>
            </div>
          </div>

          {loading ? (
            <p>Loading calendar events...</p>
          ) : (
            <div className="instructor-calendar-grid">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
                (day) => (
                  <div
                    key={day}
                    className="instructor-calendar-weekday"
                  >
                    {day}
                  </div>
                ),
              )}

              {calendarDays.map((day, index) => {
                if (!day) {
                  return (
                    <div
                      key={`empty-${index}`}
                      className="instructor-calendar-day empty"
                    />
                  )
                }

                const dayDate = new Date(
                  displayedMonth.getFullYear(),
                  displayedMonth.getMonth(),
                  day,
                )

                const dateKey = getDateKey(dayDate)

                const dayEvents = monthEvents.filter(
                  (event) => event.date === dateKey,
                )

                return (
                  <button
                    key={dateKey}
                    type="button"
                    className={`instructor-calendar-day ${
                      selectedDate === dateKey ? 'selected' : ''
                    }`}
                    onClick={() => setSelectedDate(dateKey)}
                  >
                    <span className="instructor-calendar-day-number">
                      {day}
                    </span>

                    <div className="instructor-calendar-day-dots">
                      {dayEvents.slice(0, 3).map((event) => (
                        <i
                          key={event.id}
                          className={getEventClass(event.type)}
                        />
                      ))}

                      {dayEvents.length > 3 && (
                        <span>+{dayEvents.length - 3}</span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          <div className="instructor-calendar-legend">
            <span>
              <i className="live-class" />
              Live Class
            </span>
            <span>
              <i className="deadline" />
              Assignment Deadline
            </span>
            <span>
              <i className="assessment" />
              Assessment
            </span>
            <span>
              <i className="other" />
              Other
            </span>
          </div>
        </div>

        <div className="instructor-calendar-events-section">
          <div className="instructor-calendar-events-header">
            <div>
              <span className="instructor-header-label">
                DAILY SCHEDULE
              </span>
              <h2>{formatCalendarDate(selectedDate)}</h2>
              <p>{selectedEvents.length} scheduled event(s)</p>
            </div>

            <button
              type="button"
              className="instructor-calendar-add-btn"
              onClick={openAddEvent}
            >
              + Add Event
            </button>
          </div>

          <div className="instructor-calendar-event-filter">
            <label htmlFor="calendar-event-filter">
              Filter Events
            </label>

            <select
              id="calendar-event-filter"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option value="All">All Event Types</option>
              {eventTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="instructor-calendar-event-list">
            {loading ? (
              <p>Loading events...</p>
            ) : (
              <>
                {selectedEvents.map((event) => (
                  <div
                    key={event.id}
                    className="instructor-calendar-event-card"
                  >
                    <div
                      className={`instructor-calendar-event-indicator ${getEventClass(event.type)}`}
                    />

                    <div className="instructor-calendar-event-details">
                      <div className="instructor-calendar-event-heading">
                        <h3>{event.title}</h3>
                        <span className={getEventClass(event.type)}>
                          {event.type}
                        </span>
                      </div>

                      <p>{event.course}</p>

                      {event.description && (
                        <small>{event.description}</small>
                      )}

                      <div className="instructor-calendar-event-meta">
                        <span>◷ {event.time}</span>
                        <span>{event.duration}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="instructor-calendar-delete-btn"
                      onClick={() => deleteEvent(event.id)}
                      disabled={deletingId === event.id}
                      aria-label={`Delete ${event.title}`}
                    >
                      {deletingId === event.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                ))}

                {selectedEvents.length === 0 && (
                  <div className="instructor-calendar-empty">
                    <h3>No events scheduled</h3>
                    <p>
                      There are no events for this date and filter.
                      Add a new event to organise your schedule.
                    </p>
                    <button
                      type="button"
                      onClick={openAddEvent}
                    >
                      Add an Event
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {showEventForm && (
        <div
          className="instructor-calendar-modal-backdrop"
          onClick={() => !saving && setShowEventForm(false)}
        >
          <form
            className="instructor-calendar-modal"
            onSubmit={handleAddEvent}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="instructor-calendar-modal-header">
              <div>
                <span className="instructor-header-label">
                  EVENT MANAGEMENT
                </span>
                <h2>Add New Event</h2>
              </div>

              <button
                type="button"
                onClick={() => setShowEventForm(false)}
                aria-label="Close event form"
                disabled={saving}
              >
                ×
              </button>
            </div>

            <label htmlFor="calendar-event-title">Event Title *</label>
            <input
              id="calendar-event-title"
              value={eventForm.title}
              onChange={(event) =>
                setEventForm((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
              placeholder="Enter event title"
              required
            />

            <label htmlFor="calendar-event-type">Event Type *</label>
            <select
              id="calendar-event-type"
              value={eventForm.type}
              onChange={(event) =>
                setEventForm((current) => ({
                  ...current,
                  type: event.target.value,
                }))
              }
            >
              {eventTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <label htmlFor="calendar-event-course">Course *</label>
            <select
              id="calendar-event-course"
              value={eventForm.course}
              onChange={(event) =>
                setEventForm((current) => ({
                  ...current,
                  course: event.target.value,
                }))
              }
            >
              <option>Full Stack Web Development</option>
              <option>JavaScript Masterclass</option>
              <option>Database Management</option>
              <option>Frontend Development</option>
            </select>

            <div className="instructor-calendar-modal-row">
              <div>
                <label htmlFor="calendar-event-date">Date *</label>
                <input
                  id="calendar-event-date"
                  type="date"
                  value={eventForm.date}
                  onChange={(event) =>
                    setEventForm((current) => ({
                      ...current,
                      date: event.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div>
                <label htmlFor="calendar-event-time">Time *</label>
                <input
                  id="calendar-event-time"
                  type="time"
                  value={eventForm.time}
                  onChange={(event) =>
                    setEventForm((current) => ({
                      ...current,
                      time: event.target.value,
                    }))
                  }
                  required
                />
              </div>
            </div>

            <label htmlFor="calendar-event-duration">Duration</label>
            <input
              id="calendar-event-duration"
              value={eventForm.duration}
              onChange={(event) =>
                setEventForm((current) => ({
                  ...current,
                  duration: event.target.value,
                }))
              }
              placeholder="Example: 60 minutes"
            />

            <label htmlFor="calendar-event-description">
              Description
            </label>
            <textarea
              id="calendar-event-description"
              rows="3"
              value={eventForm.description}
              onChange={(event) =>
                setEventForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              placeholder="Add event details..."
            />

            {formError && (
              <p className="instructor-calendar-error">{formError}</p>
            )}

            <div className="instructor-calendar-modal-actions">
              <button
                type="button"
                className="instructor-calendar-cancel-btn"
                onClick={() => setShowEventForm(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="instructor-calendar-save-btn"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Event'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default InstructorCalendar
