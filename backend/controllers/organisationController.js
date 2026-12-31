
const prisma = require("../prisma");

const validTypes = [
  "SCHOOL",
  "COLLEGE",
  "TRAINING_INSTITUTE",
  "CORPORATE",
];

const validStatuses = ["PENDING", "ACTIVE", "INACTIVE", "SUSPENDED"];

// Panels an organisation can be configured to offer. Independent of
// subscription plans — plans only control usage entitlements. The
// Organisation Admin panel is always enabled and cannot be removed.
const ORGANISATION_PANEL_KEYS = ["student", "learner", "teacher", "instructor", "organisation_admin"];
const ALWAYS_ENABLED_PANEL = "organisation_admin";

const normalizeEnabledPanels = (value) => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.some((panel) => typeof panel !== "string" || !ORGANISATION_PANEL_KEYS.includes(panel))) {
    return null;
  }
  return [...new Set([...value, ALWAYS_ENABLED_PANEL])];
};

const createAuditLog = (transaction, req, action, resourceType, resourceId, after, organisationId) =>
  transaction.auditLog.create({
    data: {
      actorId: req.user.userId,
      action,
      resourceType,
      resourceId,
      after,
      organisationId: organisationId || null,
      ipAddress: req.ip,
    },
  });

// GET all organisations
const getOrganisations = async (req, res) => {
  try {
    const organisations = await prisma.organisation.findMany({
      include: {
        memberships: {
          where: { status: "ACTIVE" },
          select: {
            id: true,
            userId: true,
            roleAssignments: { select: { role: true } },
            user: { select: { id: true, name: true, email: true } },
          },
        },
        subscriptions: {
          take: 1,
          orderBy: { createdAt: "desc" },
          include: {
            plan: { include: { courses: { include: { course: { select: { id: true, title: true } } } } } },
            payments: { select: { id: true, status: true, amount: true, createdAt: true } },
            history: { orderBy: { createdAt: "desc" } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ organisations });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch organisations" });
  }
};

// GET one organisation
const getOrganisationById = async (req, res) => {
  try {
    const organisation = await prisma.organisation.findUnique({
      where: { id: req.params.id },
      include: {
        memberships: {
          where: { status: "ACTIVE" },
          include: { user: { select: { id: true, name: true, email: true } }, roleAssignments: true },
        },
        subscriptions: {
          orderBy: { createdAt: "desc" },
          include: {
            plan: { include: { courses: { include: { course: { select: { id: true, title: true } } } } } },
            payments: { select: { id: true, status: true, amount: true, createdAt: true } },
            history: { orderBy: { createdAt: "desc" } },
          },
        },
      },
    });

    if (!organisation) {
      return res.status(404).json({ message: "Organisation not found" });
    }

    res.json({ organisation });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch organisation" });
  }
};

// CREATE organisation
const createOrganisation = async (req, res) => {
  const { name, type, email, phone, registrationNumber, address } = req.body || {};
  const subscriptionInput = req.body?.subscription;

  if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim() || typeof type !== "string") {
    return res.status(400).json({
      message: "Name, type and email are required",
    });
  }

  if (!validTypes.includes(type)) {
    return res.status(400).json({ message: "Invalid organisation type" });
  }
  if ([phone, registrationNumber, address].some((value) => value != null && typeof value !== "string")) {
    return res.status(400).json({ message: "Optional organisation contact fields must be strings" });
  }

  const enabledPanels = normalizeEnabledPanels(req.body?.enabledPanels);
  if (enabledPanels === null) {
    return res.status(400).json({ message: "enabledPanels must be an array of supported panel keys" });
  }

  let subscriptionDates = null;
  let seatsAllocated = null;
  if (subscriptionInput !== undefined) {
    if (!subscriptionInput || typeof subscriptionInput !== "object" || Array.isArray(subscriptionInput)) {
      return res.status(400).json({ message: "subscription must be an object" });
    }
    const startsAt = new Date(subscriptionInput.startsAt);
    const endsAt = new Date(subscriptionInput.endsAt);
    if (typeof subscriptionInput.planId !== "string" || !subscriptionInput.planId.trim() || Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt) {
      return res.status(400).json({ message: "subscription requires a planId and valid start/end dates" });
    }
    if (subscriptionInput.seatsAllocated != null) {
      seatsAllocated = Number(subscriptionInput.seatsAllocated);
      if (!Number.isInteger(seatsAllocated) || seatsAllocated < 1) {
        return res.status(400).json({ message: "subscription.seatsAllocated must be a positive whole number" });
      }
    }
    subscriptionDates = { startsAt, endsAt };
  }

  try {
    const result = await prisma.$transaction(async (transaction) => {
      let plan = null;
      if (subscriptionInput) {
        plan = await transaction.subscriptionPlan.findUnique({
          where: { id: subscriptionInput.planId.trim() },
        });
        if (!plan || plan.status !== "ACTIVE") {
          const error = new Error("An active organisation subscription plan is required");
          error.code = "INVALID_PLAN";
          throw error;
        }
        if (plan.maxSeats !== null && seatsAllocated !== null && seatsAllocated > plan.maxSeats) {
          const error = new Error("The requested seat allocation exceeds the plan limit");
          error.code = "SEAT_LIMIT";
          throw error;
        }
      }

      const organisation = await transaction.organisation.create({
        data: {
          name: name.trim(),
          type,
          email: email.trim().toLowerCase(),
          phone: phone?.trim() || null,
          registrationNumber: registrationNumber?.trim() || null,
          address: address?.trim() || null,
          ...(enabledPanels ? { enabledPanels } : {}),
        },
      });

      let subscription = null;
      if (plan) {
        subscription = await transaction.organisationSubscription.create({
          data: {
            organisationId: organisation.id,
            planId: plan.id,
            startsAt: subscriptionDates.startsAt,
            endsAt: subscriptionDates.endsAt,
            seatsAllocated,
            status: "PENDING",
            history: {
              create: {
                status: "PENDING",
                changedById: req.user.userId,
                note: "Awaiting verified payment",
              },
            },
          },
        });
        await createAuditLog(transaction, req, "ORGANISATION_SUBSCRIPTION_CREATED", "OrganisationSubscription", subscription.id, { status: "PENDING", planId: plan.id }, organisation.id);
      }
      await createAuditLog(transaction, req, "ORGANISATION_CREATED", "Organisation", organisation.id, { name: organisation.name, type: organisation.type }, organisation.id);
      return { organisation, subscription };
    });

    res.status(201).json({
      message: "Organisation created successfully",
      ...result,
    });
  } catch (error) {
    if (error.code === "INVALID_PLAN") {
      return res.status(400).json({ message: error.message });
    }
    if (error.code === "SEAT_LIMIT") {
      return res.status(400).json({ message: error.message });
    }
    if (error.code === "P2002") {
  console.error("DUPLICATE FIELD:", error.meta?.target);

  return res.status(409).json({
    message: "Duplicate field detected",
    field: error.meta?.target,
  });
}
    console.error(error);
    res.status(500).json({ message: "Failed to create organisation" });
  }
};

// UPDATE organisation details
const updateOrganisation = async (req, res) => {
  try {
    const { name, type, email, phone, registrationNumber, address } = req.body;

    if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim() || typeof type !== "string") {
      return res.status(400).json({
        message: "Name, type and email are required",
      });
    }

    if (!validTypes.includes(type)) {
      return res.status(400).json({ message: "Invalid organisation type" });
    }
    if ([phone, registrationNumber, address].some((value) => value != null && typeof value !== "string")) {
      return res.status(400).json({ message: "Optional organisation contact fields must be strings" });
    }

    const enabledPanels = normalizeEnabledPanels(req.body?.enabledPanels);
    if (enabledPanels === null) {
      return res.status(400).json({ message: "enabledPanels must be an array of supported panel keys" });
    }

    const organisation = await prisma.$transaction(async (transaction) => {
      const before = await transaction.organisation.findUnique({ where: { id: req.params.id } });
      if (!before) {
        const error = new Error("Organisation not found");
        error.code = "P2025";
        throw error;
      }
      const updated = await transaction.organisation.update({
        where: { id: req.params.id },
        data: {
          name: name.trim(),
          type,
          email: email.trim().toLowerCase(),
          phone: phone?.trim() || null,
          registrationNumber: registrationNumber?.trim() || null,
          address: address?.trim() || null,
          ...(enabledPanels ? { enabledPanels } : {}),
        },
      });
      await transaction.auditLog.create({
        data: {
          actorId: req.user.userId,
          organisationId: updated.id,
          action: "ORGANISATION_UPDATED",
          resourceType: "Organisation",
          resourceId: updated.id,
          before: { name: before.name, email: before.email, status: before.status, enabledPanels: before.enabledPanels },
          after: { name: updated.name, email: updated.email, status: updated.status, enabledPanels: updated.enabledPanels },
          ipAddress: req.ip,
        },
      });
      return updated;
    });

    res.json({ message: "Organisation updated successfully", organisation });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Organisation not found" });
    }
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "Email or registration number already exists",
      });
    }
    console.error(error);
    res.status(500).json({ message: "Failed to update organisation" });
  }
};

// UPDATE organisation status
const updateOrganisationStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid organisation status" });
    }

    const organisation = await prisma.$transaction(async (transaction) => {
      const before = await transaction.organisation.findUnique({ where: { id: req.params.id } });
      if (!before) {
        const error = new Error("Organisation not found");
        error.code = "P2025";
        throw error;
      }
      const updated = await transaction.organisation.update({ where: { id: req.params.id }, data: { status } });
      await transaction.auditLog.create({
        data: {
          actorId: req.user.userId,
          organisationId: updated.id,
          action: "ORGANISATION_STATUS_UPDATED",
          resourceType: "Organisation",
          resourceId: updated.id,
          before: { status: before.status },
          after: { status },
          ipAddress: req.ip,
        },
      });
      return updated;
    });

    res.json({ message: "Organisation status updated", organisation });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Organisation not found" });
    }
    console.error(error);
    res.status(500).json({ message: "Failed to update organisation status" });
  }
};

module.exports = {
  getOrganisations,
  getOrganisationById,
  createOrganisation,
  updateOrganisation,
  updateOrganisationStatus,
};
