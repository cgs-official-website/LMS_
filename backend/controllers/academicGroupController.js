const prisma = require("../prisma");

// Get all active classes belonging to the admin's organisation
const getAcademicGroups = async (req, res) => {
  try {
    const adminId = req.user.userId;

    const assignment = await prisma.organisationAdminAssignment.findUnique({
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

    const academicGroups = await prisma.academicGroup.findMany({
      where: {
        organisationId: assignment.organisationId,
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    return res.status(200).json({
      message: "Classes retrieved successfully",
      totalClasses: academicGroups.length,
      classes: academicGroups,
    });
  } catch (error) {
    console.error("Get academic groups error:", error);

    return res.status(500).json({
      message: "Unable to retrieve classes",
    });
  }
};
// Create a new class
const createAcademicGroup = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { name, groupType, description, academicYear } = req.body;
  
      if (!name || !groupType) {
        return res.status(400).json({
          message: "Class name and group type are required",
        });
      }
  
      const assignment = await prisma.organisationAdminAssignment.findUnique({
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
  
      const academicGroup = await prisma.academicGroup.create({
        data: {
          name: name.trim(),
          groupType: groupType.trim(),
          description: description?.trim() || null,
          academicYear: academicYear?.trim() || null,
          organisationId: assignment.organisationId,
        },
      });
  
      return res.status(201).json({
        message: "Class created successfully",
        academicGroup,
      });
    } catch (error) {
      console.error("Create academic group error:", error);
  
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "This class already exists",
        });
      }
  
      return res.status(500).json({
        message: "Unable to create class",
      });
    }
  };

  module.exports = {
    getAcademicGroups,
    createAcademicGroup,
  };
