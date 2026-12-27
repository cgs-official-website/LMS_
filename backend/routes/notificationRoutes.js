const express = require("express");
const authenticateToken = require("../middleware/authMiddleware");
const {
  listMyNotifications,
  markNotificationRead,
  replyToNotification,
} = require("../controllers/communicationsController");

const router = express.Router();
router.use(authenticateToken);
router.get("/mine", listMyNotifications);
router.patch("/:id/read", markNotificationRead);
router.post("/:id/replies", replyToNotification);

module.exports = router;
