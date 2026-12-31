
const express = require("express");
const router = express.Router();
const prisma = require("../prisma");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRoles("LEARNER"));

// Create a support ticket
router.post("/", async (req, res) => {
  try {
    const { category, subject, description } = req.body;

    if (
      !category ||
      !subject?.trim() ||
      !description?.trim()
    ) {
      return res.status(400).json({
        message: "Category, subject and description are required.",
      });
    }

    const validCategories = [
      "TECHNICAL",
      "COURSE",
      "PAYMENT",
      "ACCOUNT",
      "OTHER",
    ];

    if (!validCategories.includes(category)) {
      return res.status(400).json({
        message: "Invalid support category.",
      });
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        userId: req.user.userId,
        category,
        subject: subject.trim(),
        description: description.trim(),
      },
    });

    res.status(201).json({
      message: "Support ticket submitted successfully.",
      ticket,
    });
  } catch (error) {
    console.error("Create support ticket error:", error);

    res.status(500).json({
      message: "Unable to submit support ticket.",
    });
  }
});

// Get logged-in learner's support tickets
router.get("/", async (req, res) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      where: {
        userId: req.user.userId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json(tickets);
  } catch (error) {
    console.error("Fetch support tickets error:", error);

    res.status(500).json({
      message: "Unable to fetch support tickets.",
    });
  }
});

// Get a specific ticket belonging to the logged-in learner
router.get("/:ticketId", async (req, res) => {
  try {
    const ticket = await prisma.supportTicket.findFirst({
      where: {
        id: req.params.ticketId,
        userId: req.user.userId,
      },
    });

    if (!ticket) {
      return res.status(404).json({
        message: "Support ticket not found.",
      });
    }

    res.json(ticket);
  } catch (error) {
    console.error("Fetch support ticket error:", error);

    res.status(500).json({
      message: "Unable to fetch support ticket.",
    });
  }
});

module.exports = router;
