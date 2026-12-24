const prisma = require("../prisma");
const {
  MANAGED_PERMISSION_ROLES,
  ROLE_PERMISSION_CATALOG,
} = require("../permissions/permissionCatalog");

const getRolePermissions = async (req, res) => {
  try {
    const grants = await prisma.rolePermission.findMany({
      where: { role: { in: MANAGED_PERMISSION_ROLES } },
      select: {
        role: true,
        permissionKey: true,
      },
    });
    const grantsByRole = new Map(
      MANAGED_PERMISSION_ROLES.map((role) => [role, new Set()]),
    );

    grants.forEach(({ role, permissionKey }) => {
      grantsByRole.get(role)?.add(permissionKey);
    });

    const roles = MANAGED_PERMISSION_ROLES.map((role) => ({
      role,
      label: ROLE_PERMISSION_CATALOG[role].label,
      permissions: ROLE_PERMISSION_CATALOG[role].permissions.map((permission) => ({
        ...permission,
        granted: grantsByRole.get(role).has(permission.key),
      })),
    }));

    return res.status(200).json({ roles });
  } catch (error) {
    console.error("Get role permissions error:", error);
    return res.status(500).json({
      message: "Unable to retrieve role permissions",
    });
  }
};

const updateRolePermissions = async (req, res) => {
  const { role } = req.params;
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const { permissionKeys } = body;

  if (!MANAGED_PERMISSION_ROLES.includes(role)) {
    return res.status(400).json({
      message: "Invalid or unmanaged role",
    });
  }

  if (!Array.isArray(permissionKeys)) {
    return res.status(400).json({
      message: "permissionKeys must be an array",
    });
  }

  const validKeys = new Set(
    ROLE_PERMISSION_CATALOG[role].permissions.map((permission) => permission.key),
  );
  const invalidKeys = permissionKeys.filter((key) => (
    typeof key !== "string" || !validKeys.has(key)
  ));

  if (invalidKeys.length > 0) {
    return res.status(400).json({
      message: "One or more permission keys are invalid for this role",
      invalidKeys,
    });
  }

  if (new Set(permissionKeys).size !== permissionKeys.length) {
    return res.status(400).json({
      message: "permissionKeys must not contain duplicates",
    });
  }

  const normalizedKeys = [...permissionKeys].sort();

  try {
    await prisma.$transaction(async (transaction) => {
      const previousGrants = await transaction.rolePermission.findMany({
        where: { role },
        select: { permissionKey: true },
        orderBy: { permissionKey: "asc" },
      });

      await transaction.rolePermission.deleteMany({
        where: { role },
      });

      if (normalizedKeys.length > 0) {
        await transaction.rolePermission.createMany({
          data: normalizedKeys.map((permissionKey) => ({ role, permissionKey })),
        });
      }

      await transaction.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "ROLE_PERMISSIONS_UPDATED",
          resourceType: "ROLE_PERMISSION",
          resourceId: role,
          before: {
            permissionKeys: previousGrants.map((grant) => grant.permissionKey),
          },
          after: {
            permissionKeys: normalizedKeys,
          },
          metadata: { role },
          ipAddress: req.ip,
        },
      });
    }, { isolationLevel: "Serializable" });

    const grants = await prisma.rolePermission.findMany({
      where: { role },
      select: { permissionKey: true },
    });
    const grantedKeys = new Set(grants.map((grant) => grant.permissionKey));

    return res.status(200).json({
      message: "Role permissions updated successfully",
      role: {
        role,
        label: ROLE_PERMISSION_CATALOG[role].label,
        permissions: ROLE_PERMISSION_CATALOG[role].permissions.map((permission) => ({
          ...permission,
          granted: grantedKeys.has(permission.key),
        })),
      },
    });
  } catch (error) {
    console.error("Update role permissions error:", error);
    return res.status(500).json({
      message: "Unable to update role permissions",
    });
  }
};

// Returns the effective permission keys for the authenticated user across all
// of their managed role assignments. Used by portals for UI gating; the
// backend middleware remains the authoritative enforcement layer.
const getMyPermissions = async (req, res) => {
  try {
    const assignments = await prisma.userRoleAssignment.findMany({
      where: {
        userId: req.user.userId,
        role: { in: MANAGED_PERMISSION_ROLES },
      },
      select: { role: true },
    });

    const roles = [...new Set(assignments.map((item) => item.role))]
      .filter((role) => MANAGED_PERMISSION_ROLES.includes(role));
    if (!roles.length) {
      return res.json({ roles: [], permissions: [] });
    }

    const grants = await prisma.rolePermission.findMany({
      where: { role: { in: roles } },
      select: { role: true, permissionKey: true },
    });

    const permissionsByRole = new Map(roles.map((role) => [role, []]));
    grants.forEach(({ role, permissionKey }) => {
      permissionsByRole.get(role)?.push(permissionKey);
    });

    return res.json({
      roles,
      permissions: [...new Set(grants.map((grant) => grant.permissionKey))].sort(),
      permissionsByRole: Object.fromEntries(permissionsByRole),
    });
  } catch (error) {
    console.error("Get my permissions error:", error);
    return res.status(500).json({ message: "Unable to retrieve permissions" });
  }
};

module.exports = {
  getMyPermissions,
  getRolePermissions,
  updateRolePermissions,
};
