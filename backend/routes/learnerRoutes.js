
const express = require("express");
const router = express.Router();

const { authenticateToken } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const prisma = require("../prisma");

// GET Learner Dashboard
router.get(
  "/dashboard",
  authenticateToken,
  authorizeRoles("LEARNER"),
  async (req, res) => {
    try {
      const userId = req.user.userId;

      const [user, enrolments, certificateCount] =
        await Promise.all([
          prisma.user.findUnique({
            where: { id: userId },
            select: {
              id: true,
              name: true,
              email: true,
            },
          }),

          prisma.enrolment.findMany({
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
                select: {
                  id: true,
                  title: true,
                  slug: true,
                  level: true,
                  thumbnailUrl: true,
                  courseCategory: {
                    select: {
                      name: true,
                    },
                  },
                  lessons: {
                    where: {
                      isPublished: true,
                    },
                    select: {
                      id: true,
                    },
                  },
                  instructors: {
                    include: {
                      instructor: {
                        select: {
                          name: true,
                        },
                      },
                    },
                  },
                },
              },
              progress: {
                where: {
                  isCompleted: true,
                  lesson: {
                    is: {
                      isPublished: true,
                    },
                  },
                },
                select: {
                  lessonId: true,
                },
              },
            },
          }),

          prisma.certificate.count({
            where: {
              userId,
              organisationId: null,
              status: "ACTIVE",
              OR: [
                {
                  courseId: {
                    not: null,
                  },
                  course: {
                    is: {
                      organisationId: null,
                    },
                  },
                },
                {
                  examinationId: {
                    not: null,
                  },
                  examination: {
                    is: {
                      course: {
                        is: {
                          organisationId: null,
                        },
                      },
                    },
                  },
                },
              ],
            },
          }),
        ]);

      if (!user) {
        return res.status(404).json({
          message: "Learner account not found.",
        });
      }

      const courses = enrolments.map((enrolment) => {
        const totalLessons = enrolment.course.lessons.length;
        const completedLessons = enrolment.progress.length;

        const progress =
          totalLessons > 0
            ? Math.round(
                (completedLessons / totalLessons) * 100
              )
            : 0;

        const instructor =
          enrolment.course.instructors.find(
            (item) => item.isPrimary
          ) || enrolment.course.instructors[0];

        return {
          id: enrolment.course.id,
          enrolmentId: enrolment.id,
          title: enrolment.course.title,
          slug: enrolment.course.slug,
          category: enrolment.course.courseCategory?.name || "General",
          level: enrolment.course.level,
          thumbnailUrl: enrolment.course.thumbnailUrl,
          instructorName:
            instructor?.instructor?.name || "Not assigned",
          progress,
          totalLessons,
          completedLessons,
          status: enrolment.status,
        };
      });

      const completedCourses = enrolments.filter(
        (item) => item.status === "COMPLETED"
      ).length;

      const inProgressCourses = courses.filter(
        (course) =>
          course.status === "ACTIVE" &&
          course.progress < 100
      ).length;

      return res.status(200).json({
        message: "Learner dashboard loaded successfully.",
        data: {
          id: user.id,
          name: user.name,
          email: user.email,
          courses,
          enrolledCourses: courses.length,
          completedCourses,
          inProgressCourses,
          certificates: certificateCount,
          activityMessage:
            courses.length > 0
              ? "Continue learning and complete your enrolled courses."
              : "Welcome to NEXORA! Explore courses and enrol to begin learning.",
        },
      });
    } catch (error) {
      console.error("Learner dashboard error:", error);

      return res.status(500).json({
        message: "Unable to load learner dashboard.",
      });
    }
  }
);

module.exports = router;
