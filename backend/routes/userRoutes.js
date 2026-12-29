
const express = require("express");
const router = express.Router();

const { authenticateToken } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getMyProfile,
  updateMyProfile,
  updateUserStatus,
} = require("../controllers/userController");

// Super Admin: Create user
router.post(
  "/",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  createUser
);

// Super Admin: List users
router.get(
  "/",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  getAllUsers
);

// Learner: Own profile
router.get(
  "/profile",
  authenticateToken,
  authorizeRoles("LEARNER"),
  getMyProfile
);

router.put(
  "/profile",
  authenticateToken,
  authorizeRoles("LEARNER"),
  updateMyProfile
);

// Super Admin: Individual user management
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
