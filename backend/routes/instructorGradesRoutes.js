
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMyGrades,
  updateGrade,
} = require("../controllers/instructorGradesController");

router.use(authenticateToken);
router.use(authorizeRoles("INSTRUCTOR"));

router.get("/", getMyGrades);
router.put("/:id", updateGrade);

module.exports = router;
