
const fs = require('fs/promises')
const path = require('path')

const dataFile = path.join(__dirname, '../data/teacherCalendar.json')

const sampleEvents = [
  {
    id: 1,
    title: 'Programming Class',
    date: '2026-12-18',
    time: '10:00',
    type: 'Class',
  },
  {
    id: 2,
    title: 'Web Development Assignment',
    date: '2026-12-20',
    time: '14:00',
    type: 'Deadline',
  },
  {
    id: 3,
    title: 'Programming Assessment',
    date: '2026-12-22',
    time: '11:00',
    type: 'Assessment',
  },
]

async function readCalendarData() {
  try {
    const content = await fs.readFile(dataFile, 'utf8')
    return JSON.parse(content)
  } catch (error) {
    if (error.code === 'ENOENT') return {}
    throw error
  }
}

async function writeCalendarData(data) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true })
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2))
}

async function getMyCalendarEvents(req, res) {
  try {
    const userId = req.user.userId
    const data = await readCalendarData()

    if (!Array.isArray(data[userId])) {
      data[userId] = sampleEvents
      await writeCalendarData(data)
    }

    return res.status(200).json({
      message: 'Calendar events fetched successfully',
      events: data[userId],
    })
  } catch (error) {
    console.error('Get calendar events error:', error)
    return res.status(500).json({
      message: 'Unable to fetch calendar events',
    })
  }
}

async function addCalendarEvent(req, res) {
  try {
    const { title, date, time, type } = req.body

    const allowedTypes = ['Class', 'Deadline', 'Assessment', 'Meeting']

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      typeof time !== 'string' ||
      !/^\d{2}:\d{2}$/.test(time) ||
      !allowedTypes.includes(type)
    ) {
      return res.status(400).json({
        message: 'Please provide valid event details',
      })
    }

    const data = await readCalendarData()
    const userId = req.user.userId

    if (!Array.isArray(data[userId])) {
      data[userId] = []
    }

    const newEvent = {
      id: Date.now(),
      title: title.trim(),
      date,
      time,
      type,
    }

    data[userId].push(newEvent)
    await writeCalendarData(data)

    return res.status(201).json({
      message: 'Calendar event added successfully',
      event: newEvent,
    })
  } catch (error) {
    console.error('Add calendar event error:', error)
    return res.status(500).json({
      message: 'Unable to add calendar event',
    })
  }
}

async function deleteCalendarEvent(req, res) {
  try {
    const userId = req.user.userId
    const eventId = Number(req.params.id)

    const data = await readCalendarData()
    const events = data[userId]

    if (!Array.isArray(events)) {
      return res.status(404).json({
        message: 'Calendar event not found',
      })
    }

    const updatedEvents = events.filter(
      (event) => event.id !== eventId
    )

    if (updatedEvents.length === events.length) {
      return res.status(404).json({
        message: 'Calendar event not found',
      })
    }

    data[userId] = updatedEvents
    await writeCalendarData(data)

    return res.status(200).json({
      message: 'Calendar event deleted successfully',
      events: updatedEvents,
    })
  } catch (error) {
    console.error('Delete calendar event error:', error)
    return res.status(500).json({
      message: 'Unable to delete calendar event',
    })
  }
}

module.exports = {
  getMyCalendarEvents,
  addCalendarEvent,
  deleteCalendarEvent,
}
