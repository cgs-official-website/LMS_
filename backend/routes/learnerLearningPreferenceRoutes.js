
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRoles("LEARNER"));

// GET learning preferences
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const preferences = await prisma.learnerLearningPreference.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });

    return res.status(200).json({ preferences });
  } catch (error) {
    console.error("Get learning preferences error:", error);

    return res.status(500).json({
      message: "Unable to fetch learning preferences",
    });
  }
});

// UPDATE learning preferences
router.put("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const {
      preferredLanguage,
      difficultyLevel,
      learningFormat,
      dailyLearningMinutes,
      preferredStudyTime,
    } = req.body;

    const validDifficultyLevels = [
      "BEGINNER",
      "INTERMEDIATE",
      "ADVANCED",
    ];

    const validLearningFormats = [
      "VIDEO",
      "READING",
      "INTERACTIVE",
    ];

    const validStudyTimes = [
      "MORNING",
      "AFTERNOON",
      "EVENING",
      "ANYTIME",
    ];

    if (
      typeof preferredLanguage !== "string" ||
      !preferredLanguage.trim() ||
      preferredLanguage.trim().length > 50 ||
      !validDifficultyLevels.includes(difficultyLevel) ||
      !validLearningFormats.includes(learningFormat) ||
      !Number.isInteger(dailyLearningMinutes) ||
      dailyLearningMinutes < 5 ||
      dailyLearningMinutes > 480 ||
      !validStudyTimes.includes(preferredStudyTime)
    ) {
      return res.status(400).json({
        message: "Please provide valid learning preferences",
      });
    }

    const data = {
      preferredLanguage: preferredLanguage.trim(),
      difficultyLevel,
      learningFormat,
      dailyLearningMinutes,
      preferredStudyTime,
    };

    const preferences = await prisma.learnerLearningPreference.upsert({
      where: { userId },
      update: data,
      create: {
        userId,
        ...data,
      },
    });

    return res.status(200).json({
      message: "Learning preferences updated successfully",
      preferences,
    });
  } catch (error) {
    console.error("Update learning preferences error:", error);

    return res.status(500).json({
      message: "Unable to update learning preferences",
    });
  }
});

module.exports = router;
