const bcrypt = require("bcryptjs");
const prisma = require("../prisma");
const { auditedTransaction } = require("../utils/adminAudit");
const { sendTriggeredTemplateEmail } = require("../services/emailService");

const fail = (res, error, message) => {
  console.error(message, error);
  return res.status(500).json({ message });
};
const text = (value) => typeof value === "string" && value.trim().length > 0;
const settingRules = {
  platformName: (value) => typeof value === "string" && value.trim().length > 0 && value.trim().length <= 100,
  contactEmail: (value) => typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()),
  logoDisplay: (value) => typeof value === "boolean",
  passwordLength: (value) => Number.isInteger(Number(value)) && Number(value) >= 8 && Number(value) <= 128,
  passwordExpiryDays: (value) => value === "Never" || (Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 365),
  sessionTimeoutMinutes: (value) => Number.isInteger(Number(value)) && Number(value) >= 5 && Number(value) <= 1440,
  singleSession: (value) => typeof value === "boolean",
  emailNotifications: (value) => typeof value === "boolean",
  platformNotifications: (value) => typeof value === "boolean",
  billingCycle: (value) => ["Monthly", "Quarterly", "Annual"].includes(value),
  renewalReminderDays: (value) => Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 365,
  maintenanceMode: (value) => typeof value === "boolean",
};

const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findFirst({
      where: {
        id: req.user.userId,
        isActive: true,
        roles: { some: { role: "SUPER_ADMIN" } },
      },
      select: { id: true, name: true, email: true, phone: true, avatarUrl: true, createdAt: true },
    });
    if (!user) return res.status(404).json({ message: "Super Admin profile not found" });
    return res.json({ profile: user });
  } catch (error) {
    return fail(res, error, "Failed to fetch Super Admin profile");
  }
};

const updateProfile = async (req, res) => {
  const { name, email, phone, avatarUrl } = req.body || {};
  if (!text(name) || !text(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ message: "A valid name and email are required" });
  }
  if (phone !== undefined && phone !== null && (typeof phone !== "string" || phone.length > 30)) {
    return res.status(400).json({ message: "phone must be a string of 30 characters or fewer" });
  }
  if (avatarUrl !== undefined && avatarUrl !== null && (typeof avatarUrl !== "string" || (avatarUrl && !/^https:\/\//i.test(avatarUrl)))) {
    return res.status(400).json({ message: "avatarUrl must be an HTTPS URL or null" });
  }
  try {
    const profile = await auditedTransaction(req, "SUPER_ADMIN_PROFILE_UPDATED", "User", async (tx) => {
      const before = await tx.user.findUnique({ where: { id: req.user.userId } });
      if (!before || !before.isActive) {
        const error = new Error("Profile not found");
        error.code = "P2025";
        throw error;
      }
      const updated = await tx.user.update({
        where: { id: req.user.userId },
        data: {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone?.trim() || null,
          avatarUrl: avatarUrl?.trim() || null,
        },
        select: { id: true, name: true, email: true, phone: true, avatarUrl: true, createdAt: true },
      });
      return {
        result: updated,
        resourceId: updated.id,
        before: { name: before.name, email: before.email },
        after: { name: updated.name, email: updated.email },
      };
    });
    return res.json({ message: "Profile updated", profile });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Super Admin profile not found" });
    if (error.code === "P2002") return res.status(409).json({ message: "That email address is already in use" });
    return fail(res, error, "Failed to update Super Admin profile");
  }
};

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
    return res.status(400).json({ message: "currentPassword and newPassword are required" });
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({ message: "newPassword must be between 8 and 128 characters" });
  }
  if (currentPassword === newPassword) return res.status(400).json({ message: "Choose a password different from the current password" });
  try {
    const user = await prisma.user.findFirst({
      where: { id: req.user.userId, isActive: true, roles: { some: { role: "SUPER_ADMIN" } } },
      select: { id: true, name: true, email: true, password: true },
    });
    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }
    const password = await bcrypt.hash(newPassword, 12);
    await auditedTransaction(req, "SUPER_ADMIN_PASSWORD_CHANGED", "User", async (tx) => {
      await tx.user.update({ where: { id: user.id }, data: { password } });
      return { result: { id: user.id }, resourceId: user.id };
    });
    await sendTriggeredTemplateEmail({
      trigger: "ACCOUNT_PASSWORD_CHANGED",
      recipientEmail: user.email,
      variables: { name: user.name },
    });
    return res.json({ message: "Password changed successfully" });
  } catch (error) {
    return fail(res, error, "Failed to change password");
  }
};

const getSettings = async (req, res) => {
  try {
    const settings = await prisma.platformSetting.findMany({
      where: { isSecret: false },
      select: { key: true, value: true, updatedAt: true },
      orderBy: { key: "asc" },
    });
    return res.json({
      settings: Object.fromEntries(settings.map(({ key, value }) => [key, value])),
      updatedAt: settings.reduce((latest, item) => item.updatedAt > latest ? item.updatedAt : latest, new Date(0)),
      enforcementNote: "Persisted settings are configuration records. Authentication, session, maintenance and provider behavior are unchanged until their owning services adopt each setting.",
    });
  } catch (error) {
    return fail(res, error, "Failed to fetch platform settings");
  }
};

