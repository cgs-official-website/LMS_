
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRoles("LEARNER"));

// Check independent published course
const checkCourse = async (courseId) => {
  return prisma.course.findFirst({
    where: {
      id: courseId,
      organisationId: null,
      status: "PUBLISHED",
    },
    select: { id: true },
  });
};

// GET course reviews
router.get("/:courseId", async (req, res) => {
  try {
    const { courseId } = req.params;

    const course = await checkCourse(courseId);

    if (!course) {
      return res.status(404).json({
        message: "Published independent course not found",
      });
    }

    const reviews = await prisma.courseReview.findMany({
      where: { courseId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const ratingData = await prisma.courseReview.aggregate({
      where: { courseId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    return res.json({
      success: true,
      reviews,
      averageRating: ratingData._avg.rating || 0,
      totalReviews: ratingData._count.rating,
    });
  } catch (error) {
    console.error("Get course reviews error:", error);
    return res.status(500).json({
      message: "Failed to fetch reviews",
    });
  }
});

// POST course review
router.post("/:courseId", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { courseId } = req.params;
    const { rating, title, comment } = req.body;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5",
      });
    }

    if (
      (title !== undefined && title !== null &&
        (typeof title !== "string" || title.trim().length > 150)) ||
      (comment !== undefined && comment !== null &&
        (typeof comment !== "string" || comment.trim().length > 3000))
    ) {
      return res.status(400).json({
        message: "Invalid review title or comment length",
      });
    }

    const course = await checkCourse(courseId);

    if (!course) {
      return res.status(404).json({
        message: "Published independent course not found",
      });
    }

    const enrolment = await prisma.enrolment.findFirst({
      where: {
        userId,
        courseId,
        status: { in: ["ACTIVE", "COMPLETED"] },
      },
    });

    if (!enrolment) {
      return res.status(403).json({
        message: "You must be enrolled in this course to submit a review",
      });
    }

    const existingReview = await prisma.courseReview.findUnique({
      where: {
        userId_courseId: { userId, courseId },
      },
    });

    if (existingReview) {
      return res.status(409).json({
        message: "You have already reviewed this course",
      });
    }

    const review = await prisma.courseReview.create({
      data: {
        userId,
        courseId,
        rating,
        title: title?.trim() || null,
        comment: comment?.trim() || null,
      },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      review,
    });
  } catch (error) {
    console.error("Create course review error:", error);
    return res.status(500).json({
      message: "Failed to submit review",
    });
  }
});

// PUT update own review
router.put("/:reviewId", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { reviewId } = req.params;
    const { rating, title, comment } = req.body;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5",
      });
    }

    if (
      (title !== undefined && title !== null &&
        (typeof title !== "string" || title.trim().length > 150)) ||
      (comment !== undefined && comment !== null &&
        (typeof comment !== "string" || comment.trim().length > 3000))
    ) {
      return res.status(400).json({
        message: "Invalid review title or comment length",
      });
    }

    const existingReview = await prisma.courseReview.findFirst({
      where: {
        id: reviewId,
        userId,
        course: {
          is: {
            organisationId: null,
            status: "PUBLISHED",
          },
        },
      },
    });

    if (!existingReview) {
      return res.status(404).json({
        message: "Review not found",
      });
    }

    const review = await prisma.courseReview.update({
      where: { id: reviewId },
      data: {
        rating,
        title: title?.trim() || null,
        comment: comment?.trim() || null,
      },
    });

    return res.json({
      success: true,
      message: "Review updated successfully",
      review,
    });
  } catch (error) {
    console.error("Update course review error:", error);
    return res.status(500).json({
      message: "Failed to update review",
    });
  }
});

// DELETE own review
router.delete("/:reviewId", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { reviewId } = req.params;

    const existingReview = await prisma.courseReview.findFirst({
      where: {
        id: reviewId,
        userId,
        course: {
          is: {
            organisationId: null,
            status: "PUBLISHED",
          },
        },
      },
    });

    if (!existingReview) {
      return res.status(404).json({
        message: "Review not found",
      });
    }

    await prisma.courseReview.delete({
      where: { id: reviewId },
    });

    return res.json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    console.error("Delete course review error:", error);
    return res.status(500).json({
      message: "Failed to delete review",
    });
  }
});

module.exports = router;
