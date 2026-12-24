const prisma = require("../prisma");

// Creates a persistent in-app notification for every active SUPER_ADMIN user.
// Safe to call after a successful mutation; failures are logged, not thrown,
// so a notification problem never blocks the underlying business action.
const notifySuperAdmins = async ({ title, message, category = "PLATFORM", organisationId = null }) => {
  try {
    const admins = await prisma.userRoleAssignment.findMany({
      where: { role: "SUPER_ADMIN", user: { isActive: true } },
      select: { userId: true },
    });

    const recipientIds = [...new Set(admins.map((admin) => admin.userId))];
    if (!recipientIds.length) return null;

    return await prisma.notification.create({
      data: {
        targetType: "ROLE",
        targetRole: "SUPER_ADMIN",
        organisationId,
        title: title.trim(),
        message: message.trim(),
        category,
        recipients: {
          createMany: {
            data: recipientIds.map((userId) => ({ userId })),
          },
        },
      },
    });
  } catch (error) {
    console.error("Failed to notify super admins:", error.message);
    return null;
  }
};

module.exports = { notifySuperAdmins };
