
const prisma = require("../prisma");

// Get subjects assigned to the logged-in student's class
const getStudentFeedback = async (req, res) => {
  try {
    const userId = req.user.userId;

    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        id: true,
        classId: true,
        class: {
          select: {
            classSubjects: {
              where: {
                subject: {
                  isActive: true,
                },
              },
              select: {
                subject: {
                  select: {
                    id: true,
                    name: true,
                    code: true,
                    description: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!studentRecord) {
      return res.status(404).json({
        message: "Active student record not found.",
      });
    }

    if (!studentRecord.class) {
      return res.json({
        subjects: [],
        message: "No class has been assigned to your student profile.",
      });
    }

    const subjects = studentRecord.class.classSubjects.map(
      (item) => item.subject
    );

    const subjectIds = subjects.map((subject) => subject.id);

    const feedbackRecords = subjectIds.length
      ? await prisma.studentSubjectFeedback.findMany({
          where: {
            studentId: userId,
            subjectId: {
              in: subjectIds,
            },
          },
        })
      : [];

    const feedbackMap = new Map(
      feedbackRecords.map((feedback) => [
        feedback.subjectId,
        feedback,
      ])
    );

    const result = subjects.map((subject) => ({
      ...subject,
      feedback: feedbackMap.get(subject.id) || null,
    }));

    return res.json({
      subjects: result,
    });
  } catch (error) {
    console.error("Get student feedback error:", error);

    return res.status(500).json({
      message: "Unable to load subject feedback.",
    });
  }
};

// Submit feedback for an assigned subject
const submitStudentFeedback = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { subjectId, rating, comment } = req.body;

    if (!subjectId) {
      return res.status(400).json({
        message: "Subject ID is required.",
      });
    }

    if (
      !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 ||
      Number(rating) > 5
    ) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5.",
      });
    }

    if (
      comment !== undefined &&
      comment !== null &&
      typeof comment !== "string"
    ) {
      return res.status(400).json({
        message: "Comment must be text.",
      });
    }

    const cleanComment = comment?.trim() || null;

    if (cleanComment && cleanComment.length > 2000) {
      return res.status(400).json({
        message: "Comment cannot exceed 2000 characters.",
      });
    }

    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        class: {
          select: {
            classSubjects: {
              where: {
                subjectId,
                subject: {
                  isActive: true,
                },
              },
              select: {
                subjectId: true,
              },
            },
          },
        },
      },
    });

    if (!studentRecord) {
      return res.status(404).json({
        message: "Active student record not found.",
      });
    }

    const isAssignedSubject =
      studentRecord.class?.classSubjects.length > 0;

    if (!isAssignedSubject) {
      return res.status(403).json({
        message: "This subject is not assigned to your class.",
      });
    }

    const existingFeedback =
      await prisma.studentSubjectFeedback.findUnique({
        where: {
          studentId_subjectId: {
            studentId: userId,
            subjectId,
          },
        },
      });

    if (existingFeedback) {
      return res.status(409).json({
        message: "You have already submitted feedback for this subject.",
      });
    }

    const feedback = await prisma.studentSubjectFeedback.create({
      data: {
        studentId: userId,
        subjectId,
        rating: Number(rating),
        comment: cleanComment,
      },
    });

    return res.status(201).json({
      message: "Feedback submitted successfully.",
      feedback,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "You have already submitted feedback for this subject.",
      });
    }

    console.error("Submit student feedback error:", error);

    return res.status(500).json({
      message: "Unable to submit feedback.",
    });
  }
};

module.exports = {
  getStudentFeedback,
  submitStudentFeedback,
};
