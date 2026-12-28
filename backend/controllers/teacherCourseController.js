
const prisma = require("../prisma");

// GET: View courses created or assigned by this teacher
const getMyCourses = async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      where: {
        organisationId: req.organisationId,
        OR: [
          { createdById: req.user.userId },
          {
            assignments: {
              some: {
                assignedById: req.user.userId,
              },
            },
          },
        ],
      },
      include: {
        _count: {
          select: {
            assignments: true,
            modules: true,
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
    });

    return res.status(200).json({ courses });
  } catch (error) {
    console.error("Get teacher courses error:", error);
    return res.status(500).json({
      message: "Unable to retrieve courses",
    });
  }
};

// POST: Create a course owned by this teacher
const createMyCourse = async (req, res) => {
  try {
    const {
      title,
      description,
      code,
      category,
      subject,
      level,
      language,
      estimatedDurationHours,
      durationWeeks,
      learningObjectives,
      learningOutcomes,
      prerequisites,
      thumbnailUrl,
      introductionVideoUrl,
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof description !== "string" ||
      !description.trim()
    ) {
      return res.status(400).json({
        message: "Course title and description are required",
      });
    }

    const course = await prisma.course.create({
      data: {
        organisationId: req.organisationId,
        createdById: req.user.userId,
        title: title.trim(),
        description: description.trim(),
        code,
        category,
        subject,
        level,
        language,
        estimatedDurationHours,
        durationWeeks,
        learningObjectives,
        learningOutcomes,
        prerequisites,
        thumbnailUrl,
        introductionVideoUrl,
      },
    });

    return res.status(201).json({
      message: "Course created successfully",
      course,
    });
  } catch (error) {
    console.error("Create teacher course error:", error);
    return res.status(500).json({
      message: "Unable to create course",
    });
  }
};

// PUT: Edit only courses created by this teacher
const updateMyCourse = async (req, res) => {
  try {
    const { id } = req.params;

    const allowedFields = [
      "title",
      "description",
      "code",
      "category",
      "subject",
      "level",
      "language",
      "estimatedDurationHours",
      "durationWeeks",
      "learningObjectives",
      "learningOutcomes",
      "prerequisites",
      "thumbnailUrl",
      "introductionVideoUrl",
    ];

    const updateData = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    if (
      updateData.title !== undefined &&
      (typeof updateData.title !== "string" || !updateData.title.trim())
    ) {
      return res.status(400).json({
        message: "Course title cannot be empty",
      });
    }

    if (
      updateData.description !== undefined &&
      (typeof updateData.description !== "string" ||
        !updateData.description.trim())
    ) {
      return res.status(400).json({
        message: "Course description cannot be empty",
      });
    }

    if (updateData.title) {
      updateData.title = updateData.title.trim();
    }

    if (updateData.description) {
      updateData.description = updateData.description.trim();
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "No valid course fields provided",
      });
    }

    const existingCourse = await prisma.course.findFirst({
      where: {
        id,
        organisationId: req.organisationId,
        createdById: req.user.userId,
      },
    });

    if (!existingCourse) {
      return res.status(404).json({
        message: "Course not found or you cannot edit this course",
      });
    }

    const course = await prisma.course.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      message: "Course updated successfully",
      course,
    });
  } catch (error) {
    console.error("Update teacher course error:", error);
    return res.status(500).json({
      message: "Unable to update course",
    });
  }
};

// DELETE: Delete only courses created by this teacher
const deleteMyCourse = async (req, res) => {
  try {
    const { id } = req.params;

    const existingCourse = await prisma.course.findFirst({
      where: {
        id,
        organisationId: req.organisationId,
        createdById: req.user.userId,
      },
    });

    if (!existingCourse) {
      return res.status(404).json({
        message: "Course not found or you cannot delete this course",
      });
    }

    await prisma.course.delete({
      where: { id },
    });

    return res.status(200).json({
      message: "Course deleted successfully",
    });
  } catch (error) {
    console.error("Delete teacher course error:", error);
    return res.status(500).json({
      message: "Unable to delete course",
    });
  }
};

module.exports = {
  getMyCourses,
  createMyCourse,
  updateMyCourse,
  deleteMyCourse,
};
