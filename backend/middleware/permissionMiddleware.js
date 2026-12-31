const prisma = require("../prisma");
const { PERMISSION_BY_KEY } = require("../permissions/permissionCatalog");

const requirePermission = (permissionKey, resolveScope) => {
  const definition = PERMISSION_BY_KEY.get(permissionKey);

  if (!definition) {
    throw new Error(`Unknown permission key: ${permissionKey}`);
  }

  if (typeof resolveScope !== "function") {
    throw new Error(`A scope resolver is required for ${permissionKey}`);
  }

  return async (req, res, next) => {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    try {
      const userId = req.user.userId;
      const [activeUser, roleAssignment, permissionGrant] = await Promise.all([
        prisma.user.findFirst({
          where: { id: userId, isActive: true },
          select: { id: true },
        }),
        prisma.userRoleAssignment.findUnique({
          where: {
            userId_role: {
              userId,
              role: definition.role,
            },
          },
          select: { id: true },
        }),
        prisma.rolePermission.findUnique({
          where: {
            role_permissionKey: {
              role: definition.role,
              permissionKey,
            },
          },
          select: { id: true },
        }),
      ]);

      if (!activeUser) {
        return res.status(403).json({
          message: "An active account is required",
        });
      }

      if (!roleAssignment || !permissionGrant) {
        return res.status(403).json({
          message: "You do not have permission to perform this action",
        });
      }

      const scope = await resolveScope(req);

      if (definition.scope === "organisation") {
        if (!scope || typeof scope.organisationId !== "string") {
          return res.status(403).json({
            message: "An authorised organisation scope is required",
          });
        }

        const membership = await prisma.organisationMembership.findFirst({
          where: {
            userId,
            organisationId: scope.organisationId,
            status: "ACTIVE",
            roleAssignments: {
              some: { role: "ORGANISATION_ADMIN" },
            },
          },
          select: { id: true },
        });

        if (!membership) {
          return res.status(403).json({
            message: "No active Organisation Admin membership for this organisation",
          });
        }

        // Panel availability is configured per organisation by the Super Admin
        // and is independent of subscription plans — plans only control usage
        // entitlements (seats, storage, duration). The Organisation Admin panel
        // is always available to an active organisation; other panels require
        // the organisation's enabledPanels configuration. Individual user role
        // authorization above remains the separate access gate.
        const panelKey = definition.role.toLowerCase();
        const organisation = await prisma.organisation.findFirst({
          where: { id: scope.organisationId, status: "ACTIVE" },
          select: { id: true, enabledPanels: true },
        });

        if (!organisation) {
          return res.status(403).json({
            message: "An active organisation is required for this feature",
          });
        }

        const panelAllowed = panelKey === "organisation_admin"
          || (organisation.enabledPanels || []).includes(panelKey);

        if (!panelAllowed) {
          return res.status(403).json({
            message: "This panel is not enabled for the organisation",
          });
        }
      } else if (!scope || scope.ownerUserId !== userId) {
        return res.status(403).json({
          message: "This permission is limited to the authenticated user's own records",
        });
      }

      return next();
    } catch (error) {
      console.error("Permission authorization error:", error);
      return res.status(500).json({
        message: "Unable to verify permission",
      });
    }
  };
};

module.exports = requirePermission;
