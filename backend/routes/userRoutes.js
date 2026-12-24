const express = require("express");
const router = express.Router();


const {authenticateToken }= require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getMyProfile,
  updateMyProfile
} = require("../controllers/userController");
router.get(
  "/",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  getAllUsers
);
// Logged-in user's own profile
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
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  deleteUser
);

module.exports = router;