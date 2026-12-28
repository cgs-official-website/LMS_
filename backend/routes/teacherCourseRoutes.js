
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const requireOrganisationPermission = require("../middleware/organisationPermissionMiddleware");

const {
  getMyCourses,
  createMyCourse,
  updateMyCourse,
  deleteMyCourse,
} = require("../controllers/teacherCourseController");

// View courses
router.get(
  "/",
  authenticateToken,
  authorizeRoles("TEACHER"),
  requireOrganisationPermission("My Courses", "View"),
  getMyCourses
);

// Create a course
router.post(
  "/",
  authenticateToken,
  authorizeRoles("TEACHER"),
  requireOrganisationPermission("My Courses", "Create"),
  createMyCourse
);

// Edit an owned course
router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("TEACHER"),
  requireOrganisationPermission("My Courses", "Edit"),
  updateMyCourse
);

// Delete an owned course
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("TEACHER"),
  requireOrganisationPermission("My Courses", "Delete"),
  deleteMyCourse
);

module.exports = router;
