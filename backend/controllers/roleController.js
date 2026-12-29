const prisma = require("../prisma");

const assignRole = async (req, res) => {
  try {
    const { userId, role } = req.body;

    const validRoles = [
      "STUDENT",
      "LEARNER",
      "TEACHER",
      "INSTRUCTOR",
      "ORGANISATION_ADMIN",
      "SUPER_ADMIN",
    ];

    if (!userId || !role) {
      return res.status(400).json({
        message: "User ID and role are required",
      });
    }

    if (!validRoles.includes(role)) {
      return res.status(400).json({
        message: "Invalid role",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const assignment = await prisma.$transaction(async (transaction) => {
      const existing = await transaction.userRoleAssignment.findUnique({
        where: { userId_role: { userId, role } },
      });
      if (existing) return existing;

      const created = await transaction.userRoleAssignment.create({
        data: { userId, role },
      });
      await transaction.auditLog.create({
        data: {
          actorId: req.user.userId,
          targetUserId: userId,
          action: "USER_ROLE_ASSIGNED",
          resourceType: "UserRoleAssignment",
          resourceId: created.id,
          after: { role },
          ipAddress: req.ip,
        },
      });
      return created;
    });

    return res.status(200).json({
      message: "Role assigned successfully",
      assignment,
    });
  } catch (error) {
    console.error("Role assignment error:", error);

    return res.status(500).json({
      message: "Role assignment failed",
    });
  }
};

module.exports = { assignRole };