
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMyAssignments,
  createAssignment,
  updateAssignment,
  deleteAssignment,
} = require("../controllers/instructorAssignmentsController");

router.use(authenticateToken);
router.use(authorizeRoles("INSTRUCTOR"));

router.get("/", getMyAssignments);
router.post("/", createAssignment);
router.put("/:id", updateAssignment);
router.delete("/:id", deleteAssignment);

module.exports = router;
