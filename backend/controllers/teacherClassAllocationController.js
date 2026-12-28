const prisma = require("../prisma");

// Get organisation ID of logged-in admin
const getAdminOrganisation = async (adminId) => {
  const assignment = await prisma.organisationAdminAssignment.findUnique({
    where: { userId: adminId },
  });

  if (!assignment) {
    return null;
  }

  const organisation = await prisma.organisation.findUnique({
    where: { id: assignment.organisationId },
    select: { isActive: true },
  });

  if (!organisation || !organisation.isActive) {
    return null;
  }

  return assignment.organisationId;
};
// Get available teachers in admin's organisation
const getAvailableTeachers = async (req, res) => {
    try {
      const organisationId = await getAdminOrganisation(req.user.userId);
  
      if (!organisationId) {
        return res.status(403).json({
          message: "Organisation unavailable",
        });
      }
  
      const teachers = await prisma.organisationMember.findMany({
        where: {
          organisationId,
          memberType: "TEACHER",
          user: {
            isActive: true,
            roles: {
              some: {
                role: "TEACHER",
              },
            },
          },
        },
        select: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });
  
      return res.status(200).json({
        message: "Available teachers retrieved successfully",
        teachers: teachers.map((member) => member.user),
      });
    } catch (error) {
      console.error("Get available teachers error:", error);
  
      return res.status(500).json({
        message: "Unable to retrieve teachers",
      });
    }
  };
  // Assign or change teacher for a class
const assignTeacherToClass = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { academicGroupId, teacherId } = req.body;
  
      if (!academicGroupId || !teacherId) {
        return res.status(400).json({
          message: "Class and teacher are required",
        });
      }
  
      const organisationId = await getAdminOrganisation(adminId);
  
      if (!organisationId) {
        return res.status(403).json({
          message: "Organisation unavailable",
        });
      }
  
      // Verify class belongs to admin's organisation
      const academicGroup = await prisma.academicGroup.findFirst({
        where: {
          id: academicGroupId,
          organisationId,
          isActive: true,
        },
      });
  
      if (!academicGroup) {
        return res.status(404).json({
          message: "Class not found or inactive",
        });
      }
  
      // Verify teacher belongs to the same organisation
      const teacher = await prisma.organisationMember.findFirst({
        where: {
          organisationId,
          userId: teacherId,
          memberType: "TEACHER",
          user: {
            isActive: true,
            roles: {
              some: {
                role: "TEACHER",
              },
            },
          },
        },
      });
  
      if (!teacher) {
        return res.status(404).json({
          message: "Valid teacher not found in your organisation",
        });
      }
  
      // Create allocation or update existing teacher
      const allocation = await prisma.teacherClassAllocation.upsert({
        where: {
          academicGroupId,
        },
        create: {
          academicGroupId,
          teacherId,
          assignedById: adminId,
        },
        update: {
          teacherId,
          assignedById: adminId,
        },
        include: {
          academicGroup: true,
          teacher: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });
  
      return res.status(200).json({
        message: "Teacher assigned successfully",
        allocation,
      });
    } catch (error) {
      console.error("Assign teacher error:", error);
  
      return res.status(500).json({
        message: "Unable to assign teacher",
      });
    }
  };
  // Remove teacher allocation from a class
const removeTeacherFromClass = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { academicGroupId } = req.params;
  
      const organisationId = await getAdminOrganisation(adminId);
  
      if (!organisationId) {
        return res.status(403).json({
          message: "Organisation unavailable",
        });
      }
  
      // Verify class belongs to admin's organisation
      const academicGroup = await prisma.academicGroup.findFirst({
        where: {
          id: academicGroupId,
          organisationId,
        },
      });
  
      if (!academicGroup) {
        return res.status(404).json({
          message: "Class not found in your organisation",
        });
      }
  
      const allocation = await prisma.teacherClassAllocation.findUnique({
        where: {
          academicGroupId,
        },
      });
  
      if (!allocation) {
        return res.status(404).json({
          message: "No teacher allocation found for this class",
        });
      }
  
      await prisma.teacherClassAllocation.delete({
        where: {
          academicGroupId,
        },
      });
  
      return res.status(200).json({
        message: "Teacher removed from class successfully",
      });
    } catch (error) {
      console.error("Remove teacher allocation error:", error);
  
      return res.status(500).json({
        message: "Unable to remove teacher allocation",
      });
    }
  };
// Get all teacher allocations
const getTeacherClassAllocations = async (req, res) => {
  try {
    const organisationId = await getAdminOrganisation(req.user.userId);

    if (!organisationId) {
      return res.status(403).json({
        message: "Organisation unavailable",
      });
    }

    const allocations = await prisma.teacherClassAllocation.findMany({
      where: {
        academicGroup: {
          organisationId,
        },
      },
      include: {
        academicGroup: true,
        teacher: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        assignedAt: "desc",
      },
    });

    return res.status(200).json({
      message: "Teacher allocations retrieved successfully",
      allocations,
    });
  } catch (error) {
    console.error("Get teacher allocations error:", error);

    return res.status(500).json({
      message: "Unable to retrieve teacher allocations",
    });
  }
};

module.exports = {
    getTeacherClassAllocations,
    getAvailableTeachers,
    assignTeacherToClass,
    removeTeacherFromClass,
  };