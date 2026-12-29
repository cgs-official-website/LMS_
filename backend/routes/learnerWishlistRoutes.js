
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRoles("LEARNER"));

// GET - View learner wishlist
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const wishlist = await prisma.learnerWishlist.findMany({
      where: { userId },
      include: {
        course: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.status(200).json({
      message: "Wishlist fetched successfully",
      wishlist,
    });
  } catch (error) {
    console.error("Wishlist fetch error:", error);

    res.status(500).json({
      message: "Unable to fetch wishlist",
    });
  }
});

// POST - Add independent published course
router.post("/:courseId", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { courseId } = req.params;

    const course = await prisma.course.findFirst({
      where: {
        id: courseId,
        status: "PUBLISHED",
        organisationId: null,
      },
    });

    if (!course) {
      return res.status(404).json({
        message: "Published independent course not found",
      });
    }

    const existing = await prisma.learnerWishlist.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
    });

    if (existing) {
      return res.status(409).json({
        message: "Course already exists in wishlist",
      });
    }

    const wishlistItem = await prisma.learnerWishlist.create({
      data: {
        userId,
        courseId,
      },
    });

    res.status(201).json({
      message: "Course added to wishlist successfully",
      wishlistItem,
    });
  } catch (error) {
    console.error("Wishlist add error:", error);

    res.status(500).json({
      message: "Unable to add course to wishlist",
    });
  }
});

// DELETE - Remove own wishlist item
router.delete("/:courseId", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { courseId } = req.params;

    const deleted = await prisma.learnerWishlist.deleteMany({
      where: {
        userId,
        courseId,
      },
    });

    if (deleted.count === 0) {
      return res.status(404).json({
        message: "Course not found in wishlist",
      });
    }

    res.status(200).json({
      message: "Course removed from wishlist successfully",
    });
  } catch (error) {
    console.error("Wishlist remove error:", error);

    res.status(500).json({
      message: "Unable to remove course from wishlist",
    });
  }
});

module.exports = router;
