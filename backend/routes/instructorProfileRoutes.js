
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getInstructorProfile,
  updateInstructorProfile,
} = require("../controllers/instructorProfileController");

router.use(authenticateToken);
router.use(authorizeRoles("INSTRUCTOR"));

router.get("/", getInstructorProfile);
router.put("/", updateInstructorProfile);

module.exports = router;
