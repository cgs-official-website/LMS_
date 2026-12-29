
const express = require("express");
const router = express.Router();

const {authenticateToken} = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const prisma = require("../prisma");

// GET /api/learner-courses
// Browse published courses available to independent learners
router.get(
  "/",
  authenticateToken,
  authorizeRoles("LEARNER"),
  async (req, res) => {
    try {
      const {
        search,
        category,
        level,
        accessType,
        page = "1",
        limit = "12",
      } = req.query;

      const currentPage = Math.max(1, parseInt(page, 10) || 1);
      const pageSize = Math.min(
        50,
        Math.max(1, parseInt(limit, 10) || 12)
      );

      const where = {
        status: "PUBLISHED",
        organisationId: null,
      };

      if (search && search.trim()) {
        where.title = {
          contains: search.trim(),
          mode: "insensitive",
        };
      }

      if (category && category.trim()) {
        where.courseCategory = {
          slug: category.trim(),
          isActive: true,
        };
      }

      if (level && ["BEGINNER", "INTERMEDIATE", "ADVANCED"].includes(level)) {
        where.level = level;
      }

      if (accessType && ["FREE", "PAID"].includes(accessType)) {
        where.accessType = accessType;
      }

      const [courses, totalCourses, categories] = await Promise.all([
        prisma.course.findMany({
          where,
          skip: (currentPage - 1) * pageSize,
          take: pageSize,
          orderBy: {
            createdAt: "desc",
          },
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
                id: true,
                name: true,
                slug: true,
              },
            },
            instructors: {
              select: {
                instructor: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
            packages: {
              where: {
                isActive: true,
              },
              select: {
                id: true,
                name: true,
                description: true,
                price: true,
                durationDays: true,
              },
              orderBy: {
                price: "asc",
              },
            },
          },
        }),

        prisma.course.count({ where }),

        prisma.courseCategory.findMany({
          where: {
            isActive: true,
            courses: {
              some: {
                status: "PUBLISHED",
                organisationId: null,
              },
            },
          },
          select: {
            id: true,
            name: true,
            slug: true,
          },
          orderBy: {
            name: "asc",
          },
        }),
      ]);

      const formattedCourses = courses.map((course) => {
        const { courseCategory, ...courseData } = course;
        return {
          ...courseData,
          category: courseCategory,
          packages: course.packages.map((pkg) => ({
            ...pkg,
            price: Number(pkg.price),
          })),
          instructorNames: course.instructors.map(
            (item) => item.instructor.name
          ),
        };
      });

      return res.status(200).json({
        message: "Courses retrieved successfully",
        courses: formattedCourses,
        categories,
        pagination: {
          currentPage,
          pageSize,
          totalCourses,
          totalPages: Math.ceil(totalCourses / pageSize),
        },
      });
    } catch (error) {
      console.error("Learner course catalogue error:", error);

      return res.status(500).json({
        message: "Unable to retrieve courses",
      });
    }
  }
);

// GET /api/learner-courses/:courseId
// Get details of one published independent course

router.get(
  "/:courseId",
  authenticateToken,
  authorizeRoles("LEARNER"),
  async (req, res) => {
    try {
      const { courseId } = req.params;

      const course = await prisma.course.findFirst({
        where: {
          id: courseId,
          status: "PUBLISHED",
          organisationId: null,
        },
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
              id: true,
              name: true,
              slug: true,
            },
          },

          instructors: {
            select: {
              instructor: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },

          packages: {
            where: {
              isActive: true,
            },
            select: {
              id: true,
              name: true,
              description: true,
              price: true,
              durationDays: true,
            },
            orderBy: {
              price: "asc",
            },
          },
        },
      });

      if (!course) {
        return res.status(404).json({
          message: "Course not found or unavailable",
        });
      }

      const { courseCategory, ...courseData } = course;

      return res.status(200).json({
        message: "Course details retrieved successfully",
        course: {
          ...courseData,
          category: courseCategory,
          packages: course.packages.map((pkg) => ({
            ...pkg,
            price: Number(pkg.price),
          })),
          instructorNames: course.instructors.map(
            (item) => item.instructor.name
          ),
        },
      });
    } catch (error) {
      console.error("Learner course details error:", error);

      return res.status(500).json({
        message: "Unable to retrieve course details",
      });
    }
  }
);


module.exports = router;
