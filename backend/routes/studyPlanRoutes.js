
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRoles("LEARNER"));

// GET all study plans
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const plans = await prisma.studyPlan.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return res.json(plans);
  } catch (error) {
    console.error("Get study plans error:", error);
    return res.status(500).json({
      message: "Failed to fetch study plans",
    });
  }
});

// CREATE study plan
router.post("/", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { title, description, targetDate } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 200
    ) {
      return res.status(400).json({
        message: "Valid title is required (maximum 200 characters)",
      });
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid description",
      });
    }

    if (description && description.length > 2000) {
      return res.status(400).json({
        message: "Description must not exceed 2000 characters",
      });
    }

    let parsedDate = null;

    if (targetDate) {
      parsedDate = new Date(targetDate);

      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          message: "Invalid target date",
        });
      }
    }

    const plan = await prisma.studyPlan.create({
      data: {
        userId,
        title: title.trim(),
        description: description?.trim() || null,
        targetDate: parsedDate,
      },
    });

    return res.status(201).json({
      message: "Study plan created successfully",
      plan,
    });
  } catch (error) {
    console.error("Create study plan error:", error);
    return res.status(500).json({
      message: "Failed to create study plan",
    });
  }
});

// UPDATE own study plan
router.put("/:id", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { title, description, targetDate, isCompleted } = req.body;

    const existingPlan = await prisma.studyPlan.findFirst({
      where: {
        id: req.params.id,
        userId,
      },
    });

    if (!existingPlan) {
      return res.status(404).json({
        message: "Study plan not found",
      });
    }

    if (
      title !== undefined &&
      (typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 200)
    ) {
      return res.status(400).json({
        message: "Invalid title",
      });
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid description",
      });
    }

    if (description && description.length > 2000) {
      return res.status(400).json({
        message: "Description must not exceed 2000 characters",
      });
    }

    if (
      isCompleted !== undefined &&
      typeof isCompleted !== "boolean"
    ) {
      return res.status(400).json({
        message: "isCompleted must be true or false",
      });
    }

    let parsedDate;

    if (targetDate !== undefined) {
      parsedDate = targetDate ? new Date(targetDate) : null;

      if (parsedDate && Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          message: "Invalid target date",
        });
      }
    }

    const plan = await prisma.studyPlan.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined && {
          title: title.trim(),
        }),
        ...(description !== undefined && {
          description: description?.trim() || null,
        }),
        ...(targetDate !== undefined && {
          targetDate: parsedDate,
        }),
        ...(isCompleted !== undefined && {
          isCompleted,
        }),
      },
    });

    return res.json({
      message: "Study plan updated successfully",
      plan,
    });
  } catch (error) {
    console.error("Update study plan error:", error);
    return res.status(500).json({
      message: "Failed to update study plan",
    });
  }
});

// DELETE own study plan
router.delete("/:id", async (req, res) => {
  try {
    const userId = req.user.userId;

    const existingPlan = await prisma.studyPlan.findFirst({
      where: {
        id: req.params.id,
        userId,
      },
    });

    if (!existingPlan) {
      return res.status(404).json({
        message: "Study plan not found",
      });
    }

    await prisma.studyPlan.delete({
      where: { id: req.params.id },
    });

    return res.json({
      message: "Study plan deleted successfully",
    });
  } catch (error) {
    console.error("Delete study plan error:", error);
    return res.status(500).json({
      message: "Failed to delete study plan",
    });
  }
});

module.exports = router;
