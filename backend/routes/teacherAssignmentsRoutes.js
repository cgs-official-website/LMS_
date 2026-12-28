
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMyAssignments,
  createAssignment,
  deleteAssignment,
} = require("../controllers/teacherAssignmentsController");

router.get(
  "/",
  authenticateToken,
  authorizeRoles("TEACHER"),
  getMyAssignments
);

router.post(
  "/",
  authenticateToken,
  authorizeRoles("TEACHER"),
  createAssignment
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("TEACHER"),
  deleteAssignment
);

module.exports = router;
