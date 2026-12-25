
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

router.get(
  "/earnings",
  requirePermission("instructor.earnings.view", ownScope),
  instructor.getMyEarnings,
);

module.exports = router;
