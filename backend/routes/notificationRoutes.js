const express = require("express");
const authenticateToken = require("../middleware/authMiddleware");
const {
  markNotificationRead,
  replyToNotification,
} = require("../controllers/communicationsController");

const router = express.Router();
router.use(authenticateToken);
router.patch("/:id/read", markNotificationRead);
router.post("/:id/replies", replyToNotification);

module.exports = router;
