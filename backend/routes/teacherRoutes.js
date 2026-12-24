
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMyProfile,
  updateMyProfile,
} = require("../controllers/teacherController");

const teacherMaterialsRoutes = require("./teacherMaterialsRoutes");
const teacherAssignmentsRoutes = require("./teacherAssignmentsRoutes");
const teacherAssessmentsRoutes = require("./teacherAssessmentsRoutes");
const teacherStudentsRoutes = require("./teacherStudentsRoutes");
const teacherSubmissionsRoutes = require("./teacherSubmissionsRoutes");
const teacherProgressRoutes = require("./teacherProgressRoutes");
const teacherDiscussionsRoutes = require("./teacherDiscussionsRoutes");
const teacherCalendarRoutes = require('./teacherCalendarRoutes')

// Teacher Profile
router.get(
  "/profile",
  authenticateToken,
  authorizeRoles("TEACHER"),
  getMyProfile
);

router.put(
  "/profile",
  authenticateToken,
  authorizeRoles("TEACHER"),
  updateMyProfile
);

// Teacher Learning Materials
router.use("/materials", teacherMaterialsRoutes);
router.use("/assignments", teacherAssignmentsRoutes);
router.use("/assessments", teacherAssessmentsRoutes);
router.use("/students", teacherStudentsRoutes);
router.use("/submissions", teacherSubmissionsRoutes);
router.use("/progress", teacherProgressRoutes);
router.use("/discussions", teacherDiscussionsRoutes);
router.use('/calendar', teacherCalendarRoutes)

module.exports = router;
