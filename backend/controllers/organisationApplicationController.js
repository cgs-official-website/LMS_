const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const prisma = require("../prisma");
const { sendTriggeredTemplateEmail } = require("../services/emailService");
const { notifySuperAdmins } = require("../services/platformNotifications");

const ACTIVATE_TOKEN_PURPOSE = "org_admin_activation";
const ACTIVATION_TOKEN_TTL = "72h";

const ACTIVE_APPLICATION_STATUSES = ["PENDING", "UNDER_REVIEW", "APPROVED", "PAYMENT_PENDING"];
const ORG_TYPES = ["SCHOOL", "COLLEGE", "UNIVERSITY", "TRAINING_INSTITUTE", "CORPORATE", "OTHER"];

const frontendUrl = () =>
  (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");

const buildActivationLink = (userId, applicationId, nonce) => {
  const token = jwt.sign(
    { purpose: ACTIVATE_TOKEN_PURPOSE, userId, applicationId, nonce },
    process.env.JWT_SECRET,
    { expiresIn: ACTIVATION_TOKEN_TTL }
  );
  return `${frontendUrl()}/activate-organisation-admin?token=${encodeURIComponent(token)}`;
};

const fail = (res, error, message) => {
  console.error(message, error);
  return res.status(500).json({ message });
};

const isEmail = (value) =>
  typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const text = (value) => typeof value === "string" && value.trim().length > 0;

const optionalText = (value, max = 500) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;

const optionalInt = (value, max) => {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > max) return undefined;
  return parsed;
};

// Public: submit an organisation application. Persisted as an
// OrganisationApplication; Super Admins are notified and the applicant gets a
// confirmation email. No account is created here.
const submitApplication = async (req, res) => {
  const body = req.body || {};
  const {
    organisationName,
    organisationType,
    registrationNumber,
    website,
    country,
    address,
    contactName,
    designation,
    email,
    phone,
    expectedStudents,
    expectedTeachers,
    interestedPlanId,
    message,
  } = body;

  if (
    typeof organisationName !== "string" ||
    !organisationName.trim() ||
    organisationName.trim().length > 200 ||
    typeof contactName !== "string" ||
    !contactName.trim() ||
    contactName.trim().length > 200 ||
    !isEmail(email) ||
    !ORG_TYPES.includes(organisationType)
  ) {
    return res.status(400).json({
      message: "Organisation name, type, contact name, valid email and organisation type are required",
    });
  }

  const students = optionalInt(expectedStudents, 1000000);
  const teachers = optionalInt(expectedTeachers, 1000000);
  if (students === undefined || teachers === undefined) {
    return res.status(400).json({ message: "Expected counts must be whole numbers" });
  }

  if (website !== undefined && website !== null && website !== "" && typeof website !== "string") {
    return res.status(400).json({ message: "website must be a string" });
  }
  if (interestedPlanId !== undefined && interestedPlanId !== null && interestedPlanId !== "" && typeof interestedPlanId !== "string") {
    return res.status(400).json({ message: "interestedPlanId must be a plan identifier" });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    // One open application per email prevents accidental duplicate submissions.
    const existing = await prisma.organisationApplication.findFirst({
      where: { email: normalizedEmail, status: { in: ACTIVE_APPLICATION_STATUSES } },
      select: { id: true, applicationNumber: true },
    });
    if (existing) {
      return res.status(409).json({
        message: "An organisation application is already in progress for this email",
        applicationNumber: existing.applicationNumber,
      });
    }

    let interestedPlan = null;
    if (interestedPlanId) {
      interestedPlan = await prisma.subscriptionPlan.findFirst({
        where: { id: interestedPlanId.trim(), status: "ACTIVE" },
        select: { id: true },
      });
      if (!interestedPlan) {
        return res.status(400).json({ message: "The selected plan is not available" });
      }
    }

    const applicationNumber = `OA-${Date.now()}-${Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0")}`;

    const application = await prisma.organisationApplication.create({
      data: {
        applicationNumber,
        organisationName: organisationName.trim(),
        organisationType,
        registrationNumber: optionalText(registrationNumber, 100),
        website: optionalText(website, 300),
        country: optionalText(country, 100),
        address: optionalText(address, 1000),
        contactName: contactName.trim(),
        designation: optionalText(designation, 120),
        email: normalizedEmail,
        phone: optionalText(phone, 30),
        expectedStudents: students,
        expectedTeachers: teachers,
        interestedPlanId: interestedPlan?.id || null,
        message: optionalText(message, 5000),
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: null,
        action: "ORGANISATION_APPLICATION_SUBMITTED",
        resourceType: "OrganisationApplication",
        resourceId: application.id,
        after: { applicationNumber, email: normalizedEmail, organisationName: application.organisationName },
        ipAddress: req.ip,
      },
    });

    await sendTriggeredTemplateEmail({
      trigger: "ORGANISATION_APPLICATION_RECEIVED",
      recipientEmail: application.email,
      variables: {
        contactName: application.contactName,
        organisationName: application.organisationName,
        applicationNumber,
      },
    });

    await notifySuperAdmins({
      title: "New organisation application",
      message: `${application.organisationName} (${application.contactName}, ${normalizedEmail}) submitted organisation application ${applicationNumber}.`,
      category: "ORGANISATION",
    });

    return res.status(201).json({
      message: "Your organisation application has been received.",
      application: {
        id: application.id,
        applicationNumber,
        status: application.status,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ message: "This application has already been submitted" });
    }
    return fail(res, error, "Failed to submit organisation application");
  }
};

