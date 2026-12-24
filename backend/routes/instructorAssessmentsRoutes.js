
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMyAssessments,
  createAssessment,
  updateAssessment,
  deleteAssessment,
} = require("../controllers/instructorAssessmentsController");

router.use(authenticateToken);
router.use(authorizeRoles("INSTRUCTOR"));

router.get("/", getMyAssessments);
router.post("/", createAssessment);
router.put("/:id", updateAssessment);
router.delete("/:id", deleteAssessment);

module.exports = router;
