
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    createOrganisation,
    getOrganisationById,
    assignOrganisationAdmin,
    getMyOrganisation,
    updateMyOrganisation,
  } = require("../controllers/organisationController");

// Only Super Admin can create organisations
router.post(
  "/",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  createOrganisation
);
// Only Super Admin can assign an Organisation Admin
router.post(
    "/assign-admin",
    authenticateToken,
    authorizeRoles("SUPER_ADMIN"),
    assignOrganisationAdmin
  );
  // Get the logged-in Organisation Admin's organisation
router.get(
    "/my",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    getMyOrganisation
  );
  
  // Update the logged-in Organisation Admin's organisation
  router.patch(
    "/my",
    authenticateToken,
    authorizeRoles("ORGANISATION_ADMIN"),
    updateMyOrganisation
  );

// Authentication is required.
// Organisation membership authorization will be added before enabling this route.
router.get(
  "/:id",
  authenticateToken,
  (req, res) => {
    return res.status(403).json({
      message: "Organisation membership verification is not configured yet",
    });
  }
);

module.exports = router;
