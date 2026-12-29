const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const {
  getMyPermissions,
  getRolePermissions,
  updateRolePermissions,
} = require("../controllers/permissionController");

// Any authenticated user can read their own effective permissions
router.get("/me", authenticateToken, getMyPermissions);

router.use(authenticateToken, authorizeRoles("SUPER_ADMIN"));

router.get("/roles", getRolePermissions);
router.put("/roles/:role", updateRolePermissions);

module.exports = router;
