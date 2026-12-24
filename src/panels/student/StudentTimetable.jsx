
import { useEffect, useMemo, useState } from 'react'
import api from '../../services/api'
import './StudentTimetable.css'

const weekdays = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
]

const getToday = () => {
  const days = [
    'SUNDAY',
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
  ]

  return days[new Date().getDay()]
}

function StudentTimetable() {
  const [timetable, setTimetable] = useState([])
  const [selectedDay, setSelectedDay] = useState(getToday())
  const [className, setClassName] = useState('')
  const [section, setSection] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchTimetable()
  }, [])

  const fetchTimetable = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/student/timetable')

      setTimetable(response.data.timetable || [])
      setClassName(response.data.className || '')
      setSection(response.data.section || '')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load timetable.'
      )
    } finally {
      setLoading(false)
    }
  }

  const dailyClasses = useMemo(() => {
    return timetable
      .filter((item) => item.day === selectedDay)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
  }, [timetable, selectedDay])

  const today = getToday()

  if (loading) {
    return <div className="student-timetable-loading">Loading timetable...</div>
  }

  return (
    <div className="student-timetable-page">
      <div className="student-timetable-header">
        <div>
          <h1>My Timetable</h1>
          <p>View your weekly class schedule.</p>
        </div>

        <button
          className="student-today-btn"
          onClick={() => setSelectedDay(today)}
        >
          Go to Today
        </button>
      </div>

      <div className="student-timetable-info">
        <div>
          <span>Class</span>
          <strong>
            {className
              ? `${className}${section ? ` - ${section}` : ''}`
              : 'Not assigned'}
          </strong>
        </div>

        <div>
          <span>Total Scheduled Classes</span>
          <strong>{timetable.length}</strong>
        </div>
      </div>

      <div className="student-week-selector">
        {weekdays.map((day) => (
          <button
            key={day}
            className={selectedDay === day ? 'active' : ''}
            onClick={() => setSelectedDay(day)}
          >
            {day.slice(0, 3)}
            {day === today && <small>Today</small>}
          </button>
        ))}
      </div>

      <div className="student-daily-heading">
        <div>
          <h2>{selectedDay.charAt(0) + selectedDay.slice(1).toLowerCase()}</h2>
          <p>{dailyClasses.length} classes scheduled</p>
        </div>
      </div>

      {error && (
        <div className="student-timetable-error">
          {error}
          <button onClick={fetchTimetable}>Retry</button>
        </div>
      )}

      {!error && dailyClasses.length === 0 && (
        <div className="student-timetable-empty">
          <div>📅</div>
          <h3>No Classes Scheduled</h3>
          <p>There are no classes scheduled for this day.</p>
        </div>
      )}

      {!error && dailyClasses.length > 0 && (
        <div className="student-timetable-list">
          {dailyClasses.map((item, index) => (
            <div className="student-timetable-card" key={item.id}>
              <div className="student-timetable-time">
                <strong>{item.startTime}</strong>
                <span>to</span>
                <strong>{item.endTime}</strong>
              </div>

              <div className="student-timetable-divider" />

              <div className="student-timetable-subject">
                <span className="student-class-number">
                  CLASS {index + 1}
                </span>
                <h3>{item.subject?.name || 'Subject'}</h3>
                <p>Code: {item.subject?.code || 'Not assigned'}</p>
              </div>

              <div className="student-timetable-details">
                <p>
                  <span>Teacher</span>
                  <strong>{item.teacher?.name || 'Not assigned'}</strong>
                </p>

                <p>
                  <span>Room</span>
                  <strong>{item.roomName || 'Not assigned'}</strong>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default StudentTimetable
