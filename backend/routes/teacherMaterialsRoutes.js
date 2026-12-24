
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMyMaterials,
  createMaterial,
  deleteMaterial,
} = require("../controllers/teacherMaterialsController");

// Get logged-in Teacher's learning materials
router.get(
  "/",
  authenticateToken,
  authorizeRoles("TEACHER"),
  getMyMaterials
);

// Create a learning material
router.post(
  "/",
  authenticateToken,
  authorizeRoles("TEACHER"),
  createMaterial
);

// Delete a learning material
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("TEACHER"),
  deleteMaterial
);

module.exports = router;