// Super Admin: list applications
const listApplications = async (req, res) => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status.trim() : null;
    const applications = await prisma.organisationApplication.findMany({
      where: status ? { status } : {},
      orderBy: { createdAt: "desc" },
      include: {
        plan: { select: { id: true, name: true, price: true, billingPeriod: true } },
        organisation: { select: { id: true, name: true, status: true } },
        subscription: { select: { id: true, status: true } },
        reviewedBy: { select: { id: true, name: true } },
      },
    });
    return res.json({ applications });
  } catch (error) {
    return fail(res, error, "Failed to fetch organisation applications");
  }
};

// Super Admin: application detail + audit history
const getApplication = async (req, res) => {
  try {
    const application = await prisma.organisationApplication.findUnique({
      where: { id: req.params.id },
      include: {
        plan: true,
        reviewedBy: { select: { id: true, name: true, email: true } },
        organisation: { select: { id: true, name: true, status: true, email: true } },
        subscription: {
          select: {
            id: true,
            status: true,
            startsAt: true,
            endsAt: true,
            seatsAllocated: true,
            plan: { select: { id: true, name: true, price: true } },
            payments: {
              where: { status: "SUCCEEDED" },
              select: { id: true, amount: true, currency: true, providerReference: true, createdAt: true },
            },
          },
        },
        adminUser: { select: { id: true, name: true, email: true, isActive: true } },
      },
    });
    if (!application) return res.status(404).json({ message: "Application not found" });

    const history = await prisma.auditLog.findMany({
      where: { resourceType: "OrganisationApplication", resourceId: application.id },
      orderBy: { createdAt: "asc" },
      select: { id: true, action: true, actorId: true, before: true, after: true, createdAt: true },
    });

    return res.json({ application, history });
  } catch (error) {
    return fail(res, error, "Failed to fetch organisation application");
  }
};

