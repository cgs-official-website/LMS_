
const express = require("express");
const router = express.Router();

const {
  register,
  login,
  changePassword,
  getAccountDetails,
  updateAccountDetails,
  activateInstructorAccount,
  activateOrganisationAdmin,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");

const { authenticateToken } = require("../middleware/authMiddleware");

// Public authentication routes
router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/activate-instructor", activateInstructorAccount);
router.post("/activate-organisation-admin", activateOrganisationAdmin);

// Protected account routes
router.put("/change-password", authenticateToken, changePassword);
router.get("/account", authenticateToken, getAccountDetails);
router.put("/account", authenticateToken, updateAccountDetails);

module.exports = router;
