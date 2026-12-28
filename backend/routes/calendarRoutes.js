const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");

const {
  getCalendarEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
} = require("../controllers/calendarController");

// All calendar routes require authentication
router.use(authenticateToken);

// View events - Organisation Admin, Teacher and Student
router.get("/", getCalendarEvents);

// Create event - Organisation Admin only (checked in controller)
router.post("/", createCalendarEvent);

// Update event - Organisation Admin only (checked in controller)
router.put("/:id", updateCalendarEvent);

// Delete event - Organisation Admin only (checked in controller)
router.delete("/:id", deleteCalendarEvent);

module.exports = router;