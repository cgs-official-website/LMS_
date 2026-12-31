
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getAcademicGroups,
  createAcademicGroup,
  updateAcademicGroup,
  deleteAcademicGroup,
} = require("../controllers/academicGroupController");

router.get(
  "/",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  getAcademicGroups
);

router.post(
  "/",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  createAcademicGroup
);

router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  updateAcademicGroup
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  deleteAcademicGroup
);

module.exports = router;
