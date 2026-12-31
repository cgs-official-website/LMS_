
const express = require("express");
const router = express.Router();

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const prisma = require("../prisma");

// Require authentication and Learner role
router.use(authenticateToken, authorizeRoles("LEARNER"));

// GET - Fetch learner skills
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const skills = await prisma.learnerSkill.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    res.json(skills);
  } catch (error) {
    console.error("Fetch skills error:", error);
    res.status(500).json({ message: "Unable to fetch skills" });
  }
});

// POST - Add a skill
router.post("/", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { skillName, category, level } = req.body;

    if (
      !skillName ||
      typeof skillName !== "string" ||
      !skillName.trim()
    ) {
      return res.status(400).json({
        message: "Skill name is required",
      });
    }

    const validLevels = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
    const selectedLevel = level || "BEGINNER";

    if (!validLevels.includes(selectedLevel)) {
      return res.status(400).json({
        message: "Invalid skill level",
      });
    }

    const skill = await prisma.learnerSkill.create({
      data: {
        userId,
        skillName: skillName.trim(),
        category: category?.trim() || null,
        level: selectedLevel,
      },
    });

    res.status(201).json(skill);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This skill has already been added",
      });
    }

    console.error("Add skill error:", error);
    res.status(500).json({ message: "Unable to add skill" });
  }
});

// PUT - Update a skill
router.put("/:id", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { skillName, category, level } = req.body;
    const { id } = req.params;

    const existingSkill = await prisma.learnerSkill.findFirst({
      where: { id, userId },
    });

    if (!existingSkill) {
      return res.status(404).json({
        message: "Skill not found",
      });
    }

    if (
      skillName !== undefined &&
      (typeof skillName !== "string" || !skillName.trim())
    ) {
      return res.status(400).json({
        message: "Skill name cannot be empty",
      });
    }

    const validLevels = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

    if (level !== undefined && !validLevels.includes(level)) {
      return res.status(400).json({
        message: "Invalid skill level",
      });
    }

    const updatedSkill = await prisma.learnerSkill.update({
      where: { id },
      data: {
        ...(skillName !== undefined && {
          skillName: skillName.trim(),
        }),
        ...(category !== undefined && {
          category: category?.trim() || null,
        }),
        ...(level !== undefined && { level }),
      },
    });

    res.json(updatedSkill);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This skill already exists",
      });
    }

    console.error("Update skill error:", error);
    res.status(500).json({ message: "Unable to update skill" });
  }
});

// DELETE - Remove a skill
router.delete("/:id", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const existingSkill = await prisma.learnerSkill.findFirst({
      where: { id, userId },
    });

    if (!existingSkill) {
      return res.status(404).json({
        message: "Skill not found",
      });
    }

    await prisma.learnerSkill.delete({
      where: { id },
    });

    res.json({
      message: "Skill deleted successfully",
    });
  } catch (error) {
    console.error("Delete skill error:", error);
    res.status(500).json({
      message: "Unable to delete skill",
    });
  }
});

module.exports = router;
