
import { useMemo, useState } from 'react'
import './StudentCalendar.css'

const demoEvents = [
  { date: '2026-12-23', title: 'Mathematics Assignment Deadline', type: 'Assignment', subject: 'Mathematics' },
  { date: '2026-12-24', title: 'Computer Science Internal Exam', type: 'Examination', subject: 'Computer Science' },
  { date: '2026-12-28', title: 'Physics Assignment Deadline', type: 'Assignment', subject: 'Physics' },
  { date: '2026-12-30', title: 'Semester Review Meeting', type: 'Event', subject: 'Academic' },
  { date: '2027-01-05', title: 'New Semester Begins', type: 'Event', subject: 'Academic' },
  { date: '2027-01-12', title: 'Chemistry Examination', type: 'Examination', subject: 'Chemistry' },
]

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function StudentCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 11, 1))
  const [selectedDate, setSelectedDate] = useState('2026-12-23')
  const [filter, setFilter] = useState('All')

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const monthName = currentDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay()
    const totalDays = new Date(year, month + 1, 0).getDate()
    const days = []

    for (let i = 0; i < firstDay; i++) {
      days.push(null)
    }

    for (let day = 1; day <= totalDays; day++) {
      days.push(day)
    }

    return days
  }, [year, month])

  const getDateKey = (day) => {
    if (!day) return ''
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  }

  const selectedEvents = demoEvents.filter((event) => {
    return event.date === selectedDate &&
      (filter === 'All' || event.type === filter)
  })

  const monthEvents = demoEvents.filter((event) => {
    const eventDate = new Date(`${event.date}T00:00:00`)
    return eventDate.getFullYear() === year &&
      eventDate.getMonth() === month
  })

  const changeMonth = (amount) => {
    setCurrentDate(new Date(year, month + amount, 1))
  }

  const formatSelectedDate = () => {
    if (!selectedDate) return 'Select a date'
    return new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
      'en-US',
      { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    )
  }

  return (
    <div className="student-calendar">
      <div className="calendar-heading">
        <div>
          <span className="calendar-eyebrow">STUDENT PORTAL</span>
          <h1>Academic Calendar</h1>
          <p>Keep track of examinations, assignments and academic events.</p>
        </div>

        <div className="calendar-summary">
          <span className="summary-number">{monthEvents.length}</span>
          <span>Events this month</span>
        </div>
      </div>

      <div className="calendar-content">
        <section className="calendar-main-card">
          <div className="calendar-toolbar">
            <div>
              <h2>{monthName}</h2>
              <p>Select a date to view its schedule</p>
            </div>

            <div className="calendar-navigation">
              <button onClick={() => changeMonth(-1)} aria-label="Previous month">
                ‹
              </button>
              <button onClick={() => setCurrentDate(new Date(2026, 11, 1))}>
                Today
              </button>
              <button onClick={() => changeMonth(1)} aria-label="Next month">
                ›
              </button>
            </div>
          </div>

          <div className="calendar-grid">
            {weekdays.map((day) => (
              <div className="calendar-weekday" key={day}>{day}</div>
            ))}

            {calendarDays.map((day, index) => {
              const dateKey = getDateKey(day)
              const dayEvents = demoEvents.filter((event) => event.date === dateKey)

              return (
                <button
                  key={`${year}-${month}-${index}`}
                  className={`calendar-day ${!day ? 'empty-day' : ''} ${
                    selectedDate === dateKey ? 'selected-day' : ''
                  }`}
                  disabled={!day}
                  onClick={() => setSelectedDate(dateKey)}
                >
                  {day && (
                    <>
                      <span className="day-number">{day}</span>
                      <span className="day-event-dots">
                        {dayEvents.slice(0, 3).map((event) => (
                          <i key={event.title} className={`event-dot ${event.type.toLowerCase()}`} />
                        ))}
                      </span>
                    </>
                  )}
                </button>
              )
            })}
          </div>

          <div className="calendar-legend">
            <span><i className="event-dot assignment" /> Assignment</span>
            <span><i className="event-dot examination" /> Examination</span>
            <span><i className="event-dot event" /> Academic Event</span>
          </div>
        </section>

        <aside className="calendar-events-card">
          <div className="events-heading">
            <div>
              <span className="calendar-eyebrow">YOUR SCHEDULE</span>
              <h2>Event Details</h2>
            </div>
            <span className="event-count">{selectedEvents.length}</span>
          </div>

          <p className="selected-date-label">{formatSelectedDate()}</p>

          <div className="event-filters">
            {['All', 'Assignment', 'Examination', 'Event'].map((item) => (
              <button
                key={item}
                className={filter === item ? 'active-filter' : ''}
                onClick={() => setFilter(item)}
              >
                {item === 'Examination' ? 'Exam' : item}
              </button>
            ))}
          </div>

          <div className="event-list">
            {selectedEvents.length > 0 ? (
              selectedEvents.map((event) => (
                <article className="calendar-event" key={event.title}>
                  <span className={`event-type-indicator ${event.type.toLowerCase()}`} />
                  <div>
                    <span className={`event-type-label ${event.type.toLowerCase()}`}>
                      {event.type}
                    </span>
                    <h3>{event.title}</h3>
                    <p>{event.subject}</p>
                  </div>
                </article>
              ))
            ) : (
              <div className="no-events">
                <span>📅</span>
                <h3>No events scheduled</h3>
                <p>There are no events for this date and filter.</p>
              </div>
            )}
          </div>
        </aside>
      </div>

      <p className="calendar-demo-note">
        Demo calendar: events are sample data and are not connected to the institution database yet.
      </p>
    </div>
  )
}

export default StudentCalendar
