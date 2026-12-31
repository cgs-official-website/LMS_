
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRoles("LEARNER"));

// GET notification preferences
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const preferences =
      await prisma.learnerNotificationPreference.upsert({
        where: { userId },
        update: {},
        create: { userId },
      });

    return res.status(200).json({ preferences });
  } catch (error) {
    console.error("Get notification preferences error:", error);
    return res.status(500).json({
      message: "Unable to fetch notification preferences",
    });
  }
});

// UPDATE notification preferences
router.put("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const allowedFields = [
      "courseUpdates",
      "assignmentReminders",
      "examinationNotifications",
      "resultNotifications",
      "certificateNotifications",
      "announcements",
      "emailNotifications",
    ];

    const data = {};

    for (const field of allowedFields) {
      if (typeof req.body[field] !== "boolean") {
        return res.status(400).json({
          message: `${field} must be true or false`,
        });
      }

      data[field] = req.body[field];
    }

    const preferences =
      await prisma.learnerNotificationPreference.upsert({
        where: { userId },
        update: data,
        create: {
          userId,
          ...data,
        },
      });

    return res.status(200).json({
      message: "Notification preferences updated successfully",
      preferences,
    });
  } catch (error) {
    console.error("Update notification preferences error:", error);
    return res.status(500).json({
      message: "Unable to update notification preferences",
    });
  }
});

module.exports = router;
