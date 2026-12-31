
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Get learner purchase history
// Only purchases with submitted UTR will be displayed.
router.get(
  "/",
  authenticateToken,
  authorizeRoles("LEARNER"),
  async (req, res) => {
    try {
      const purchases = await prisma.coursePurchase.findMany({
        where: {
          learnerId: req.user.userId,
          payments: {
            some: {
              providerReference: {
                not: null,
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
          enrolments: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      res.json({ purchases });
    } catch (error) {
      console.error("Purchase history error:", error);
      res.status(500).json({
        message: "Unable to fetch purchases",
      });
    }
  }
);

// Create DEMO QR details only.
// No purchase or payment record is created here.
router.post(
  "/checkout",
  authenticateToken,
  authorizeRoles("LEARNER"),
  async (req, res) => {
    try {
      if (process.env.PAYMENT_MODE !== "DEMO") {
        return res.status(503).json({
          message: "Demo payment mode is disabled",
        });
      }

      const { packageId } = req.body;

      if (!packageId) {
        return res.status(400).json({
          message: "Package ID is required",
        });
      }

      const coursePackage = await prisma.coursePackage.findFirst({
        where: {
          id: packageId,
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
      });

      if (!coursePackage) {
        return res.status(404).json({
          message: "Package not found",
        });
      }

      const amount = Number(coursePackage.price);

      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
          message: "Invalid package price",
        });
      }

      // Demo QR reference only. No database purchase is created.
      const qrText =
        `NEXORA-DEMO|PACKAGE-${coursePackage.id}|INR-${amount.toFixed(2)}`;

      res.status(200).json({
        message: "Demo QR details generated. Submit UTR to create purchase.",
        packageId: coursePackage.id,
        courseName: coursePackage.course.title,
        packageName: coursePackage.name,
        amount: amount.toFixed(2),
        qrText,
        demoMode: true,
      });
    } catch (error) {
      console.error("Demo checkout error:", error);
      res.status(500).json({
        message: "Unable to generate demo payment details",
      });
    }
  }
);

// Submit DEMO UTR
// Purchase and payment records are created only at this stage.
router.post(
  "/submit-utr",
  authenticateToken,
  authorizeRoles("LEARNER"),
  async (req, res) => {
    try {
      if (process.env.PAYMENT_MODE !== "DEMO") {
        return res.status(503).json({
          message: "Demo payment mode is disabled",
        });
      }

      const { packageId, utrNumber } = req.body;

      if (!packageId || !utrNumber) {
        return res.status(400).json({
          message: "Package ID and sample UTR are required",
        });
      }

      const utr = String(utrNumber).trim().toUpperCase();

      if (!/^DEMO[A-Z0-9]{6,20}$/.test(utr)) {
        return res.status(400).json({
          message: "Use a sample UTR such as DEMO123456789",
        });
      }

      const coursePackage = await prisma.coursePackage.findFirst({
        where: {
          id: packageId,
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
      });

      if (!coursePackage) {
        return res.status(404).json({
          message: "Package not found or no longer available",
        });
      }

      const amount = Number(coursePackage.price);

      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
          message: "Invalid package price",
        });
      }

      // Create purchase and payment transaction only after UTR submission.
      const purchase = await prisma.$transaction(async (tx) => {
        const newPurchase = await tx.coursePurchase.create({
          data: {
            learnerId: req.user.userId,
            packageId: coursePackage.id,
            amount: coursePackage.price,
            status: "PENDING",
          },
        });

        await tx.paymentTransaction.create({
          data: {
            coursePurchaseId: newPurchase.id,
            amount: coursePackage.price,
            status: "PENDING",
            providerReference: utr,
          },
        });

        return newPurchase;
      });

      res.status(201).json({
        message: "Demo UTR submitted. Waiting for Super Admin approval.",
        purchaseId: purchase.id,
        courseName: coursePackage.course.title,
        packageName: coursePackage.name,
        amount: amount.toFixed(2),
        status: "PENDING",
        demoMode: true,
      });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "This sample UTR was already used",
        });
      }

      console.error("Demo UTR error:", error);
      res.status(500).json({
        message: "Unable to submit sample UTR",
      });
    }
  }
);

module.exports = router;
