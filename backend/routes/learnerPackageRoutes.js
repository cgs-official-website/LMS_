
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Get available independent Learner packages and purchase history
router.get(
  "/",
  authenticateToken,
  authorizeRoles("LEARNER"),
  async (req, res) => {
    try {
      const userId = req.user.userId;

      const [packages, purchases] = await Promise.all([
        prisma.coursePackage.findMany({
          where: {
            isActive: true,
            course: {
              is: {
                organisationId: null,
                status: "PUBLISHED",
              },
            },
          },
          include: {
            course: {
              select: {
                id: true,
                title: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        }),

        prisma.coursePurchase.findMany({
          where: { learnerId: userId },
          include: {
            coursePackage: {
              include: {
                course: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
              },
            },
            payments: {
              orderBy: { createdAt: "desc" },
            },
            enrolments: {
              select: {
                id: true,
                status: true,
                enrolledAt: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        }),
      ]);

      return res.status(200).json({
        message: "Packages fetched successfully",
        packages,
        purchases,
      });
    } catch (error) {
      console.error("Learner packages error:", error);

      return res.status(500).json({
        message: "Unable to fetch packages",
      });
    }
  }
);

module.exports = router;
