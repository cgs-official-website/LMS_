const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  createRegistrationLink,
  getRegistrationLinkHistory,
  revokeRegistrationLink,
  verifyRegistrationLink,
  registerOrganisationMember,
  activateOrganisationMember,
} = require("../controllers/organisationRegistrationController");

router.post(
  "/links",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  createRegistrationLink
);
router.get(
  "/links",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  getRegistrationLinkHistory
);

router.patch(
  "/links/:id/revoke",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  revokeRegistrationLink
);
router.get(
    "/verify",
    verifyRegistrationLink
  );
  router.post(
    "/register",
    registerOrganisationMember
  );
  router.post(
    "/activate",
    activateOrganisationMember
  );

module.exports = router;