
const prisma = require("../prisma");

const ALLOWED_ROLES = ["TEACHER", "STUDENT"];

// Get permissions for the logged-in Organisation Admin's organisation
const getOrganisationPermissions = async (req, res) => {
  try {
    const userId = req.user.userId;

    const assignment = await prisma.organisationAdminAssignment.findUnique({
      where: { userId },
      include: { organisation: true },
    });

    if (!assignment) {
      return res.status(404).json({
        message: "No organisation assigned to this admin",
      });
    }

    if (!assignment.organisation.isActive) {
      return res.status(403).json({
        message: "This organisation is inactive",
      });
    }

    const records = await prisma.organisationRolePermission.findMany({
      where: {
        organisationId: assignment.organisationId,
      },
    });

    const permissions = {
      Teacher: {},
      Student: {},
    };

    records.forEach((record) => {
      const key = record.role === "TEACHER" ? "Teacher" : "Student";
      permissions[key] = record.permissions;
    });

    return res.status(200).json({
      message: "Permissions retrieved successfully",
      permissions,
    });
  } catch (error) {
    console.error("Get organisation permissions error:", error);
    return res.status(500).json({
      message: "Unable to retrieve permissions",
    });
  }
};

// Save permissions for one role
const saveOrganisationPermissions = async (req, res) => {
  try {
    const userId = req.user.userId;
    const role = req.params.role;
    const permissions = req.body.permissions;

    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({
        message: "Only TEACHER and STUDENT permissions can be managed",
      });
    }

    if (
      !permissions ||
      typeof permissions !== "object" ||
      Array.isArray(permissions)
    ) {
      return res.status(400).json({
        message: "A valid permissions object is required",
      });
    }

    const assignment = await prisma.organisationAdminAssignment.findUnique({
      where: { userId },
      include: { organisation: true },
    });

    if (!assignment) {
      return res.status(404).json({
        message: "No organisation assigned to this admin",
      });
    }

    if (!assignment.organisation.isActive) {
      return res.status(403).json({
        message: "This organisation is inactive",
      });
    }

    const saved = await prisma.organisationRolePermission.upsert({
      where: {
        organisationId_role: {
          organisationId: assignment.organisationId,
          role,
        },
      },
      update: {
        permissions,
      },
      create: {
        organisationId: assignment.organisationId,
        role,
        permissions,
      },
    });

    return res.status(200).json({
      message: `${role} permissions saved successfully`,
      permission: saved,
    });
  } catch (error) {
    console.error("Save organisation permissions error:", error);
    return res.status(500).json({
      message: "Unable to save permissions",
    });
  }
};

module.exports = {
  getOrganisationPermissions,
  saveOrganisationPermissions,
};
