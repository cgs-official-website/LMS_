
const express = require("express");
const router = express.Router();

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const prisma = require("../prisma");

// Require authentication and Learner role for every route
router.use(authenticateToken, authorizeRoles("LEARNER"));

// GET - Fetch learner goals
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const goals = await prisma.learnerGoal.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    res.json(goals);
  } catch (error) {
    console.error("Fetch goals error:", error);
    res.status(500).json({ message: "Unable to fetch goals" });
  }
});

// POST - Create a goal
router.post("/", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { title, description, targetDate } = req.body;

    if (!title || typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        message: "Goal title is required",
      });
    }

    const goal = await prisma.learnerGoal.create({
      data: {
        userId,
        title: title.trim(),
        description: description?.trim() || null,
        targetDate: targetDate ? new Date(targetDate) : null,
      },
    });

    res.status(201).json(goal);
  } catch (error) {
    console.error("Create goal error:", error);
    res.status(500).json({ message: "Unable to create goal" });
  }
});

// PUT - Update a goal
router.put("/:id", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const { title, description, targetDate, progress, status } = req.body;

    const existingGoal = await prisma.learnerGoal.findFirst({
      where: { id, userId },
    });

    if (!existingGoal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    if (
      title !== undefined &&
      (typeof title !== "string" || !title.trim())
    ) {
      return res.status(400).json({
        message: "Goal title cannot be empty",
      });
    }

    if (
      progress !== undefined &&
      (!Number.isInteger(progress) || progress < 0 || progress > 100)
    ) {
      return res.status(400).json({
        message: "Progress must be between 0 and 100",
      });
    }

    const validStatuses = ["ACTIVE", "COMPLETED"];

    if (status !== undefined && !validStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid goal status",
      });
    }

    const updatedGoal = await prisma.learnerGoal.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(description !== undefined && {
          description: description?.trim() || null,
        }),
        ...(targetDate !== undefined && {
          targetDate: targetDate ? new Date(targetDate) : null,
        }),
        ...(progress !== undefined && { progress }),
        ...(status !== undefined && { status }),
      },
    });

    res.json(updatedGoal);
  } catch (error) {
    console.error("Update goal error:", error);
    res.status(500).json({ message: "Unable to update goal" });
  }
});

// DELETE - Delete a goal
router.delete("/:id", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const existingGoal = await prisma.learnerGoal.findFirst({
      where: { id, userId },
    });

    if (!existingGoal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    await prisma.learnerGoal.delete({
      where: { id },
    });

    res.json({ message: "Goal deleted successfully" });
  } catch (error) {
    console.error("Delete goal error:", error);
    res.status(500).json({ message: "Unable to delete goal" });
  }
});

module.exports = router;
