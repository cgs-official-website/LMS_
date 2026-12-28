
const prisma = require("../prisma");

// Get all courses belonging to the logged-in admin's organisation

// Get all courses belonging to the logged-in admin's organisation
const getOrganisationCourses = async (req, res) => {
    try {
      const adminId = req.user.userId;
  
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      const courses = await prisma.course.findMany({
        where: {
          organisationId: assignment.organisationId,
        },
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
              email: true,
              roles: {
                select: {
                  role: true,
                },
              },
            },
          },
  
          modules: {
            select: {
              id: true,
              title: true,
              order: true,
              _count: {
                select: {
                  lessons: true,
                },
              },
            },
            orderBy: {
              order: "asc",
            },
          },
  
          assignments: {
            where: {
              academicGroup: {
                organisationId: assignment.organisationId,
              },
            },
            include: {
              assignedBy: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  roles: {
                    select: {
                      role: true,
                    },
                  },
                },
              },
              academicGroup: {
                select: {
                  id: true,
                  name: true,
                  groupType: true,
                  academicYear: true,
                },
              },
            },
            orderBy: {
              assignedAt: "desc",
            },
          },
  
          _count: {
            select: {
              modules: true,
              assignments: true,
              progressRecords: true,
            },
          },
  
          progressRecords: {
            select: {
              status: true,
              progressPercent: true,
            },
          },
        },
  
        orderBy: {
          createdAt: "desc",
        },
      });
  
      const formattedCourses = courses.map((course) => {
        const progressRecords = course.progressRecords;
  
        const completedCount = progressRecords.filter(
          (record) => record.status === "COMPLETED"
        ).length;
  
        const inProgressCount = progressRecords.filter(
          (record) => record.status === "IN_PROGRESS"
        ).length;
  
        const notStartedCount = progressRecords.filter(
          (record) => record.status === "NOT_STARTED"
        ).length;
  
        const averageProgress = progressRecords.length
          ? Math.round(
              progressRecords.reduce(
                (total, record) => total + record.progressPercent,
                0
              ) / progressRecords.length
            )
          : 0;
  
        return {
          ...course,
  
          progressRecords: undefined,
  
          progressSummary: {
            totalStudentsTracked: progressRecords.length,
            completed: completedCount,
            inProgress: inProgressCount,
            notStarted: notStartedCount,
            averageProgress,
          },
        };
      });
  
      return res.status(200).json({
        message: "Organisation courses retrieved successfully",
        totalCourses: formattedCourses.length,
        courses: formattedCourses,
      });
  
    } catch (error) {
      console.error("Get organisation courses error:", error);
  
      return res.status(500).json({
        message: "Unable to retrieve organisation courses",
      });
    }
  };
  

// Create a new course for the logged-in admin's organisation
const createOrganisationCourse = async (req, res) => {
    try {
      const adminId = req.user.userId;
  
      const {
        title,
        code,
        description,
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
        status,
        startDate,
        endDate,
        certificateEnabled,
        passingScore,
      } = req.body;
  
      // Validate required fields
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
  
      // Validate course status
      const allowedStatuses = ["DRAFT", "PUBLISHED"];
  
      if (status !== undefined && !allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid course status",
        });
      }
  
      // Validate optional learning arrays
      if (
        (learningObjectives !== undefined &&
          (!Array.isArray(learningObjectives) ||
            !learningObjectives.every(item => typeof item === "string"))) ||
        (learningOutcomes !== undefined &&
          (!Array.isArray(learningOutcomes) ||
            !learningOutcomes.every(item => typeof item === "string")))
      ) {
        return res.status(400).json({
          message: "Learning objectives and outcomes must be arrays of text",
        });
      }
  
      // Validate duration
      if (
        estimatedDurationHours !== undefined &&
        (!Number.isInteger(estimatedDurationHours) ||
          estimatedDurationHours <= 0)
      ) {
        return res.status(400).json({
          message: "Course duration must be a positive whole number",
        });
      }
      // Validate course duration in weeks
