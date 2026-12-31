
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRoles("LEARNER"));

// GET learner payment history
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const purchases = await prisma.coursePurchase.findMany({
      where: {
        learnerId: userId,
        coursePackage: {
          course: {
            is: {
              organisationId: null,
            },
          },
        },
      },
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
          orderBy: {
            createdAt: "desc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const paymentHistory = purchases.map((purchase) => ({
      purchaseId: purchase.id,
      courseName: purchase.coursePackage?.course?.title || "Course",
      packageName: purchase.coursePackage?.name || "Package",
      amount: purchase.amount.toString(),
      purchaseStatus: purchase.status,
      purchaseDate: purchase.createdAt,
      transactions: purchase.payments.map((transaction) => ({
        transactionId: transaction.id,
        gatewayReference: transaction.providerReference,
        amount: transaction.amount.toString(),
        status: transaction.status,
        paymentDate: transaction.createdAt,
      })),
    }));

    return res.status(200).json(paymentHistory);
  } catch (error) {
    console.error("Payment history error:", error);

    return res.status(500).json({
      message: "Unable to fetch payment history.",
    });
  }
});

module.exports = router;
