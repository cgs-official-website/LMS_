
const prisma = require("../prisma");

// GET Student Assignments
const getStudentAssignments = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Find the logged-in student's active institutional record
    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        organisationId: true,
        classId: true,
      },
    });

    if (!studentRecord) {
      return res.status(404).json({
        message: "No active student record found.",
      });
    }

    if (!studentRecord.classId) {
      return res.status(200).json({
        message: "No class assigned to this student.",
        assignments: [],
      });
    }

    // Fetch published assignments for the student's class
    const assignments = await prisma.assignment.findMany({
      where: {
        classId: studentRecord.classId,
        status: "PUBLISHED",
        class: {
          organisationId: studentRecord.organisationId,
        },
      },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
          },
        },
        createdBy: {
          select: {
            name: true,
          },
        },
        submissions: {
          where: {
            userId,
          },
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
      orderBy: [
        {
          dueDate: "asc",
        },
        {
          createdAt: "desc",
        },
      ],
    });

    const formattedAssignments = assignments.map((assignment) => {
      const submission = assignment.submissions[0] || null;

      let studentStatus = "PENDING";

      if (submission) {
        studentStatus = submission.status;
      } else if (
        assignment.dueDate &&
        new Date(assignment.dueDate) < new Date()
      ) {
        studentStatus = "OVERDUE";
      }

      return {
        id: assignment.id,
        title: assignment.title,
        description: assignment.description,
        instructions: assignment.instructions,
        totalMarks: assignment.totalMarks,
        dueDate: assignment.dueDate,
        subject: assignment.subject,
        teacherName: assignment.createdBy.name,
        createdAt: assignment.createdAt,
        studentStatus,
        submission,
      };
    });

    return res.status(200).json({
      message: "Student assignments loaded successfully.",
      assignments: formattedAssignments,
    });
  } catch (error) {
    console.error("Student assignments error:", error);

    return res.status(500).json({
      message: "Unable to load student assignments.",
    });
  }
};
// POST Student Assignment Submission
const submitStudentAssignment = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { assignmentId } = req.params;
    const { content } = req.body;

    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        message: "Please enter your assignment answer.",
      });
    }

    if (content.trim().length > 10000) {
      return res.status(400).json({
        message: "Assignment answer cannot exceed 10000 characters.",
      });
    }

    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        organisationId: true,
        classId: true,
      },
    });

    if (!studentRecord || !studentRecord.classId) {
      return res.status(403).json({
        message: "Active student class record not found.",
      });
    }

    const assignment = await prisma.assignment.findFirst({
      where: {
        id: assignmentId,
        classId: studentRecord.classId,
        status: "PUBLISHED",
        class: {
          organisationId: studentRecord.organisationId,
        },
      },
      select: {
        id: true,
        dueDate: true,
      },
    });

    if (!assignment) {
      return res.status(404).json({
        message: "Assignment not found or unavailable.",
      });
    }

    if (assignment.dueDate && new Date() > assignment.dueDate) {
      return res.status(400).json({
        message: "Assignment submission deadline has passed.",
      });
    }

    const existingSubmission =
      await prisma.assignmentSubmission.findUnique({
        where: {
          assignmentId_userId: {
            assignmentId,
            userId,
          },
        },
      });

    if (
      existingSubmission &&
      existingSubmission.status !== "RESUBMIT_REQUIRED"
    ) {
      return res.status(400).json({
        message:
          "You have already submitted this assignment or it has been graded.",
      });
    }

    let submission;

    if (existingSubmission) {
      submission = await prisma.assignmentSubmission.update({
        where: {
          id: existingSubmission.id,
        },
        data: {
          content: content.trim(),
          status: "SUBMITTED",
        },
      });
    } else {
      submission = await prisma.assignmentSubmission.create({
        data: {
          assignmentId,
          userId,
          content: content.trim(),
          status: "SUBMITTED",
        },
      });
    }

    return res.status(201).json({
      message: "Assignment submitted successfully.",
      submission,
    });
  } catch (error) {
    console.error("Assignment submission error:", error);

    return res.status(500).json({
      message: "Unable to submit assignment.",
    });
  }
};
module.exports = {
  getStudentAssignments,
  submitStudentAssignment,
};
