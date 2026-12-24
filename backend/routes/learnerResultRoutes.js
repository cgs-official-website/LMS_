
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRoles("LEARNER"));

// GET published results for independent Learner examinations
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const results = await prisma.examinationResult.findMany({
      where: {
        userId,
        isPublished: true,
        examination: {
          course: {
            is: {
              organisationId: null,
              status: "PUBLISHED",
            },
          },
        },
      },
      include: {
        examination: {
          select: {
            id: true,
            title: true,
            duration: true,
            course: {
              select: {
                title: true,
              },
            },
          },
        },
        attempt: {
          select: {
            attemptNumber: true,
            submittedAt: true,
          },
        },
      },
      orderBy: {
        publishedAt: "desc",
      },
    });

    return res.status(200).json({
      message: "Examination results fetched successfully",
      results,
    });
  } catch (error) {
    console.error("Learner results error:", error);

    return res.status(500).json({
      message: "Unable to fetch examination results",
    });
  }
});

module.exports = router;
