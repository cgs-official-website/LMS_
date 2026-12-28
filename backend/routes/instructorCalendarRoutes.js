
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMyCalendarEvents,
  createCalendarEvent,
  deleteCalendarEvent,
} = require("../controllers/instructorCalendarController");

router.use(authenticateToken);
router.use(authorizeRoles("INSTRUCTOR"));

router.get("/", getMyCalendarEvents);
router.post("/", createCalendarEvent);
router.delete("/:id", deleteCalendarEvent);

module.exports = router;
