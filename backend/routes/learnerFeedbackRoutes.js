
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Require authentication and Learner role
router.use(authenticateToken, authorizeRoles("LEARNER"));

// Submit feedback
router.post("/", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { category, subject, message } = req.body;

    if (
      !category ||
      !subject?.trim() ||
      !message?.trim()
    ) {
      return res.status(400).json({
        message: "Please fill in all required fields",
      });
    }

    const allowedCategories = [
      "GENERAL",
      "TECHNICAL",
      "SUGGESTION",
      "COMPLAINT",
    ];

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({
        message: "Invalid feedback category",
      });
    }

    const feedback = await prisma.learnerFeedback.create({
      data: {
        userId,
        category,
        subject: subject.trim(),
        message: message.trim(),
      },
    });

    res.status(201).json({
      message: "Feedback submitted successfully",
      feedback,
    });
  } catch (error) {
    console.error("Submit feedback error:", error);

    res.status(500).json({
      message: "Failed to submit feedback",
    });
  }
});

// Get logged-in learner's feedback
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const feedbacks = await prisma.learnerFeedback.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    res.json(feedbacks);
  } catch (error) {
    console.error("Get feedback error:", error);

    res.status(500).json({
      message: "Failed to fetch feedback",
    });
  }
});

module.exports = router;
