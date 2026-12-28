const prisma = require("../prisma");

// Get all departments belonging to the admin's organisation
const getDepartments = async (req, res) => {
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

    const departments = await prisma.department.findMany({
      where: {
        organisationId: assignment.organisationId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      message: "Departments retrieved successfully",
      totalDepartments: departments.length,
      departments,
    });
  } catch (error) {
    console.error("Get departments error:", error);

    return res.status(500).json({
      message: "Unable to retrieve departments",
    });
  }
};

// Add a department
const createDepartment = async (req, res) => {
  try {
    const adminId = req.user.userId;
    const { name, description } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Department name is required",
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

    const department = await prisma.department.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        organisationId: assignment.organisationId,
      },
    });

    return res.status(201).json({
      message: "Department created successfully",
      department,
    });
  } catch (error) {
    console.error("Create department error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "Department already exists",
      });
    }

    return res.status(500).json({
      message: "Unable to create department",
    });
  }
};
// Update a department
const updateDepartment = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { id } = req.params;
      const { name, description } = req.body;
  
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          message: "Department name is required",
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
  
      const existing = await prisma.department.findFirst({
        where: {
          id,
          organisationId: assignment.organisationId,
        },
      });
  
      if (!existing) {
        return res.status(404).json({
          message: "Department not found",
        });
      }
  
      const department = await prisma.department.update({
        where: { id },
        data: {
          name: name.trim(),
          description:
            typeof description === "string"
              ? description.trim() || null
              : existing.description,
        },
      });
  
      return res.status(200).json({
        message: "Department updated successfully",
        department,
      });
    } catch (error) {
      console.error("Update department error:", error);
  
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "Department name already exists",
        });
      }
  
      return res.status(500).json({
        message: "Unable to update department",
      });
    }
  };
  
  // Delete a department
  const deleteDepartment = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { id } = req.params;
  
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
  
      const existing = await prisma.department.findFirst({
        where: {
          id,
          organisationId: assignment.organisationId,
        },
      });
  
      if (!existing) {
        return res.status(404).json({
          message: "Department not found",
        });
      }
  
      await prisma.department.delete({
        where: { id },
      });
  
      return res.status(200).json({
        message: "Department deleted successfully",
      });
    } catch (error) {
      console.error("Delete department error:", error);
  
      return res.status(500).json({
        message: "Unable to delete department",
      });
    }
  };

  module.exports = {
    getDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment,
  };