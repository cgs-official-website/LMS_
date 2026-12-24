const express = require("express");
const router = express.Router();


const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  deleteUser
} = require("../controllers/userController");

router.post(
  "/",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  createUser
);

router.get(
  "/",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  getAllUsers
);


router.get(
  "/:id",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  getUserById
);
router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  updateUser
);
router.patch(
  "/:id/status",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  updateUserStatus
);
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  deleteUser
);

module.exports = router;