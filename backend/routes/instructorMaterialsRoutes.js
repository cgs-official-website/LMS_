
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getMyMaterials,
  addMaterial,
  deleteMaterial,
} = require("../controllers/instructorMaterialsController");

router.use(authenticateToken);
router.use(authorizeRoles("INSTRUCTOR"));

router.get("/", getMyMaterials);
router.post("/", addMaterial);
router.delete("/:id", deleteMaterial);

module.exports = router;
