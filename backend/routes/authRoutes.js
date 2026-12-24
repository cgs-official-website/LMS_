const express = require("express");
const router = express.Router();

const {
  register,
  login,
  changePassword,
  getAccountDetails,
  updateAccountDetails
} = require("../controllers/authController");

const { authenticateToken } = require("../middleware/authMiddleware");

router.post("/register", register);
router.post("/login", login);

// Protected routes
router.put("/change-password", authenticateToken, changePassword);
router.get("/account", authenticateToken, getAccountDetails);
router.put("/account", authenticateToken, updateAccountDetails);

module.exports = router;