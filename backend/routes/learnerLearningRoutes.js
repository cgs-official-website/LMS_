
const express = require("express");
const router = express.Router();

const {authenticateToken} = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const prisma = require("../prisma");

// ==========================================
// GET: Open an enrolled course for learning
// GET /api/learner-learning/:courseId
// ==========================================

router.get(
  "/:courseId",
  authenticateToken,
  authorizeRoles("LEARNER"),
  async (req, res) => {
    try {
      const { courseId } = req.params;
      const userId = req.user.userId;

      const enrolment = await prisma.enrolment.findFirst({
        where: {
          userId,
          courseId,
          status: {
  in: ["ACTIVE", "COMPLETED"],
},
        },
        include: {
          course: {
            select: {
              id: true,
              title: true,
              description: true,
              thumbnailUrl: true,
              lessons: {
                where: {
                  isPublished: true,
                },
                orderBy: {
                  order: "asc",
                },
                include: {
                  materials: true,
                  progress: {
                    where: {
                      enrolment: {
                        userId,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!enrolment) {
        return res.status(403).json({
          message: "You are not enrolled in this course or your enrolment is not active.",
        });
      }

      const lessons = enrolment.course.lessons.map((lesson) => {
        const progress = lesson.progress[0] || null;

        return {
          id: lesson.id,
          title: lesson.title,
          description: lesson.description,
          content: lesson.content,
          order: lesson.order,
          durationMinutes: lesson.durationMinutes,
          materials: lesson.materials,
          isCompleted: progress?.isCompleted || false,
          completedAt: progress?.completedAt || null,
          lastPositionSeconds: progress?.lastPositionSeconds || 0,
        };
      });

      const totalLessons = lessons.length;
      const completedLessons = lessons.filter(
        (lesson) => lesson.isCompleted
      ).length;

      const completionPercentage =
        totalLessons > 0
          ? Math.round((completedLessons / totalLessons) * 100)
          : 0;

      return res.status(200).json({
        message: "Learning content retrieved successfully.",
        course: {
          id: enrolment.course.id,
          title: enrolment.course.title,
          description: enrolment.course.description,
          thumbnailUrl: enrolment.course.thumbnailUrl,
        },
        enrolment: {
          id: enrolment.id,
          status: enrolment.status,
          enrolledAt: enrolment.enrolledAt,
        },
        lessons,
        progress: {
          totalLessons,
          completedLessons,
          completionPercentage,
        },
      });
    } catch (error) {
      console.error("Learner learning API error:", error);

      return res.status(500).json({
        message: "Unable to retrieve learning content.",
      });
    }
  }
);

// ==========================================
// PATCH: Update lesson progress
// PATCH /api/learner-learning/:courseId/lessons/:lessonId
// ==========================================

router.patch(
  "/:courseId/lessons/:lessonId",
  authenticateToken,
  authorizeRoles("LEARNER"),
  async (req, res) => {
    try {
      const { courseId, lessonId } = req.params;
      const userId = req.user.userId;
      const { isCompleted, lastPositionSeconds } = req.body;

      if (
        isCompleted !== undefined &&
        typeof isCompleted !== "boolean"
      ) {
        return res.status(400).json({
          message: "isCompleted must be true or false.",
        });
      }

      if (
        lastPositionSeconds !== undefined &&
        (!Number.isInteger(lastPositionSeconds) ||
          lastPositionSeconds < 0)
      ) {
        return res.status(400).json({
          message: "Invalid lesson position.",
        });
      }

      if (
        isCompleted === undefined &&
        lastPositionSeconds === undefined
      ) {
        return res.status(400).json({
          message: "Provide lesson progress to update.",
        });
      }

      const enrolment = await prisma.enrolment.findFirst({
        where: {
          userId,
          courseId,
          status: "ACTIVE",
        },
      });

      if (!enrolment) {
        return res.status(403).json({
          message: "Active course enrolment is required.",
        });
      }

      const lesson = await prisma.courseLesson.findFirst({
        where: {
          id: lessonId,
          courseId,
          isPublished: true,
        },
        select: {
          id: true,
        },
      });

      if (!lesson) {
        return res.status(404).json({
          message: "Lesson not found or unavailable.",
        });
      }

      const updateData = {};

      if (isCompleted !== undefined) {
        updateData.isCompleted = isCompleted;
        updateData.completedAt = isCompleted ? new Date() : null;
      }

      if (lastPositionSeconds !== undefined) {
        updateData.lastPositionSeconds = lastPositionSeconds;
      }

      const result = await prisma.$transaction(async (tx) => {
        const progress = await tx.learningProgress.upsert({
          where: {
            enrolmentId_lessonId: {
              enrolmentId: enrolment.id,
              lessonId,
            },
          },
          update: updateData,
          create: {
            enrolmentId: enrolment.id,
            lessonId,
            isCompleted: isCompleted ?? false,
            completedAt: isCompleted ? new Date() : null,
            lastPositionSeconds: lastPositionSeconds ?? 0,
          },
        });

        const publishedLessons = await tx.courseLesson.findMany({
          where: {
            courseId,
            isPublished: true,
          },
          select: {
            id: true,
          },
        });

        const completedCount = await tx.learningProgress.count({
          where: {
            enrolmentId: enrolment.id,
            isCompleted: true,
            lessonId: {
              in: publishedLessons.map((item) => item.id),
            },
          },
        });

        const allCompleted =
          publishedLessons.length > 0 &&
          completedCount === publishedLessons.length;

        await tx.enrolment.update({
          where: {
            id: enrolment.id,
          },
          data: {
            status: allCompleted ? "COMPLETED" : "ACTIVE",
          },
        });

        return {
          progress,
          totalLessons: publishedLessons.length,
          completedLessons: completedCount,
          completionPercentage:
            publishedLessons.length > 0
              ? Math.round(
                  (completedCount / publishedLessons.length) * 100
                )
              : 0,
        };
      });

      return res.status(200).json({
        message: "Lesson progress updated successfully.",
        ...result,
      });
    } catch (error) {
      console.error("Lesson progress update error:", error);

      return res.status(500).json({
        message: "Unable to update lesson progress.",
      });
    }
  }
);

module.exports = router;