const updateSettings = async (req, res) => {
  const input = req.body?.settings;
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).length === 0) {
    return res.status(400).json({ message: "A non-empty settings object is required" });
  }
  const invalid = Object.entries(input).find(([key, value]) => !settingRules[key] || !settingRules[key](value));
  if (invalid) return res.status(400).json({ message: `Invalid or unsupported platform setting: ${invalid[0]}` });

  try {
    const saved = await prisma.$transaction(async (tx) => {
      const results = [];
      for (const [key, value] of Object.entries(input)) {
        const before = await tx.platformSetting.findUnique({ where: { key } });
        const setting = await tx.platformSetting.upsert({
          where: { key },
          create: { key, value, updatedById: req.user.userId },
          update: { value, updatedById: req.user.userId },
          select: { key: true, value: true, updatedAt: true },
        });
        await tx.auditLog.create({
          data: {
            actorId: req.user.userId,
            action: "PLATFORM_SETTING_UPDATED",
            resourceType: "PlatformSetting",
            resourceId: key,
            before: before?.value,
            after: value,
            ipAddress: req.ip,
          },
        });
        results.push(setting);
      }
      return results;
    });
    return res.json({
      message: "Platform settings saved",
      settings: Object.fromEntries(saved.map(({ key, value }) => [key, value])),
      enforcementNote: "Persisted settings are configuration records. Authentication, session, maintenance and provider behavior are unchanged until their owning services adopt each setting.",
    });
  } catch (error) {
    return fail(res, error, "Failed to save platform settings");
  }
};

const buildReportSummary = async () => {
  const [
      users,
      activeUsers,
      organisations,
      activeOrganisations,
      courses,
      publishedCourses,
      instructors,
      subscriptions,
      successfulPayments,
      pendingPayments,
      recentActivity,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.organisation.count(),
      prisma.organisation.count({ where: { status: "ACTIVE" } }),
      prisma.course.count(),
      prisma.course.count({ where: { status: "PUBLISHED" } }),
      prisma.user.count({ where: { roles: { some: { role: "INSTRUCTOR" } } } }),
      prisma.organisationSubscription.count({ where: { status: "ACTIVE", endsAt: { gt: new Date() } } }),
      prisma.paymentTransaction.aggregate({ where: { status: "SUCCEEDED" }, _sum: { amount: true }, _count: true }),
      prisma.paymentTransaction.aggregate({ where: { status: "PENDING" }, _sum: { amount: true }, _count: true }),
      prisma.auditLog.findMany({
        take: 100,
        orderBy: { createdAt: "desc" },
        select: { id: true, action: true, resourceType: true, createdAt: true },
      }),
    ]);
  return {
      totals: {
        users,
        activeUsers,
        organisations,
        activeOrganisations,
        courses,
        publishedCourses,
        instructors,
        activeSubscriptions: subscriptions,
        successfulPaymentAmount: successfulPayments._sum.amount?.toString() || "0",
        successfulPayments: successfulPayments._count,
        pendingPaymentAmount: pendingPayments._sum.amount?.toString() || "0",
        pendingPayments: pendingPayments._count,
      },
      recentActivity,
    };
};

const getReportSummary = async (req, res) => {
  try {
    return res.json(await buildReportSummary());
  } catch (error) {
    return fail(res, error, "Failed to generate reports");
  }
};

const exportReport = async (req, res) => {
  const type = req.query.type || "summary";
  if (!["summary", "users", "organisations", "courses", "payments", "subscriptions"].includes(type)) {
    return res.status(400).json({ message: "Unsupported report type" });
  }
  try {
    let rows;
    if (type === "users") {
      rows = await prisma.user.findMany({ select: { id: true, name: true, email: true, isActive: true, createdAt: true, roles: { select: { role: true } } } });
      rows = rows.map((row) => ({ ...row, roles: row.roles.map((item) => item.role).join("|") }));
    } else if (type === "organisations") {
      rows = await prisma.organisation.findMany({ select: { id: true, name: true, type: true, email: true, status: true, createdAt: true } });
    } else if (type === "courses") {
      rows = await prisma.course.findMany({ select: { id: true, title: true, status: true, instructor: { select: { email: true } }, createdAt: true } });
      rows = rows.map((row) => ({ ...row, instructor: row.instructor.email }));
    } else if (type === "payments") {
      rows = await prisma.paymentTransaction.findMany({ select: { id: true, type: true, status: true, amount: true, currency: true, createdAt: true } });
    } else if (type === "subscriptions") {
      rows = await prisma.organisationSubscription.findMany({ select: { id: true, status: true, startsAt: true, endsAt: true, organisation: { select: { name: true } }, plan: { select: { name: true } } } });
      rows = rows.map((row) => ({ ...row, organisation: row.organisation.name, plan: row.plan.name }));
    } else {
      rows = [(await buildReportSummary()).totals];
    }
    const columns = rows.length ? Object.keys(rows[0]) : ["message"];
    const csv = [
      columns.join(","),
      ...rows.map((row) => columns.map((column) => {
        const value = row[column];
        const raw = value instanceof Date ? value.toISOString() : value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
        return `"${raw.replace(/"/g, '""')}"`;
      }).join(",")),
    ].join("\r\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="nexora-${type}-report.csv"`);
    return res.send(csv);
  } catch (error) {
    return fail(res, error, "Failed to export report");
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getSettings,
  updateSettings,
  getReportSummary,
  exportReport,
};