if (
    !Number.isInteger(durationWeeks) ||
    durationWeeks <= 0
  ) {
    return res.status(400).json({
      message: "Course duration in weeks must be a positive whole number",
    });
  }
  
      // Validate passing score
      if (
        passingScore !== undefined &&
        (!Number.isInteger(passingScore) ||
          passingScore < 0 ||
          passingScore > 100)
      ) {
        return res.status(400).json({
          message: "Passing score must be between 0 and 100",
        });
      }
  
      // Find the admin's organisation
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      // Verify that the organisation is active
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      // Create course
      const course = await prisma.course.create({
        data: {
          organisationId: assignment.organisationId,
          createdById: adminId,
          title: title.trim(),
          code: code?.trim() || null,
          description: description.trim(),
          category: category?.trim() || null,
          subject: subject?.trim() || null,
          level: level?.trim() || null,
          language: language?.trim() || "English",
          estimatedDurationHours: estimatedDurationHours ?? null,
          durationWeeks: durationWeeks,
          learningObjectives: learningObjectives ?? [],
          learningOutcomes: learningOutcomes ?? [],
          prerequisites: prerequisites?.trim() || null,
          thumbnailUrl: thumbnailUrl?.trim() || null,
          introductionVideoUrl: introductionVideoUrl?.trim() || null,
          status: status || "DRAFT",
          startDate: startDate ? new Date(startDate) : null,
          endDate: endDate ? new Date(endDate) : null,
          certificateEnabled: certificateEnabled ?? false,
          passingScore: passingScore ?? null,
        },
      });
  
      return res.status(201).json({
        message: "Course created successfully",
        course,
      });
    } catch (error) {
      console.error("Create organisation course error:", error);
  
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "A course with this code already exists in your organisation",
        });
      }
  
      return res.status(500).json({
        message: "Unable to create course",
      });
    }
  };

