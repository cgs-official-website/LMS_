
const express = require("express");
const router = express.Router();

const prisma = require("../prisma");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRoles("LEARNER"));

// Check learner enrolment in an independent published course
async function checkCourseAccess(userId, courseId) {
  return prisma.enrolment.findFirst({
    where: {
      userId,
      courseId,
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
  });
}

// Validate lesson belongs to course and is published
async function checkLesson(courseId, lessonId) {
  if (!lessonId) return true;

  const lesson = await prisma.courseLesson.findFirst({
    where: {
      id: lessonId,
      courseId,
      isPublished: true,
    },
    select: { id: true },
  });

  return Boolean(lesson);
}

// GET learner notes
router.get("/:courseId", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { courseId } = req.params;

    const enrolment = await checkCourseAccess(userId, courseId);

    if (!enrolment) {
      return res.status(403).json({
        message: "You are not enrolled in this independent course",
      });
    }

    const notes = await prisma.learnerNote.findMany({
      where: {
        userId,
        courseId,
      },
      orderBy: {
        updatedAt: "desc",
      },
    });

    return res.json({
      success: true,
      notes,
    });
  } catch (error) {
    console.error("Fetch learner notes error:", error);
    return res.status(500).json({
      message: "Unable to fetch notes",
    });
  }
});

// CREATE note
router.post("/:courseId", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { courseId } = req.params;
    const { lessonId, title, content } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 200 ||
      typeof content !== "string" ||
      !content.trim()
    ) {
      return res.status(400).json({
        message: "Valid note title and content are required",
      });
    }

    const enrolment = await checkCourseAccess(userId, courseId);

    if (!enrolment) {
      return res.status(403).json({
        message: "You are not enrolled in this independent course",
      });
    }

    if (!(await checkLesson(courseId, lessonId))) {
      return res.status(400).json({
        message: "Invalid lesson for this course",
      });
    }

    const note = await prisma.learnerNote.create({
      data: {
        userId,
        courseId,
        lessonId: lessonId || null,
        title: title.trim(),
        content: content.trim(),
      },
    });

    return res.status(201).json({
      success: true,
      message: "Note created successfully",
      note,
    });
  } catch (error) {
    console.error("Create learner note error:", error);
    return res.status(500).json({
      message: "Unable to create note",
    });
  }
});

// UPDATE own note
router.put("/:noteId", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { noteId } = req.params;
    const { title, content, lessonId } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 200 ||
      typeof content !== "string" ||
      !content.trim()
    ) {
      return res.status(400).json({
        message: "Valid note title and content are required",
      });
    }

    const existingNote = await prisma.learnerNote.findFirst({
      where: {
        id: noteId,
        userId,
      },
    });

    if (!existingNote) {
      return res.status(404).json({
        message: "Note not found",
      });
    }

    const enrolment = await checkCourseAccess(userId, existingNote.courseId);

    if (!enrolment) {
      return res.status(403).json({
        message: "Course access is not available",
      });
    }

    if (!(await checkLesson(existingNote.courseId, lessonId))) {
      return res.status(400).json({
        message: "Invalid lesson for this course",
      });
    }

    const note = await prisma.learnerNote.update({
      where: { id: noteId },
      data: {
        title: title.trim(),
        content: content.trim(),
        lessonId: lessonId || null,
      },
    });

    return res.json({
      success: true,
      message: "Note updated successfully",
      note,
    });
  } catch (error) {
    console.error("Update learner note error:", error);
    return res.status(500).json({
      message: "Unable to update note",
    });
  }
});

// DELETE own note
router.delete("/:noteId", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { noteId } = req.params;

    const existingNote = await prisma.learnerNote.findFirst({
      where: {
        id: noteId,
        userId,
      },
    });

    if (!existingNote) {
      return res.status(404).json({
        message: "Note not found",
      });
    }

    await prisma.learnerNote.delete({
      where: { id: noteId },
    });

    return res.json({
      success: true,
      message: "Note deleted successfully",
    });
  } catch (error) {
    console.error("Delete learner note error:", error);
    return res.status(500).json({
      message: "Unable to delete note",
    });
  }
});

module.exports = router;
