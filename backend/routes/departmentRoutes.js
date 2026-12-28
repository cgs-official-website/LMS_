const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} = require("../controllers/departmentController");

router.get(
  "/",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  getDepartments
);

router.post(
  "/",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  createDepartment
);

router.patch(
  "/:id",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  updateDepartment
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  deleteDepartment
);

module.exports = router;