// Super Admin: move an application through review (UNDER_REVIEW / APPROVED /
// REJECTED). Approval sends the applicant next-step instructions; rejection
// requires a reason and sends a professional rejection email.
const reviewApplication = async (req, res) => {
  const { status, rejectionReason } = req.body || {};
  const allowed = ["UNDER_REVIEW", "APPROVED", "REJECTED"];

  if (!allowed.includes(status)) {
    return res.status(400).json({ message: "Status must be UNDER_REVIEW, APPROVED or REJECTED" });
  }
  if (status === "REJECTED" && (typeof rejectionReason !== "string" || !rejectionReason.trim())) {
    return res.status(400).json({ message: "A rejection reason is required" });
  }

  const reviewable = ["PENDING", "UNDER_REVIEW"];

  try {
    const application = await prisma.$transaction(async (tx) => {
      const existing = await tx.organisationApplication.findUnique({
        where: { id: req.params.id },
      });
      if (!existing) {
        const error = new Error("Application not found");
        error.code = "NOT_FOUND";
        throw error;
      }
      if (!reviewable.includes(existing.status)) {
        const error = new Error("Only pending or under-review applications can be reviewed");
        error.code = "INVALID_STATUS";
        throw error;
      }

      const updated = await tx.organisationApplication.update({
        where: { id: existing.id },
        data: {
          status,
          reviewedById: req.user.userId,
          reviewedAt: new Date(),
          rejectionReason: status === "REJECTED" ? rejectionReason.trim() : existing.rejectionReason,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: `ORGANISATION_APPLICATION_${status}`,
          resourceType: "OrganisationApplication",
          resourceId: existing.id,
          before: { status: existing.status },
          after: { status: updated.status },
          metadata: status === "REJECTED" ? { rejectionReason: rejectionReason.trim() } : undefined,
          ipAddress: req.ip,
        },
      });

      return updated;
    });

    try {
      if (status === "APPROVED") {
        await sendTriggeredTemplateEmail({
          trigger: "ORGANISATION_APPLICATION_APPROVED",
          recipientEmail: application.email,
          variables: {
            contactName: application.contactName,
            organisationName: application.organisationName,
            applicationNumber: application.applicationNumber,
          },
        });
      } else if (status === "REJECTED") {
        await sendTriggeredTemplateEmail({
          trigger: "ORGANISATION_APPLICATION_REJECTED",
          recipientEmail: application.email,
          variables: {
            contactName: application.contactName,
            organisationName: application.organisationName,
            rejectionReason: rejectionReason.trim(),
          },
        });
      }
    } catch (emailError) {
      console.error("Organisation application email failed:", emailError.message);
    }

    if (status !== "UNDER_REVIEW") {
      await notifySuperAdmins({
        title: `Organisation application ${status.toLowerCase().replaceAll("_", " ")}`,
        message: `${application.organisationName} (${application.applicationNumber}) was ${status.toLowerCase().replaceAll("_", " ")}${status === "REJECTED" ? ` — ${rejectionReason.trim()}` : ""}.`,
        category: "ORGANISATION",
      });
    }

    return res.json({ message: "Application updated", application });
  } catch (error) {
    if (error.code === "NOT_FOUND") return res.status(404).json({ message: error.message });
    if (error.code === "INVALID_STATUS") return res.status(409).json({ message: error.message });
    return fail(res, error, "Failed to review organisation application");
  }
};

