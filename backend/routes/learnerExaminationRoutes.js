
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");

const {
  startLearnerExamination,
  saveLearnerExaminationAnswer,
  submitLearnerExamination,
} = require("../controllers/learnerExaminationController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRoles("LEARNER"));

// GET LEARNER EXAMINATIONS WITH REGISTRATION, ATTEMPT AND RESULT
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const enrolments = await prisma.enrolment.findMany({
      where: {
        userId,
        status: {
          in: ["ACTIVE", "COMPLETED"],
        },
        course: {
          is: {
            organisationId: null,
            status: "PUBLISHED",
          },
        },
      },
      select: {
        courseId: true,
      },
    });

    const courseIds = [
      ...new Set(enrolments.map((item) => item.courseId)),
    ];

    if (courseIds.length === 0) {
      return res.status(200).json({
        message: "No enrolled courses found",
        examinations: [],
      });
    }

    const examinations = await prisma.examination.findMany({
      where: {
        courseId: {
          in: courseIds,
        },
        status: "PUBLISHED",
      },
      include: {
        course: {
          select: {
            id: true,
            title: true,
          },
        },

        registrations: {
          where: {
            userId,
          },
          select: {
            id: true,
            status: true,
            paymentStatus: true,
          },
        },

        attempts: {
          where: {
            userId,
          },
          orderBy: {
            attemptNumber: "desc",
          },
          take: 1,
          include: {
            result: {
              include: {
                certificate: true,
              },
            },
          },
        },
      },
      orderBy: {
        startTime: "asc",
      },
    });

    return res.status(200).json({
      message: "Examinations retrieved successfully",
      totalExaminations: examinations.length,
      examinations,
    });
  } catch (error) {
    console.error("Learner examinations error:", error);

    return res.status(500).json({
      message: "Unable to retrieve examinations",
    });
  }
});

// REGISTER FOR EXAMINATION
router.post("/:examinationId/register", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { examinationId } = req.params;

    const examination = await prisma.examination.findFirst({
      where: {
        id: examinationId,
        status: "PUBLISHED",
        course: {
          is: {
            organisationId: null,
            status: "PUBLISHED",
          },
        },
      },
      select: {
        id: true,
        courseId: true,
        status: true,
        examFee: true,
        startTime: true,
        endTime: true,
      },
    });

    if (!examination || !examination.courseId) {
      return res.status(404).json({
        message: "Published independent examination not found",
      });
    }

    const now = new Date();

    if (examination.startTime && now >= examination.startTime) {
      return res.status(400).json({
        message: "Registration is closed because the examination has started",
      });
    }

    if (examination.endTime && now >= examination.endTime) {
      return res.status(400).json({
        message: "This examination has ended",
      });
    }

    const enrolment = await prisma.enrolment.findFirst({
      where: {
        userId,
        courseId: examination.courseId,
        status: {
          in: ["ACTIVE", "COMPLETED"],
        },
      },
    });

    if (!enrolment) {
      return res.status(403).json({
        message: "You are not enrolled in this course",
      });
    }

    const existingRegistration =
      await prisma.examinationRegistration.findUnique({
        where: {
          examinationId_userId: {
            examinationId,
            userId,
          },
        },
      });

    if (existingRegistration) {
      return res.status(409).json({
        message: "You are already registered for this examination",
        registration: existingRegistration,
      });
    }

    const fee = Number(examination.examFee || 0);

    if (fee > 0) {
      return res.status(400).json({
        message: "This examination requires payment. Complete payment before registration.",
      });
    }

    const registration =
      await prisma.examinationRegistration.create({
        data: {
          examinationId,
          userId,
          enrolmentId: enrolment.id,
          status: "REGISTERED",
          paymentStatus: "SUCCESS",
          amountPaid: 0,
        },
      });

    return res.status(201).json({
      message: "Examination registration successful",
      registration,
    });
  } catch (error) {
    console.error("Examination registration error:", error);

    return res.status(500).json({
      message: "Unable to register for examination",
    });
  }
});

// START EXAMINATION
router.post(
  "/:examinationId/start",
  startLearnerExamination
);

// SAVE ANSWER
router.post(
  "/attempts/:attemptId/answers",
  saveLearnerExaminationAnswer
);

// SUBMIT EXAMINATION
router.post(
  "/attempts/:attemptId/submit",
  submitLearnerExamination
);

module.exports = router;
