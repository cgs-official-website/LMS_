
const express = require("express");
const router = express.Router();

const {
  getOrganisations,
  getOrganisationById,
  createOrganisation,
  updateOrganisation,
  updateOrganisationStatus,
} = require("../controllers/organisationController");

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

// Protect all organisation routes
router.use(authenticateToken, authorizeRoles("SUPER_ADMIN"));

// Organisation APIs
router.get("/", getOrganisations);
router.get("/:id", getOrganisationById);
router.post("/", createOrganisation);
router.put("/:id", updateOrganisation);
router.patch("/:id/status", updateOrganisationStatus);

module.exports = router;