const updateOrganisationCourse = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { id } = req.params;
  
      const {
        title,
        code,
        description,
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
        status,
        startDate,
        endDate,
        certificateEnabled,
        passingScore,
      } = req.body;
  
      // Find the admin's organisation
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      // Verify organisation is active
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      // Check that the course belongs to this organisation
      const existingCourse = await prisma.course.findFirst({
        where: {
          id,
          organisationId: assignment.organisationId,
        },
      });
  
      if (!existingCourse) {
        return res.status(404).json({
          message: "Course not found in your organisation",
        });
      }
  
      // Validate title and description when provided
      if (
        (title !== undefined &&
          (typeof title !== "string" || !title.trim())) ||
        (description !== undefined &&
          (typeof description !== "string" || !description.trim()))
      ) {
        return res.status(400).json({
          message: "Title and description cannot be empty",
        });
      }
  
      // Validate status
      const allowedStatuses = ["DRAFT", "PUBLISHED", "ARCHIVED"];
  
      if (status !== undefined && !allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid course status",
        });
      }
  
      // Validate learning arrays
      if (
        (learningObjectives !== undefined &&
          (!Array.isArray(learningObjectives) ||
            !learningObjectives.every(item => typeof item === "string"))) ||
        (learningOutcomes !== undefined &&
          (!Array.isArray(learningOutcomes) ||
            !learningOutcomes.every(item => typeof item === "string")))
      ) {
        return res.status(400).json({
          message: "Learning objectives and outcomes must be arrays of text",
        });
      }
  
      if (
        estimatedDurationHours !== undefined &&
        (!Number.isInteger(estimatedDurationHours) ||
          estimatedDurationHours <= 0)
      ) {
        return res.status(400).json({
          message: "Duration must be a positive whole number",
        });
      }
      if (
        durationWeeks !== undefined &&
        (!Number.isInteger(durationWeeks) || durationWeeks <= 0)
      ) {
        return res.status(400).json({
          message: "Course duration in weeks must be a positive whole number",
        });
      }
  
      if (
        passingScore !== undefined &&
        (!Number.isInteger(passingScore) ||
          passingScore < 0 ||
          passingScore > 100)
      ) {
        return res.status(400).json({
          message: "Passing score must be between 0 and 100",
        });
      }
  
      const updateData = {};
  
      const stringFields = [
        "title",
        "code",
        "description",
        "category",
        "subject",
        "level",
        "language",
        "prerequisites",
        "thumbnailUrl",
        "introductionVideoUrl",
      ];
  
      stringFields.forEach(field => {
        if (req.body[field] !== undefined) {
          if (typeof req.body[field] !== "string") {
            updateData[field] = undefined;
          } else {
            updateData[field] = req.body[field].trim() || null;
          }
        }
      });
  
      if (title !== undefined) updateData.title = title.trim();
      if (description !== undefined) updateData.description = description.trim();
  
      if (estimatedDurationHours !== undefined) {
        updateData.estimatedDurationHours = estimatedDurationHours;
      }
      if (durationWeeks !== undefined) {
        updateData.durationWeeks = durationWeeks;
      }
  
      if (learningObjectives !== undefined) {
        updateData.learningObjectives = learningObjectives;
      }
  
      if (learningOutcomes !== undefined) {
        updateData.learningOutcomes = learningOutcomes;
      }
  
      if (status !== undefined) updateData.status = status;
  
      if (certificateEnabled !== undefined) {
        if (typeof certificateEnabled !== "boolean") {
          return res.status(400).json({
            message: "Certificate setting must be true or false",
          });
        }
        updateData.certificateEnabled = certificateEnabled;
      }
  
      if (passingScore !== undefined) {
        updateData.passingScore = passingScore;
      }
  
      if (startDate !== undefined) {
        const parsedDate = startDate ? new Date(startDate) : null;
  
        if (parsedDate && Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            message: "Invalid start date",
          });
        }
  
        updateData.startDate = parsedDate;
      }
  
      if (endDate !== undefined) {
        const parsedDate = endDate ? new Date(endDate) : null;
  
        if (parsedDate && Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            message: "Invalid end date",
          });
        }
  
        updateData.endDate = parsedDate;
      }
  
      const updatedCourse = await prisma.course.update({
        where: { id },
        data: updateData,
      });
  
      return res.status(200).json({
        message: "Course updated successfully",
        course: updatedCourse,
      });
    } catch (error) {
      console.error("Update organisation course error:", error);
  
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "A course with this code already exists",
        });
      }
  
      return res.status(500).json({
        message: "Unable to update course",
      });
    }
  };
  
const deleteOrganisationCourse = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { id } = req.params;
  
      // Find the admin's organisation
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      // Verify organisation is active
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      // Find course within this organisation only
      const course = await prisma.course.findFirst({
        where: {
          id,
          organisationId: assignment.organisationId,
        },
        include: {
          _count: {
            select: {
              assignments: true,
              progressRecords: true,
            },
          },
        },
      });
  
      if (!course) {
        return res.status(404).json({
          message: "Course not found in your organisation",
        });
      }
  
      // Protect existing student and assignment records
      if (
        course._count.assignments > 0 ||
        course._count.progressRecords > 0
      ) {
        return res.status(409).json({
          message:
            "This course cannot be deleted because it has assignments or student progress records.",
        });
      }
  
      await prisma.course.delete({
        where: { id },
      });
  
      return res.status(200).json({
        message: "Course deleted successfully",
      });
    } catch (error) {
      console.error("Delete organisation course error:", error);
  
      return res.status(500).json({
        message: "Unable to delete course",
      });
    }
  };
  
