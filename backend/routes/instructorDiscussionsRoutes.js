
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMyDiscussions,
  addDiscussionReply,
  updateDiscussionStatus,
} = require("../controllers/instructorDiscussionsController");

router.use(authenticateToken);
router.use(authorizeRoles("INSTRUCTOR"));

// Get discussions
router.get("/", getMyDiscussions);

// Add instructor reply
router.post("/:id/replies", addDiscussionReply);

// Update discussion status
router.put("/:id/status", updateDiscussionStatus);

module.exports = router;
