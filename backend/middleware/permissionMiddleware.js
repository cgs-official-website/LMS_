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

        // Organisation features are subscription-controlled: in addition to the
        // role permission and active membership, the organisation must hold an
        // ACTIVE subscription on an ACTIVE plan that includes this role's panel.
        // This check is read-only — it never modifies RolePermission grants, so
        // upgrades restore access automatically while downgrades only suspend it.
        const panelKey = definition.role.toLowerCase();
        const now = new Date();
        const entitlement = await prisma.organisationSubscription.findFirst({
          where: {
            organisationId: scope.organisationId,
            status: "ACTIVE",
            startsAt: { lte: now },
            endsAt: { gt: now },
            plan: {
              status: "ACTIVE",
              includedPanels: { has: panelKey },
            },
          },
          select: { id: true },
        });

        if (!entitlement) {
          return res.status(403).json({
            message: "An active subscription entitlement is required for this organisation feature",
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
