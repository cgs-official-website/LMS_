
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getInstructorReports,
} = require("../controllers/instructorReportsController");

router.use(authenticateToken);
router.use(authorizeRoles("INSTRUCTOR"));

router.get("/", getInstructorReports);

module.exports = router;
