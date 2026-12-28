const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    getAcademicGroups,
    createAcademicGroup,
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

module.exports = router;