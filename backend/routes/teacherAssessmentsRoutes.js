
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMyAssessments,
  createAssessment,
  deleteAssessment,
} = require("../controllers/teacherAssessmentsController");

router.get(
  "/",
  authenticateToken,
  authorizeRoles("TEACHER"),
  getMyAssessments
);

router.post(
  "/",
  authenticateToken,
  authorizeRoles("TEACHER"),
  createAssessment
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("TEACHER"),
  deleteAssessment
);

module.exports = router;
