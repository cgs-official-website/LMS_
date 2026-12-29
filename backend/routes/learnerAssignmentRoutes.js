
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRoles("LEARNER"));

// GET learner assignments
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const enrolments = await prisma.enrolment.findMany({
      where: {
        userId,
        status: { in: ["ACTIVE", "COMPLETED"] },
        course: {
          is: {
            organisationId: null,
            status: "PUBLISHED",
          },
        },
      },
      select: { courseId: true },
    });

    const courseIds = enrolments.map((item) => item.courseId);

    if (courseIds.length === 0) {
      return res.status(200).json({
        message: "No enrolled courses found",
        assignments: [],
      });
    }

    const assignments = await prisma.assignment.findMany({
      where: {
        courseId: { in: courseIds },
        status: "PUBLISHED",
      },
      include: {
        course: {
          select: {
            id: true,
            title: true,
          },
        },
        submissions: {
          where: { userId },
          select: {
            id: true,
            content: true,
            fileUrl: true,
            status: true,
            marks: true,
            feedback: true,
            submittedAt: true,
            gradedAt: true,
          },
        },
      },
      orderBy: { dueDate: "asc" },
    });

    return res.status(200).json({
      message: "Assignments retrieved successfully",
      totalAssignments: assignments.length,
      assignments,
    });
  } catch (error) {
    console.error("Learner assignments error:", error);
    return res.status(500).json({
      message: "Unable to retrieve assignments",
    });
  }
});

// SUBMIT learner assignment
router.post("/:assignmentId/submit", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { assignmentId } = req.params;
    const { content, fileUrl } = req.body;

    if (
      (!content || typeof content !== "string" || !content.trim()) &&
      (!fileUrl || typeof fileUrl !== "string" || !fileUrl.trim())
    ) {
      return res.status(400).json({
        message: "Please provide an answer or a file URL",
      });
    }

    if (content && (typeof content !== "string" || content.length > 10000)) {
      return res.status(400).json({
        message: "Answer must not exceed 10000 characters",
      });
    }

    if (fileUrl && (typeof fileUrl !== "string" || fileUrl.length > 2000)) {
      return res.status(400).json({
        message: "Invalid file URL",
      });
    }

    const assignment = await prisma.assignment.findFirst({
      where: {
        id: assignmentId,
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
        dueDate: true,
        status: true,
      },
    });

    if (!assignment || !assignment.courseId) {
      return res.status(404).json({
        message: "Published course assignment not found",
      });
    }

    const enrolment = await prisma.enrolment.findFirst({
      where: {
        userId,
        courseId: assignment.courseId,
        status: { in: ["ACTIVE", "COMPLETED"] },
      },
    });

    if (!enrolment) {
      return res.status(403).json({
        message: "You are not enrolled in this course",
      });
    }

    if (
      assignment.dueDate &&
      new Date() > new Date(assignment.dueDate)
    ) {
      return res.status(403).json({
        message: "Assignment submission deadline has passed",
      });
    }

    const existingSubmission = await prisma.assignmentSubmission.findUnique({
      where: {
        assignmentId_userId: {
          assignmentId,
          userId,
        },
      },
    });

    if (existingSubmission) {
      if (existingSubmission.status === "GRADED") {
        return res.status(403).json({
          message: "This assignment has already been graded",
        });
      }

      if (existingSubmission.status !== "RESUBMIT_REQUIRED") {
        return res.status(409).json({
          message: "You have already submitted this assignment",
        });
      }
    }

    const submissionData = {
      content: content?.trim() || null,
      fileUrl: fileUrl?.trim() || null,
      submittedAt: new Date(),
      status: "SUBMITTED",
    };

    const submission = await prisma.assignmentSubmission.upsert({
      where: {
        assignmentId_userId: {
          assignmentId,
          userId,
        },
      },
      update: {
        ...submissionData,
        marks: null,
        feedback: null,
        gradedAt: null,
      },
      create: {
        assignmentId,
        userId,
        ...submissionData,
      },
    });

    return res.status(200).json({
      message: "Assignment submitted successfully",
      submission,
    });
  } catch (error) {
    console.error("Assignment submission error:", error);
    return res.status(500).json({
      message: "Unable to submit assignment",
    });
  }
});

module.exports = router;
