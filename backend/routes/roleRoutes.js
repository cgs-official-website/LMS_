const express = require("express");
const router = express.Router();

const { assignRole } = require("../controllers/roleController");
const {authenticateToken} = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.post(
  "/assign",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  assignRole
);

module.exports = router;
router.get("/test", (req, res) => {
  res.send("Role routes are working!");
});