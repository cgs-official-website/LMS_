const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getTeacherClassAllocations,
  getAvailableTeachers,
  assignTeacherToClass,
  removeTeacherFromClass,
} = require("../controllers/teacherClassAllocationController");

// Get all class allocations
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  getTeacherClassAllocations
);

// Get available teachers
router.get(
  "/teachers",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  getAvailableTeachers
);

// Assign or change teacher
router.post(
  "/",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  assignTeacherToClass
);

// Remove teacher from class
router.delete(
  "/:academicGroupId",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  removeTeacherFromClass
);

module.exports = router;