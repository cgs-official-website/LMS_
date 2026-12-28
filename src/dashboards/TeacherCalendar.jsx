
import { useEffect, useState } from 'react'

function getTodayDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function TeacherCalendar() {
  const today = getTodayDate()
  const todayDate = new Date(`${today}T00:00:00`)

  const [events, setEvents] = useState([])
  const [selectedDate, setSelectedDate] = useState(today)
  const [month, setMonth] = useState(todayDate.getMonth())
  const [year, setYear] = useState(todayDate.getFullYear())
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    title: '',
    date: today,
    time: '10:00',
    type: 'Class',
  })

  // Fetch calendar events from backend
  useEffect(() => {
    const controller = new AbortController()

    async function fetchEvents() {
      try {
        setLoading(true)
        setError('')

        const token = localStorage.getItem('nexora_token')

        const response = await fetch('/api/teacher/calendar', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load calendar events')
        }

        setEvents(Array.isArray(data.events) ? data.events : [])
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Calendar loading error:', error)
          setError(error.message || 'Unable to load calendar events')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchEvents()

    return () => controller.abort()
  }, [])

  const monthNames = [
    'January', 'February', 'March', 'April',
    'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December',
  ]

  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const calendarDays = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]

  const selectedEvents = events
    .filter((event) => event.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time))

  const changeMonth = (direction) => {
    const next = new Date(year, month + direction, 1)
    setMonth(next.getMonth())
    setYear(next.getFullYear())
  }

  // Add event through backend
  const handleAddEvent = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')

      const token = localStorage.getItem('nexora_token')

      const response = await fetch('/api/teacher/calendar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          title: form.title.trim(),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to add event')
      }

      if (!data.event) {
        throw new Error('The server did not return the new event')
      }

      setEvents((previous) => [...previous, data.event])
      setSelectedDate(data.event.date)

      const eventDate = new Date(`${data.event.date}T00:00:00`)
      setMonth(eventDate.getMonth())
      setYear(eventDate.getFullYear())

      setShowForm(false)

      setForm({
        title: '',
        date: data.event.date,
        time: '10:00',
        type: 'Class',
      })

      alert('Event added successfully!')
    } catch (error) {
      console.error('Add event error:', error)
      setError(error.message || 'Unable to add event')
      alert(error.message || 'Unable to add event')
    } finally {
      setSaving(false)
    }
  }

  // Delete event through backend
  const deleteEvent = async (id) => {
    try {
      const token = localStorage.getItem('nexora_token')

      const response = await fetch(`/api/teacher/calendar/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete event')
      }

      setEvents((previous) =>
        previous.filter((event) => event.id !== id)
      )

      alert('Event deleted successfully!')
    } catch (error) {
      console.error('Delete event error:', error)
      alert(error.message || 'Unable to delete event')
    }
  }

  return (
    <div className="teacher-dashboard calendar-page">

      <header className="dashboard-header">
        <span className="calendar-eyebrow">
          TEACHING WORKSPACE
        </span>

        <h1>Calendar & Schedule</h1>

        <p>
          Organise your classes, deadlines and upcoming assessments.
        </p>
      </header>

      <div className="calendar-toolbar">

        <div>
          <h2>{monthNames[month]} {year}</h2>
          <p>Select a date to view your schedule.</p>
        </div>

        <div className="calendar-toolbar-actions">

          <button
            type="button"
            onClick={() => changeMonth(-1)}
          >
            ←
          </button>

          <button
            type="button"
            onClick={() => changeMonth(1)}
          >
            →
          </button>

          <button
            type="button"
            className="calendar-add-btn"
            onClick={() => {
              setForm({
                title: '',
                date: selectedDate,
                time: '10:00',
                type: 'Class',
              })
              setShowForm(!showForm)
            }}
          >
            {showForm ? 'Cancel' : '+ Add Event'}
          </button>

        </div>
      </div>

      {error && (
        <div className="calendar-empty">
          <p>{error}</p>
        </div>
      )}

      {showForm && (
        <form
          className="calendar-event-form"
          onSubmit={handleAddEvent}
        >
          <h2>Add New Event</h2>

          <label>Event Title</label>

          <input
            value={form.title}
            onChange={(event) =>
              setForm({ ...form, title: event.target.value })
            }
            placeholder="Enter event title"
            required
          />

          <div className="calendar-form-grid">

            <div>
              <label>Date</label>

              <input
                type="date"
                value={form.date}
                onChange={(event) =>
                  setForm({ ...form, date: event.target.value })
                }
                required
              />
            </div>

            <div>
              <label>Time</label>

              <input
                type="time"
                value={form.time}
                onChange={(event) =>
                  setForm({ ...form, time: event.target.value })
                }
                required
              />
            </div>

            <div>
              <label>Event Type</label>

              <select
                value={form.type}
                onChange={(event) =>
                  setForm({ ...form, type: event.target.value })
                }
              >
                <option>Class</option>
                <option>Deadline</option>
                <option>Assessment</option>
                <option>Meeting</option>
              </select>
            </div>

          </div>

          <div className="calendar-form-actions">

            <button
              type="button"
              onClick={() => setShowForm(false)}
              disabled={saving}
            >
              Cancel
            </button>

            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Event'}
            </button>

          </div>
        </form>
      )}

      <section className="calendar-layout">

        <div className="calendar-card">

          <div className="calendar-weekdays">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
              (day) => (
                <span key={day}>{day}</span>
              )
            )}
          </div>

          <div className="calendar-grid">

            {loading ? (
              <p>Loading calendar...</p>
            ) : (
              calendarDays.map((day, index) => {
                const date = day
                  ? `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                  : ''

                const hasEvents = events.some(
                  (event) => event.date === date
                )

                return (
                  <button
                    type="button"
                    key={index}
                    disabled={!day}
                    className={`calendar-day ${
                      selectedDate === date ? 'selected' : ''
                    } ${hasEvents ? 'has-event' : ''}`}
                    onClick={() => setSelectedDate(date)}
                  >
                    {day && (
                      <>
                        <span>{day}</span>
                        {hasEvents && <i />}
                      </>
                    )}
                  </button>
                )
              })
            )}

          </div>

          <div className="calendar-legend">
            <span><i /> Scheduled events</span>
            <span><i /> Selected date</span>
          </div>

        </div>

        <aside className="calendar-agenda">

          <h2>Daily Schedule</h2>

          <p className="calendar-selected-date">
            {new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
              'en-IN',
              {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }
            )}
          </p>

          {loading ? (
            <div className="calendar-empty">
              <p>Loading events...</p>
            </div>
          ) : selectedEvents.length > 0 ? (
            selectedEvents.map((item) => (
              <article
                className="calendar-event-card"
                key={item.id}
              >

                <div className="calendar-event-top">

                  <span
                    className={`calendar-event-type ${item.type.toLowerCase()}`}
                  >
                    {item.type}
                  </span>

                  <button
                    type="button"
                    onClick={() => deleteEvent(item.id)}
                    aria-label={`Delete ${item.title}`}
                  >
                    ×
                  </button>

                </div>

                <h3>{item.title}</h3>

                <p>◷ {item.time}</p>

              </article>
            ))
          ) : (
            <div className="calendar-empty">
              <p>No events scheduled for this date.</p>
            </div>
          )}

        </aside>

      </section>
    </div>
  )
}

export default TeacherCalendar