const createCourseModule = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { courseId } = req.params;
      const { title, description, order } = req.body;
  
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          message: "Module title is required",
        });
      }
  
      if (
        order !== undefined &&
        (!Number.isInteger(order) || order < 1)
      ) {
        return res.status(400).json({
          message: "Module order must be a positive whole number",
        });
      }
  
      if (
        description !== undefined &&
        description !== null &&
        typeof description !== "string"
      ) {
        return res.status(400).json({
          message: "Module description must be text",
        });
      }
  
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      const course = await prisma.course.findFirst({
        where: {
          id: courseId,
          organisationId: assignment.organisationId,
        },
      });
  
      if (!course) {
        return res.status(404).json({
          message: "Course not found in your organisation",
        });
      }
  
      const lastModule = await prisma.courseModule.findFirst({
        where: { courseId },
        orderBy: { order: "desc" },
        select: { order: true },
      });
  
      const moduleOrder = order ?? (lastModule ? lastModule.order + 1 : 1);
  
      const courseModule = await prisma.courseModule.create({
        data: {
          courseId,
          title: title.trim(),
          description: description?.trim() || null,
          order: moduleOrder,
        },
        include: {
          _count: {
            select: { lessons: true },
          },
        },
      });
  
      return res.status(201).json({
        message: "Course module created successfully",
        module: courseModule,
      });
    } catch (error) {
      console.error("Create course module error:", error);
  
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "A module with this order already exists",
        });
      }
  
      return res.status(500).json({
        message: "Unable to create course module",
      });
    }
  };
  
const getCourseModules = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { courseId } = req.params;
  
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      const course = await prisma.course.findFirst({
        where: {
          id: courseId,
          organisationId: assignment.organisationId,
        },
      });
  
      if (!course) {
        return res.status(404).json({
          message: "Course not found in your organisation",
        });
      }
  
      const modules = await prisma.courseModule.findMany({
        where: { courseId },
        include: {
          lessons: {
            orderBy: { order: "asc" },
          },
          _count: {
            select: { lessons: true },
          },
        },
        orderBy: { order: "asc" },
      });
  
      return res.status(200).json({
        message: "Course modules retrieved successfully",
        course: {
          id: course.id,
          title: course.title,
        },
        totalModules: modules.length,
        modules,
      });
    } catch (error) {
      console.error("Get course modules error:", error);
  
      return res.status(500).json({
        message: "Unable to retrieve course modules",
      });
    }
  };

const updateCourseModule = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { moduleId } = req.params;
      const { title, description, order } = req.body;
  
      if (
        title === undefined &&
        description === undefined &&
        order === undefined
      ) {
        return res.status(400).json({
          message: "Provide at least one field to update",
        });
      }
  
      if (
        title !== undefined &&
        (typeof title !== "string" || !title.trim())
      ) {
        return res.status(400).json({
          message: "Module title cannot be empty",
        });
      }
  
      if (
        description !== undefined &&
        description !== null &&
        typeof description !== "string"
      ) {
        return res.status(400).json({
          message: "Module description must be text",
        });
      }
  
      if (
        order !== undefined &&
        (!Number.isInteger(order) || order < 1)
      ) {
        return res.status(400).json({
          message: "Module order must be a positive whole number",
        });
      }
  
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      const module = await prisma.courseModule.findFirst({
        where: {
          id: moduleId,
          course: {
            organisationId: assignment.organisationId,
          },
        },
      });
  
      if (!module) {
        return res.status(404).json({
          message: "Module not found in your organisation",
        });
      }
  
      const updateData = {};
  
      if (title !== undefined) {
        updateData.title = title.trim();
      }
  
      if (description !== undefined) {
        updateData.description = description?.trim() || null;
      }
  
      if (order !== undefined) {
        updateData.order = order;
      }
  
      const updatedModule = await prisma.courseModule.update({
        where: { id: moduleId },
        data: updateData,
      });
  
      return res.status(200).json({
        message: "Course module updated successfully",
        module: updatedModule,
      });
    } catch (error) {
      console.error("Update course module error:", error);
  
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "A module with this order already exists",
        });
      }
  
      return res.status(500).json({
        message: "Unable to update course module",
      });
    }
  };
  
const deleteCourseModule = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { moduleId } = req.params;
  
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      const module = await prisma.courseModule.findFirst({
        where: {
          id: moduleId,
          course: {
            organisationId: assignment.organisationId,
          },
        },
        include: {
          _count: {
            select: { lessons: true },
          },
        },
      });
  
      if (!module) {
        return res.status(404).json({
          message: "Module not found in your organisation",
        });
      }
  
      await prisma.courseModule.delete({
        where: { id: moduleId },
      });
  
      return res.status(200).json({
        message: "Course module and its lessons deleted successfully",
        deletedLessons: module._count.lessons,
      });
    } catch (error) {
      console.error("Delete course module error:", error);
  
      return res.status(500).json({
        message: "Unable to delete course module",
      });
    }
  };
  
