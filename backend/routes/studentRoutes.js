const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getStudentPermissions,
} = require("../controllers/studentController");

router.get(
  "/permissions",
  authenticateToken,
  authorizeRoles("STUDENT", "LEARNER"),
  getStudentPermissions
);

module.exports = router;