
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRoles("LEARNER"));

// GET learner courses to continue learning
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
      include: {
        course: {
          include: {
            lessons: {
              where: {
                isPublished: true,
              },
              orderBy: {
                order: "asc",
              },
              select: {
                id: true,
                title: true,
                order: true,
              },
            },
          },
        },
      },
      orderBy: {
        enrolledAt: "desc",
      },
    });

    const result = await Promise.all(
      enrolments.map(async (enrolment) => {
        const lessons = enrolment.course.lessons;

        const progressRecords = await prisma.learningProgress.findMany({
          where: {
            enrolmentId: enrolment.id,
            lessonId: {
              in: lessons.map((lesson) => lesson.id),
            },
          },
        });

        const completedLessonIds = new Set(
          progressRecords
            .filter((item) => item.isCompleted)
            .map((item) => item.lessonId)
        );

        const completedLessons = completedLessonIds.size;
        const totalLessons = lessons.length;

        const completionPercentage =
          totalLessons > 0
            ? Math.round((completedLessons / totalLessons) * 100)
            : 0;

        const lastProgress = progressRecords
          .filter((item) => !item.isCompleted)
          .sort(
            (a, b) =>
              new Date(b.updatedAt) - new Date(a.updatedAt)
          )[0];

        const nextLesson =
          (lastProgress &&
            lessons.find(
              (lesson) => lesson.id === lastProgress.lessonId
            )) ||
          lessons.find(
            (lesson) => !completedLessonIds.has(lesson.id)
          ) ||
          null;

        return {
          enrolmentId: enrolment.id,
          courseId: enrolment.course.id,
          title: enrolment.course.title,
          description: enrolment.course.description,
          thumbnailUrl: enrolment.course.thumbnailUrl,
          enrolmentStatus: enrolment.status,
          totalLessons,
          completedLessons,
          completionPercentage,
          lastLessonId: nextLesson?.id || null,
          lastLessonTitle: nextLesson?.title || "Course completed",
          lastPositionSeconds: lastProgress?.lastPositionSeconds || 0,
        };
      })
    );

    return res.status(200).json({
      message: "Continue learning courses fetched successfully.",
      courses: result,
    });
  } catch (error) {
    console.error("Continue learning error:", error);

    return res.status(500).json({
      message: "Unable to fetch continue learning courses.",
    });
  }
});

module.exports = router;