const createCourseLesson = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { moduleId } = req.params;
  
      const {
        title,
        description,
        contentType,
        content,
        contentUrl,
        durationMinutes,
        order,
        isPreview,
        isRequired,
      } = req.body;
  
      if (!title || typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          message: "Lesson title is required",
        });
      }
  
      const allowedContentTypes = [
        "VIDEO",
        "TEXT",
        "PDF",
        "DOCUMENT",
        "LINK",
      ];
  
      if (!allowedContentTypes.includes(contentType)) {
        return res.status(400).json({
          message: "Invalid lesson content type",
        });
      }
  
      if (durationMinutes !== undefined &&
          (!Number.isInteger(durationMinutes) || durationMinutes < 0)) {
        return res.status(400).json({
          message: "Duration must be a non-negative integer",
        });
      }
  
      if (order !== undefined &&
          (!Number.isInteger(order) || order < 1)) {
        return res.status(400).json({
          message: "Lesson order must be a positive integer",
        });
      }
  
      if (description !== undefined && typeof description !== "string") {
        return res.status(400).json({
          message: "Description must be text",
        });
      }
  
      if (content !== undefined && typeof content !== "string") {
        return res.status(400).json({
          message: "Lesson content must be text",
        });
      }
  
      if (contentUrl !== undefined && typeof contentUrl !== "string") {
        return res.status(400).json({
          message: "Content URL must be text",
        });
      }
  
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      const courseModule = await prisma.courseModule.findFirst({
        where: {
          id: moduleId,
          course: {
            organisationId: assignment.organisationId,
          },
        },
        include: {
          _count: {
            select: { lessons: true },
          },
        },
      });
  
      if (!courseModule) {
        return res.status(404).json({
          message: "Module not found in your organisation",
        });
      }
  
      const lessonOrder =
        order ?? courseModule._count.lessons + 1;
  
      const lesson = await prisma.courseLesson.create({
        data: {
          moduleId,
          title: title.trim(),
          description: description?.trim() || null,
          contentType,
          content: content?.trim() || null,
          contentUrl: contentUrl?.trim() || null,
          durationMinutes: durationMinutes ?? null,
          order: lessonOrder,
          isPreview: isPreview ?? false,
          isRequired: isRequired ?? true,
        },
      });
  
      return res.status(201).json({
        message: "Course lesson created successfully",
        lesson,
      });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "A lesson already exists at this order",
        });
      }
  
      console.error("Create course lesson error:", error);
  
      return res.status(500).json({
        message: "Unable to create course lesson",
      });
    }
  };
  
  
const getCourseLessons = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { moduleId } = req.params;
  
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      const courseModule = await prisma.courseModule.findFirst({
        where: {
          id: moduleId,
          course: {
            organisationId: assignment.organisationId,
          },
        },
        select: { id: true },
      });
  
      if (!courseModule) {
        return res.status(404).json({
          message: "Module not found in your organisation",
        });
      }
  
      const lessons = await prisma.courseLesson.findMany({
        where: { moduleId },
        orderBy: { order: "asc" },
      });
  
      return res.status(200).json({
        message: "Course lessons retrieved successfully",
        totalLessons: lessons.length,
        lessons,
      });
    } catch (error) {
      console.error("Get course lessons error:", error);
  
      return res.status(500).json({
        message: "Unable to retrieve course lessons",
      });
    }
  };