// Super Admin: provision the organisation record and a PENDING subscription
// for an APPROVED application. The organisation stays PENDING and the
// subscription awaits verified payment before activation.
const setupOrganisation = async (req, res) => {
  const { planId, startsAt, endsAt, seatsAllocated } = req.body || {};
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const seats = seatsAllocated == null || seatsAllocated === "" ? null : Number(seatsAllocated);

  if (!text(planId) || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return res.status(400).json({ message: "Valid planId, startsAt and endsAt are required" });
  }

  try {
    const application = await prisma.organisationApplication.findUnique({
      where: { id: req.params.id },
    });
    if (!application) return res.status(404).json({ message: "Application not found" });
    if (application.status !== "APPROVED") {
      return res.status(409).json({ message: "Only approved applications can be set up for subscription" });
    }
    if (application.organisationId || application.subscriptionId) {
      return res.status(409).json({ message: "This application already has an organisation and subscription" });
    }

    const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId.trim() } });
    if (!plan || plan.status !== "ACTIVE") {
      return res.status(400).json({ message: "An active subscription plan is required" });
    }
    if (!Number.isInteger(plan.maxSeats) || plan.maxSeats < 1
      || !Number.isInteger(plan.storageLimitGb) || plan.storageLimitGb < 1) {
      return res.status(400).json({
        message: "Update the plan with a valid capacity and storage allowance before assigning it",
      });
    }

    const finalSeats = seats ?? plan.maxSeats;
    if (!Number.isInteger(finalSeats) || finalSeats < 1 || finalSeats > plan.maxSeats) {
      return res.status(400).json({ message: "seatsAllocated must be between 1 and the plan seat limit" });
    }

    const orgType = ORG_TYPES.includes(application.organisationType)
      ? application.organisationType
      : "OTHER";

    const result = await prisma.$transaction(async (tx) => {
      // Prevent duplicate organisations by unique email and registration number.
      const emailOwner = await tx.organisation.findUnique({
        where: { email: application.email },
        select: { id: true },
      });
      if (emailOwner) {
        const error = new Error("An organisation with this email already exists");
        error.code = "DUPLICATE_ORGANISATION";
        throw error;
      }
      if (application.registrationNumber) {
        const regOwner = await tx.organisation.findUnique({
          where: { registrationNumber: application.registrationNumber },
          select: { id: true },
        });
        if (regOwner) {
          const error = new Error("An organisation with this registration number already exists");
          error.code = "DUPLICATE_ORGANISATION";
          throw error;
        }
      }

      const organisation = await tx.organisation.create({
        data: {
          name: application.organisationName,
          type: orgType,
          email: application.email,
          phone: application.phone,
          registrationNumber: application.registrationNumber,
          address: [application.address, application.country].filter(Boolean).join(", ") || null,
          status: "PENDING",
        },
      });

      const subscription = await tx.organisationSubscription.create({
        data: {
          organisationId: organisation.id,
          planId: plan.id,
          startsAt: start,
          endsAt: end,
          seatsAllocated: finalSeats,
          status: "PENDING",
          history: { create: { status: "PENDING", note: `Created from organisation application ${application.applicationNumber}` } },
        },
      });

      const updated = await tx.organisationApplication.update({
        where: { id: application.id },
        data: {
          status: "PAYMENT_PENDING",
          organisationId: organisation.id,
          subscriptionId: subscription.id,
          reviewedById: req.user.userId,
          reviewedAt: new Date(),
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "ORGANISATION_APPLICATION_SETUP",
          resourceType: "OrganisationApplication",
          resourceId: application.id,
          after: {
            status: "PAYMENT_PENDING",
            organisationId: organisation.id,
            subscriptionId: subscription.id,
            planId: plan.id,
          },
          ipAddress: req.ip,
        },
      });

      return { organisation, subscription, application: updated };
    });

    await notifySuperAdmins({
      title: "Organisation awaiting subscription payment",
      message: `${application.organisationName} (${application.applicationNumber}) was approved and set up on the ${plan.name} plan. Awaiting verified payment before activation.`,
      category: "SUBSCRIPTION",
      organisationId: result.organisation.id,
    });

    return res.status(201).json({
      message: "Organisation created and subscription pending verified payment",
      application: result.application,
      organisation: { id: result.organisation.id, name: result.organisation.name, status: result.organisation.status },
      subscription: { id: result.subscription.id, status: result.subscription.status, planId: plan.id },
    });
  } catch (error) {
    if (error.code === "DUPLICATE_ORGANISATION") return res.status(409).json({ message: error.message });
    return fail(res, error, "Failed to set up organisation");
  }
};

