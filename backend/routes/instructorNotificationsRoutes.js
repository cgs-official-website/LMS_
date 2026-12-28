
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMyNotifications,
  updateNotificationReadStatus,
  markAllNotificationsAsRead,
  deleteNotification,
  clearReadNotifications,
} = require("../controllers/instructorNotificationsController");

router.use(authenticateToken);
router.use(authorizeRoles("INSTRUCTOR"));

// Fetch notifications
router.get("/", getMyNotifications);

// Mark all notifications as read
router.put("/mark-all-read", markAllNotificationsAsRead);

// Clear read notifications
router.delete("/clear-read", clearReadNotifications);

// Update one notification's read status
router.put("/:id/read", updateNotificationReadStatus);

// Delete one notification
router.delete("/:id", deleteNotification);

module.exports = router;
