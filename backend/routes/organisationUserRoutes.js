
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    getOrganisationUsers,
    createOrganisationUser,
    updateOrganisationUser,
    removeOrganisationUser,
  } = require("../controllers/organisationUserController");

// Get users belonging to the logged-in admin's organisation
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  getOrganisationUsers
);
// Create a user inside the logged-in admin's organisation
router.post(
    "/",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    createOrganisationUser
  );
  // Update a member belonging to the logged-in admin's organisation
router.patch(
    "/:id",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    updateOrganisationUser
  );
  // Remove a member from the organisation
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  removeOrganisationUser
);

module.exports = router;
