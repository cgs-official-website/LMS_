
const express = require("express");
const router = express.Router();

const instructorCoursesRoutes = require("./instructorCoursesRoutes");
const instructorMaterialsRoutes = require("./instructorMaterialsRoutes");
const instructorLessonsRoutes = require("./instructorLessonsRoutes");
const instructorAssignmentsRoutes = require("./instructorAssignmentsRoutes");
const instructorAssessmentsRoutes = require("./instructorAssessmentsRoutes");
const instructorLearnersRoutes = require("./instructorLearnersRoutes");
const instructorSubmissionsRoutes = require("./instructorSubmissionsRoutes");
const instructorGradesRoutes = require("./instructorGradesRoutes");
const instructorDiscussionsRoutes = require("./instructorDiscussionsRoutes");
const instructorNotificationsRoutes = require("./instructorNotificationsRoutes");
const instructorReportsRoutes = require("./instructorReportsRoutes");
const instructorCalendarRoutes = require("./instructorCalendarRoutes");
const instructorProfileRoutes = require("./instructorProfileRoutes");
// Instructor Courses
router.use("/courses", instructorCoursesRoutes);

// Instructor Course Materials
router.use("/materials", instructorMaterialsRoutes);

// Instructor Lessons
router.use("/lessons", instructorLessonsRoutes);

// Instructor Assignments
router.use("/assignments", instructorAssignmentsRoutes);

// Instructor Assessments
router.use("/assessments", instructorAssessmentsRoutes);

router.use("/learners", instructorLearnersRoutes);
router.use("/submissions", instructorSubmissionsRoutes);
router.use("/grades", instructorGradesRoutes);
router.use("/discussions", instructorDiscussionsRoutes);
router.use("/notifications", instructorNotificationsRoutes);
router.use("/reports", instructorReportsRoutes);
router.use("/calendar", instructorCalendarRoutes);
router.use("/profile", instructorProfileRoutes);
module.exports = router;
