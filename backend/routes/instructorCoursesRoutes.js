
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMyCourses,
  createCourse,
  updateCourse,
  deleteCourse,
} = require("../controllers/instructorCoursesController");

router.use(authenticateToken);
router.use(authorizeRoles("INSTRUCTOR"));

router.get("/", getMyCourses);
router.post("/", createCourse);
router.put("/:id", updateCourse);
router.delete("/:id", deleteCourse);

module.exports = router;