// Super Admin: activate the organisation after verified payment. Verifies
// server-side that SUCCEEDED subscription payments cover the plan price,
// then activates the organisation, subscription and admin account in one
// transaction. The admin sets their password via a signed activation link —
// no plaintext password is ever sent.
const activateOrganisation = async (req, res) => {
  try {
    const application = await prisma.organisationApplication.findUnique({
      where: { id: req.params.id },
      include: {
        subscription: {
          include: {
            plan: true,
            payments: { where: { status: "SUCCEEDED", type: "ORGANISATION_SUBSCRIPTION" } },
          },
        },
        organisation: true,
      },
    });

    if (!application) return res.status(404).json({ message: "Application not found" });
    if (application.status === "ACTIVATED") {
      return res.status(409).json({ message: "This application is already activated" });
    }
    if (application.status !== "PAYMENT_PENDING" || !application.subscription || !application.organisation) {
      return res.status(409).json({ message: "Only applications awaiting payment can be activated" });
    }

    const { subscription, organisation } = application;
    const planPrice = subscription.plan?.price === null || subscription.plan?.price === undefined
      ? null
      : Number(subscription.plan.price);
    const totalPaid = subscription.payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

    if (subscription.status === "ACTIVE" || organisation.status === "ACTIVE") {
      return res.status(409).json({ message: "The organisation or subscription is already active" });
    }
    if (planPrice !== null && totalPaid < planPrice) {
      return res.status(409).json({
        message: "Verified payments do not cover the plan price; record the subscription payment first",
      });
    }
    if (planPrice === null && subscription.payments.length === 0) {
      return res.status(409).json({ message: "A verified subscription payment is required before activation" });
    }

    const result = await prisma.$transaction(async (tx) => {
      // Re-check payment coverage inside the transaction to stay safe against
      // concurrent payment updates.
      const freshPayments = await tx.paymentTransaction.findMany({
        where: { subscriptionId: subscription.id, status: "SUCCEEDED", type: "ORGANISATION_SUBSCRIPTION" },
        select: { amount: true },
      });
      const freshTotal = freshPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
      if (planPrice !== null && freshTotal < planPrice) {
        const error = new Error("Verified payments do not cover the plan price");
        error.code = "PAYMENT_REQUIRED";
        throw error;
      }
      if (planPrice === null && freshPayments.length === 0) {
        const error = new Error("A verified subscription payment is required before activation");
        error.code = "PAYMENT_REQUIRED";
        throw error;
      }

      const existingAdmin = await tx.user.findUnique({
        where: { email: application.email },
        select: { id: true, isActive: true, roles: { select: { role: true } } },
      });

      let admin = existingAdmin;
      let activationLink = null;
      let activationNonce = null;
      let accountCreated = false;

      if (existingAdmin) {
        await tx.userRoleAssignment.upsert({
          where: { userId_role: { userId: existingAdmin.id, role: "ORGANISATION_ADMIN" } },
          update: {},
          create: { userId: existingAdmin.id, role: "ORGANISATION_ADMIN" },
        });
      } else {
        const temporaryPassword = crypto.randomBytes(32).toString("hex");
        admin = await tx.user.create({
          data: {
            name: application.contactName,
            email: application.email,
            password: await bcrypt.hash(temporaryPassword, 12),
            isActive: false,
            roles: { create: [{ role: "ORGANISATION_ADMIN" }] },
          },
        });
        accountCreated = true;
        activationNonce = crypto.randomUUID();
        activationLink = buildActivationLink(admin.id, application.id, activationNonce);
      }

      await tx.organisationMembership.upsert({
        where: {
          userId_organisationId: { userId: admin.id, organisationId: organisation.id },
        },
        update: { status: "ACTIVE" },
        create: {
          userId: admin.id,
          organisationId: organisation.id,
          status: "ACTIVE",
          roleAssignments: { create: [{ role: "ORGANISATION_ADMIN" }] },
        },
      });

      const activatedOrg = await tx.organisation.update({
        where: { id: organisation.id },
        data: { status: "ACTIVE" },
      });

      const activatedSubscription = await tx.organisationSubscription.update({
        where: { id: subscription.id },
        data: { status: "ACTIVE" },
        include: { plan: { select: { name: true } } },
      });
      await tx.subscriptionStatusHistory.create({
        data: {
          subscriptionId: subscription.id,
          status: "ACTIVE",
          changedById: req.user.userId,
          note: `Activated via organisation application ${application.applicationNumber}`,
        },
      });

      const updated = await tx.organisationApplication.update({
        where: { id: application.id },
        data: {
          status: "ACTIVATED",
          adminUserId: admin.id,
          paymentVerifiedAt: new Date(),
          reviewedById: req.user.userId,
          reviewedAt: new Date(),
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "ORGANISATION_APPLICATION_ACTIVATED",
          resourceType: "OrganisationApplication",
          resourceId: application.id,
          before: { status: application.status },
          after: {
            status: "ACTIVATED",
            organisationId: organisation.id,
            subscriptionId: subscription.id,
            adminUserId: admin.id,
            accountCreated,
          },
          organisationId: organisation.id,
          ipAddress: req.ip,
        },
      });

      if (accountCreated && activationNonce) {
        await tx.auditLog.create({
          data: {
            actorId: req.user.userId,
            action: "ORG_ADMIN_ACTIVATION_LINK_ISSUED",
            resourceType: "OrganisationApplication",
            resourceId: application.id,
            after: { nonce: activationNonce, userId: admin.id },
            ipAddress: req.ip,
          },
        });
      }

      return { admin, activationLink, accountCreated, organisation: activatedOrg, subscription: activatedSubscription, application: updated };
    });

    try {
      const planName = result.subscription.plan?.name || "your plan";
      if (result.accountCreated) {
        await sendTriggeredTemplateEmail({
          trigger: "ORGANISATION_ADMIN_ACTIVATED",
          recipientEmail: application.email,
          variables: {
            contactName: application.contactName,
            organisationName: organisation.name,
            activationLink: result.activationLink,
          },
        });
      }
      await sendTriggeredTemplateEmail({
        trigger: "ORGANISATION_SUBSCRIPTION_ACTIVATED",
        recipientEmail: organisation.email,
        variables: {
          organisationName: organisation.name,
          planName,
          startsAt: new Date(result.subscription.startsAt).toLocaleDateString("en-IN"),
          endsAt: new Date(result.subscription.endsAt).toLocaleDateString("en-IN"),
          seatsAllocated: result.subscription.seatsAllocated ?? "",
        },
      });
    } catch (emailError) {
      console.error("Organisation activation email failed:", emailError.message);
    }

    await notifySuperAdmins({
      title: "Organisation activated",
      message: `${organisation.name} (${application.applicationNumber}) is now active on the ${result.subscription.plan?.name || "selected"} plan. ${
        result.accountCreated ? "Admin activation email sent." : "Existing account granted ORGANISATION_ADMIN access."
      }`,
      category: "ORGANISATION",
      organisationId: organisation.id,
    });

    return res.json({
      message: "Organisation activated successfully",
      application: result.application,
      organisation: { id: result.organisation.id, name: result.organisation.name, status: result.organisation.status },
      subscription: { id: result.subscription.id, status: result.subscription.status },
      admin: { id: result.admin.id, email: application.email, accountCreated: result.accountCreated },
    });
  } catch (error) {
    if (error.code === "PAYMENT_REQUIRED") return res.status(409).json({ message: error.message });
    if (error.code === "P2002") return res.status(409).json({ message: "A record with this unique value already exists" });
    return fail(res, error, "Failed to activate organisation");
  }
};

module.exports = {
  submitApplication,
  listApplications,
  getApplication,
  reviewApplication,
  setupOrganisation,
  activateOrganisation,
};
