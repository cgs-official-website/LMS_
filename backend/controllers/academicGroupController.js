
const prisma = require("../prisma");

// Get organisation assigned to the logged-in admin
const getAdminOrganisation = async (adminId) => {
  const assignment = await prisma.organisationAdminAssignment.findUnique({
    where: { userId: adminId },
  });

  if (!assignment) return null;

  const organisation = await prisma.organisation.findUnique({
    where: { id: assignment.organisationId },
    select: { isActive: true },
  });

  if (!organisation || !organisation.isActive) return null;

  return assignment.organisationId;
};

// Get active academic groups
const getAcademicGroups = async (req, res) => {
  try {
    const organisationId = await getAdminOrganisation(req.user.userId);

    if (!organisationId) {
      return res.status(403).json({
        message: "Organisation unavailable",
      });
    }

    const where = {
      organisationId,
      isActive: true,
    };

    if (req.query.groupType) {
      const groupType = req.query.groupType.trim().toUpperCase();

      if (!["CLASS", "BATCH"].includes(groupType)) {
        return res.status(400).json({
          message: "Invalid group type",
        });
      }

      where.groupType = groupType;
    }

    const academicGroups = await prisma.academicGroup.findMany({
      where,
      orderBy: { name: "asc" },
    });

    return res.status(200).json({
      message: "Academic groups retrieved successfully",
      totalClasses: academicGroups.length,
      classes: academicGroups,
    });
  } catch (error) {
    console.error("Get academic groups error:", error);

    return res.status(500).json({
      message: "Unable to retrieve academic groups",
    });
  }
};

// Create a new academic group
const createAcademicGroup = async (req, res) => {
  try {
    const { name, groupType, description, academicYear } = req.body;

    if (!name?.trim() || !groupType?.trim()) {
      return res.status(400).json({
        message: "Name and group type are required",
      });
    }

    const normalizedType = groupType.trim().toUpperCase();

    if (!["CLASS", "BATCH"].includes(normalizedType)) {
      return res.status(400).json({
        message: "Invalid group type",
      });
    }

    const organisationId = await getAdminOrganisation(req.user.userId);

    if (!organisationId) {
      return res.status(403).json({
        message: "Organisation unavailable",
      });
    }

    const academicGroup = await prisma.academicGroup.create({
      data: {
        name: name.trim(),
        groupType: normalizedType,
        description: description?.trim() || null,
        academicYear: academicYear?.trim() || null,
        organisationId,
      },
    });

    return res.status(201).json({
      message: "Academic group created successfully",
      academicGroup,
    });
  } catch (error) {
    console.error("Create academic group error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This academic group already exists",
      });
    }

    return res.status(500).json({
      message: "Unable to create academic group",
    });
  }
};

// Update an academic group
const updateAcademicGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, academicYear } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({
        message: "Name is required",
      });
    }

    const organisationId = await getAdminOrganisation(req.user.userId);

    if (!organisationId) {
      return res.status(403).json({
        message: "Organisation unavailable",
      });
    }

    const existingGroup = await prisma.academicGroup.findFirst({
      where: {
        id,
        organisationId,
        isActive: true,
      },
    });

    if (!existingGroup) {
      return res.status(404).json({
        message: "Academic group not found",
      });
    }

    const updatedGroup = await prisma.academicGroup.update({
      where: { id },
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        academicYear: academicYear?.trim() || null,
      },
    });

    return res.status(200).json({
      message: "Academic group updated successfully",
      academicGroup: updatedGroup,
    });
  } catch (error) {
    console.error("Update academic group error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This academic group name already exists",
      });
    }

    return res.status(500).json({
      message: "Unable to update academic group",
    });
  }
};

// Delete an academic group safely
const deleteAcademicGroup = async (req, res) => {
  try {
    const { id } = req.params;

    const organisationId = await getAdminOrganisation(req.user.userId);

    if (!organisationId) {
      return res.status(403).json({
        message: "Organisation unavailable",
      });
    }

    const academicGroup = await prisma.academicGroup.findFirst({
      where: {
        id,
        organisationId,
        isActive: true,
      },
      select: {
        id: true,
        teacherAllocation: {
          select: { id: true },
        },
        _count: {
          select: {
            courseAssignments: true,
            members: true,
          },
        },
      },
    });

    if (!academicGroup) {
      return res.status(404).json({
        message: "Academic group not found",
      });
    }

    const dependencies = {
      teacherAllocation: Boolean(academicGroup.teacherAllocation),
      courseAssignments: academicGroup._count.courseAssignments,
      studentMembers: academicGroup._count.members,
    };

    if (
      dependencies.teacherAllocation ||
      dependencies.courseAssignments > 0 ||
      dependencies.studentMembers > 0
    ) {
      return res.status(409).json({
        message: "Cannot delete this group because it has existing allocations or assignments",
        dependencies,
      });
    }

    await prisma.academicGroup.delete({
      where: { id },
    });

    return res.status(200).json({
      message: "Academic group deleted successfully",
    });
  } catch (error) {
    console.error("Delete academic group error:", error);

    return res.status(500).json({
      message: "Unable to delete academic group",
    });
  }
};

module.exports = {
  getAcademicGroups,
  createAcademicGroup,
  updateAcademicGroup,
  deleteAcademicGroup,
};
