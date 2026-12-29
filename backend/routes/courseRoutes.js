const express = require("express");
const authenticateToken = require("../middleware/authMiddleware");
const {
  listPublicCourses,
  getPublicCourse,
  purchaseCourse,
  listMyPurchases,
} = require("../controllers/learningController");

const router = express.Router();

// Public catalogue — PUBLISHED courses only.
router.get("/", listPublicCourses);
router.get("/purchases/me", authenticateToken, listMyPurchases);
router.post("/:id/purchase", authenticateToken, purchaseCourse);
router.get("/:id", getPublicCourse);

module.exports = router;
