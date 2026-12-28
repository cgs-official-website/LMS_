const prisma = require("../prisma");

// Get permissions for the logged-in Student
const getStudentPermissions = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Find student's organisation membership
    const membership = await prisma.organisationMember.findFirst({
      where: {
        userId,
        memberType: {
          in: ["STUDENT", "LEARNER"],
        },
        organisation: {
          isActive: true,
        },
      },
      select: {
        organisationId: true,
      },
    });

    if (!membership) {
      return res.status(403).json({
        message: "No active organisation membership found",
      });
    }

    // Get Student role permissions
    const permissionRecord =
      await prisma.organisationRolePermission.findUnique({
        where: {
          organisationId_role: {
            organisationId: membership.organisationId,
            role: "STUDENT",
          },
        },
      });

    if (!permissionRecord) {
      return res.status(403).json({
        message: "No permissions configured for Student role",
      });
    }

    return res.status(200).json({
      message: "Student permissions retrieved successfully",
      permissions: permissionRecord.permissions,
    });
  } catch (error) {
    console.error("Get student permissions error:", error);

    return res.status(500).json({
      message: "Unable to retrieve student permissions",
    });
  }
};

module.exports = {
  getStudentPermissions,
};