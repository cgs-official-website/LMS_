
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getOrganisationPermissions,
  saveOrganisationPermissions,
} = require("../controllers/organisationPermissionController");

// Get Teacher and Student permissions
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  getOrganisationPermissions
);

// Save permissions for Teacher or Student
router.put(
  "/:role",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  saveOrganisationPermissions
);

module.exports = router;
