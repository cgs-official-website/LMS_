
const prisma = require("../prisma");

const requireOrganisationPermission = (moduleName, action) => {
  return async (req, res, next) => {
    try {
      // 1. Verify logged-in user
      const userId = req.user?.userId;

      if (!userId) {
        return res.status(401).json({
          message: "Authentication required",
        });
      }

      // 2. Check the user's actual assigned role
      const roleAssignments = await prisma.userRoleAssignment.findMany({
        where: {
          userId,
          role: {
            in: ["TEACHER", "STUDENT"],
          },
        },
      });
      
      if (roleAssignments.length !== 1) {
        return res.status(403).json({
          message: "Exactly one organisation role is required",
        });
      }
      
      const role = roleAssignments[0].role;

      

      // 3. Find this user's organisation membership
      const membership = await prisma.organisationMember.findFirst({
        where: {
          userId,
          memberType: role,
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

      // 4. Retrieve permissions for this organisation and role
      const permissionRecord =
        await prisma.organisationRolePermission.findUnique({
          where: {
            organisationId_role: {
              organisationId: membership.organisationId,
              role,
            },
          },
        });

      if (!permissionRecord) {
        return res.status(403).json({
          message: "No permissions configured for this role",
        });
      }

      // 5. Check the exact permission key
      const permissionKey = `${moduleName}:${action}`;
      const isAllowed =
        permissionRecord.permissions?.[permissionKey] === true;

      if (!isAllowed) {
        return res.status(403).json({
          message: `Access denied. ${permissionKey} permission is disabled.`,
        });
      }

      // 6. Continue if permission is enabled
      req.organisationId = membership.organisationId;
      req.organisationRole = role;

      next();
    } catch (error) {
      console.error("Organisation permission error:", error);

      return res.status(500).json({
        message: "Unable to verify organisation permissions",
      });
    }
  };
};

module.exports = requireOrganisationPermission;
