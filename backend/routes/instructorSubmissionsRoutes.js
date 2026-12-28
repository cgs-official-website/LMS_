
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMySubmissions,
  reviewSubmission,
} = require("../controllers/instructorSubmissionsController");

router.use(authenticateToken);
router.use(authorizeRoles("INSTRUCTOR"));

router.get("/", getMySubmissions);
router.put("/:id/review", reviewSubmission);

module.exports = router;
