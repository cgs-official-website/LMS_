
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    getOrganisationCourses,
    createOrganisationCourse,
    updateOrganisationCourse,
    deleteOrganisationCourse,
    createCourseModule,
    getCourseModules,
    updateCourseModule,
    deleteCourseModule,
    createCourseLesson,
    getCourseLessons,
    updateCourseLesson,
    deleteCourseLesson,
  } = require("../controllers/organisationCourseController");
// Get all courses belonging to the logged-in organisation
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  getOrganisationCourses
);
// Create a course for the organisation
router.post(
    "/",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    createOrganisationCourse
  );
// Update an existing organisation course
router.put(
    "/:id",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    updateOrganisationCourse
  );
  // Delete an organisation course
router.delete(
    "/:id",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    deleteOrganisationCourse
  );
  // Create a module inside a course
router.post(
    "/:courseId/modules",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    createCourseModule
  );
  // View modules and lessons inside a course
router.get(
    "/:courseId/modules",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    getCourseModules
  );
  // Update a course module
router.put(
    "/modules/:moduleId",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    updateCourseModule
  );
  router.delete("/modules/:moduleId", authenticateToken, authorizeRoles("ORGANISATION_ADMIN"), deleteCourseModule);
  router.post(
    "/modules/:moduleId/lessons",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    createCourseLesson
  );
  router.get(
    "/modules/:moduleId/lessons",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    getCourseLessons
  );
  router.put(
    "/lessons/:lessonId",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    updateCourseLesson
  );
  router.delete(
    "/lessons/:lessonId",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    deleteCourseLesson
  );
module.exports = router;
