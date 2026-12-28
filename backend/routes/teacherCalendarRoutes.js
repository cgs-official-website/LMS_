
const express = require('express')
const router = express.Router()

const authenticateToken = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')

const {
  getMyCalendarEvents,
  addCalendarEvent,
  deleteCalendarEvent,
} = require('../controllers/teacherCalendarController')

router.get(
  '/',
  authenticateToken,
  authorizeRoles('TEACHER'),
  getMyCalendarEvents
)

router.post(
  '/',
  authenticateToken,
  authorizeRoles('TEACHER'),
  addCalendarEvent
)

router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('TEACHER'),
  deleteCalendarEvent
)

module.exports = router
