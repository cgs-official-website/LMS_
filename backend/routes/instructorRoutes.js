
const express = require("express");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const requirePermission = require("../middleware/permissionMiddleware");
const instructor = require("../controllers/instructorController");

const router = express.Router();
const ownScope = async (req) => ({ ownerUserId: req.user.userId });

router.use(authenticateToken, authorizeRoles("INSTRUCTOR"));

router.get(
  "/courses",
  requirePermission("instructor.courses.status.view", ownScope),
  instructor.listMyCourses,
);

router.post(
  "/courses",
  requirePermission("instructor.courses.create", ownScope),
  instructor.createMyCourse,
);

router.patch(
  "/courses/:id",
  requirePermission("instructor.courses.edit", instructor.ownCourseScope),
  instructor.updateMyCourse,
);

router.delete(
  "/courses/:id",
  requirePermission("instructor.courses.edit", instructor.ownCourseScope),
  instructor.deleteMyCourse,
);

router.get(
  "/learners",
  requirePermission("instructor.analytics.view", ownScope),
  instructor.listMyLearners,
);

router.get(
  "/dashboard",
  requirePermission("instructor.dashboard.view", ownScope),
  instructor.getMyDashboard,
);

router.get(
  "/profile",
  requirePermission("instructor.profile.manage", ownScope),
  instructor.getMyProfile,
);

router.put(
  "/profile",
  requirePermission("instructor.profile.manage", ownScope),
  instructor.updateMyProfile,
);

router.post(
  "/courses/:id/submit",
  requirePermission("instructor.courses.submit_for_approval", instructor.ownCourseScope),
  instructor.submitMyCourse,
);

router.get(
  "/content",
  requirePermission("instructor.content.manage", ownScope),
  instructor.listMyContent,
);

router.post(
  "/courses/:id/content",
  requirePermission("instructor.content.manage", instructor.ownCourseScope),
  (req, res, next) => {
    req.body = req.body || {};
    req.body.courseId = req.params.id;
    next();
  },
  instructor.createMyContent,
);

router.patch(
  "/content/:id",
  requirePermission("instructor.content.manage", instructor.ownContentScope),
  instructor.updateMyContent,
);

router.delete(
  "/content/:id",
  requirePermission("instructor.content.manage", instructor.ownContentScope),
  instructor.deleteMyContent,
);

router.post(
  "/content/:id/submit",
  requirePermission("instructor.content.manage", instructor.ownContentScope),
  instructor.submitMyContent,
);

router.get(
  "/assessments",
  requirePermission("instructor.content.manage", ownScope),
  instructor.listMyAssessments,
);

router.post(
  "/courses/:id/assessments",
  requirePermission("instructor.content.manage", instructor.ownCourseScope),
  (req, res, next) => {
    req.body = req.body || {};
    req.body.courseId = req.params.id;
    next();
  },
  instructor.createMyAssessment,
);

router.patch(
  "/assessments/:id",
  requirePermission("instructor.content.manage", instructor.ownAssessmentScope),
  instructor.updateMyAssessment,
);

router.delete(
  "/assessments/:id",
  requirePermission("instructor.content.manage", instructor.ownAssessmentScope),
  instructor.deleteMyAssessment,
);

router.get(
  "/assessments/:id/attempts",
  requirePermission("instructor.analytics.view", instructor.ownAssessmentScope),
  instructor.listMyAssessmentAttempts,
);

router.post(
  "/assessments/attempts/:attemptId/grade",
  requirePermission("instructor.content.manage", instructor.ownAttemptScope),
  instructor.gradeMyAssessmentAttempt,
);

router.get(
  "/submissions",
  requirePermission("instructor.analytics.view", ownScope),
  instructor.listMyAttempts,
);

router.get(
  "/grades",
  requirePermission("instructor.analytics.view", ownScope),
  instructor.listMyAttempts,
);

router.get(
  "/reports",
  requirePermission("instructor.analytics.view", ownScope),
  instructor.getMyReports,
);

router.get(
  "/earnings",
  requirePermission("instructor.earnings.view", ownScope),
  instructor.getMyEarnings,
);

module.exports = router;