const updateCourseLesson = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { lessonId } = req.params;
  
      const {
        title,
        description,
        contentType,
        content,
        contentUrl,
        durationMinutes,
        order,
        isPreview,
        isRequired,
      } = req.body;
  
      const updateData = {};
  
      if (title !== undefined) {
        if (typeof title !== "string" || !title.trim()) {
          return res.status(400).json({
            message: "Lesson title cannot be empty",
          });
        }
        updateData.title = title.trim();
      }
  
      if (description !== undefined) {
        if (typeof description !== "string") {
          return res.status(400).json({
            message: "Description must be text",
          });
        }
        updateData.description = description.trim() || null;
      }
  
      if (contentType !== undefined) {
        const allowedContentTypes = [
          "VIDEO",
          "TEXT",
          "PDF",
          "DOCUMENT",
          "LINK",
        ];
  
        if (!allowedContentTypes.includes(contentType)) {
          return res.status(400).json({
            message: "Invalid lesson content type",
          });
        }
        updateData.contentType = contentType;
      }
  
      if (content !== undefined) {
        if (typeof content !== "string") {
          return res.status(400).json({
            message: "Lesson content must be text",
          });
        }
        updateData.content = content.trim() || null;
      }
  
      if (contentUrl !== undefined) {
        if (typeof contentUrl !== "string") {
          return res.status(400).json({
            message: "Content URL must be text",
          });
        }
        updateData.contentUrl = contentUrl.trim() || null;
      }
  
      if (durationMinutes !== undefined) {
        if (!Number.isInteger(durationMinutes) || durationMinutes < 0) {
          return res.status(400).json({
            message: "Duration must be a non-negative integer",
          });
        }
        updateData.durationMinutes = durationMinutes;
      }
  
      if (order !== undefined) {
        if (!Number.isInteger(order) || order < 1) {
          return res.status(400).json({
            message: "Lesson order must be a positive integer",
          });
        }
        updateData.order = order;
      }
  
      if (isPreview !== undefined) {
        if (typeof isPreview !== "boolean") {
          return res.status(400).json({
            message: "Preview status must be true or false",
          });
        }
        updateData.isPreview = isPreview;
      }
  
      if (isRequired !== undefined) {
        if (typeof isRequired !== "boolean") {
          return res.status(400).json({
            message: "Required status must be true or false",
          });
        }
        updateData.isRequired = isRequired;
      }
  
      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({
          message: "Provide at least one field to update",
        });
      }
  
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      const lesson = await prisma.courseLesson.findFirst({
        where: {
          id: lessonId,
          module: {
            course: {
              organisationId: assignment.organisationId,
            },
          },
        },
        select: { id: true },
      });
  
      if (!lesson) {
        return res.status(404).json({
          message: "Lesson not found in your organisation",
        });
      }
  
      const updatedLesson = await prisma.courseLesson.update({
        where: { id: lessonId },
        data: updateData,
      });
  
      return res.status(200).json({
        message: "Course lesson updated successfully",
        lesson: updatedLesson,
      });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "A lesson already exists at this order",
        });
      }
  
      console.error("Update course lesson error:", error);
  
      return res.status(500).json({
        message: "Unable to update course lesson",
      });
    }
  };

const deleteCourseLesson = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { lessonId } = req.params;
  
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      const lesson = await prisma.courseLesson.findFirst({
        where: {
          id: lessonId,
          module: {
            course: {
              organisationId: assignment.organisationId,
            },
          },
        },
        select: {
          id: true,
          title: true,
        },
      });
  
      if (!lesson) {
        return res.status(404).json({
          message: "Lesson not found in your organisation",
        });
      }
  
      await prisma.courseLesson.delete({
        where: { id: lessonId },
      });
  
      return res.status(200).json({
        message: "Course lesson deleted successfully",
        deletedLesson: lesson.title,
      });
    } catch (error) {
      console.error("Delete course lesson error:", error);
  
      return res.status(500).json({
        message: "Unable to delete course lesson",
      });
    }
  };    
  module.exports = {
    getOrganisationCourses,
    createOrganisationCourse,
    updateOrganisationCourse,
    deleteOrganisationCourse,
    createCourseModule,
    getCourseModules,
    updateCourseModule,
    deleteCourseModule,
    createCourseLesson,
    getCourseLessons,
    updateCourseLesson,
    deleteCourseLesson,
  };