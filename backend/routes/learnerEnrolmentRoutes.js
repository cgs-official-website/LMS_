
const express = require("express");
const router = express.Router();

const {authenticateToken} = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const prisma = require("../prisma");

// ==========================================
// POST: Enrol in a free independent course
// ==========================================

router.post(
  "/:courseId",
  authenticateToken,
  authorizeRoles("LEARNER"),
  async (req, res) => {
    try {
      const { courseId } = req.params;
      const userId = req.user.userId;

      const course = await prisma.course.findFirst({
        where: {
          id: courseId,
          status: "PUBLISHED",
          organisationId: null,
        },
        select: {
          id: true,
          title: true,
          accessType: true,
        },
      });

      if (!course) {
        return res.status(404).json({
          message: "Course not found or unavailable.",
        });
      }

      if (course.accessType !== "FREE") {
        return res.status(400).json({
          message: "This is a paid course. Please select a package.",
        });
      }

      const existingEnrolment = await prisma.enrolment.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId,
          },
        },
      });

      if (existingEnrolment) {
        if (existingEnrolment.status === "ACTIVE") {
          return res.status(409).json({
            message: "You are already enrolled in this course.",
            enrolment: existingEnrolment,
          });
        }

        return res.status(409).json({
          message: "You already have an enrolment record for this course. Please contact support.",
        });
      }

      const enrolment = await prisma.enrolment.create({
        data: {
          userId,
          courseId,
          status: "ACTIVE",
        },
        include: {
          course: {
            select: {
              id: true,
              title: true,
              slug: true,
            },
          },
        },
      });

      return res.status(201).json({
        message: "Successfully enrolled in the free course.",
        enrolment,
      });

    } catch (error) {
      console.error("Free course enrolment error:", error);

      if (error.code === "P2002") {
        return res.status(409).json({
          message: "You are already enrolled in this course.",
        });
      }

      return res.status(500).json({
        message: "Unable to enrol in this course.",
      });
    }
  }
);

// ==========================================
// GET: Retrieve learner's enrolled courses
// ==========================================

router.get(
  "/",
  authenticateToken,
  authorizeRoles("LEARNER"),
  async (req, res) => {
    try {
      const userId = req.user.userId;

      const enrolments = await prisma.enrolment.findMany({
        where: {
          userId,
        },
        include: {
          course: {
            select: {
              id: true,
              title: true,
              slug: true,
              description: true,
              level: true,
              accessType: true,
              thumbnailUrl: true,
              courseCategory: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          enrolledAt: "desc",
        },
      });

      const formattedEnrolments = enrolments.map((enrolment) => {
        const { courseCategory, ...course } = enrolment.course;
        return {
          ...enrolment,
          course: { ...course, category: courseCategory },
        };
      });

      return res.status(200).json({
        message: "My learning courses retrieved successfully.",
        totalCourses: enrolments.length,
        enrolments: formattedEnrolments,
      });

    } catch (error) {
      console.error("My Learning API error:", error);

      return res.status(500).json({
        message: "Unable to retrieve your enrolled courses.",
      });
    }
  }
);

module.exports = router;
