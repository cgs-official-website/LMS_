
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const prisma = require("../prisma");

const ONBOARDING_FEE_KEY = "instructorOnboardingFee";
const {
  sendTriggeredTemplateEmail,
} = require("../services/emailService");
const { notifySuperAdmins } = require("../services/platformNotifications");

const ACTIVATE_TOKEN_PURPOSE = "instructor_activation";
const ACTIVATION_TOKEN_TTL = "72h";
const PAYMENT_TOKEN_PURPOSE = "instructor_onboarding_payment";
const PAYMENT_TOKEN_TTL = "14d";

const frontendUrl = () =>
  (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");

const buildActivationLink = (userId, applicationId, nonce) => {
  const token = jwt.sign(
    { purpose: ACTIVATE_TOKEN_PURPOSE, userId, applicationId, nonce },
    process.env.JWT_SECRET,
    { expiresIn: ACTIVATION_TOKEN_TTL }
  );
  return `${frontendUrl()}/activate-instructor?token=${encodeURIComponent(token)}`;
};

// Secure link emailed to approved applicants so they can view their
// onboarding fee and complete the (demo) payment without an account.
const buildPaymentLink = (applicationId) => {
  const token = jwt.sign(
    { purpose: PAYMENT_TOKEN_PURPOSE, applicationId },
    process.env.JWT_SECRET,
    { expiresIn: PAYMENT_TOKEN_TTL }
  );
  return `${frontendUrl()}/instructor-onboarding?token=${encodeURIComponent(token)}`;
};

const verifyPaymentToken = (token) => {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.purpose !== PAYMENT_TOKEN_PURPOSE || !payload.applicationId) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};

const fail = (res, error, message) => {
  console.error(message, error);
  return res.status(500).json({ message });
};

// Public: submit instructor application
const submitApplication = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      areaOfExpertise,
      yearsExperience,
      qualifications,
      portfolioUrl,
      message,
    } = req.body || {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof areaOfExpertise !== "string" ||
      !areaOfExpertise.trim()
    ) {
      return res.status(400).json({
        message: "Name, valid email and area of expertise are required",
      });
    }

    if (
      yearsExperience !== undefined &&
      yearsExperience !== null &&
      (!Number.isInteger(Number(yearsExperience)) ||
        Number(yearsExperience) < 0 ||
        Number(yearsExperience) > 60)
    ) {
      return res.status(400).json({
        message: "Years of experience must be between 0 and 60",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingApplication = await prisma.instructorApplication.findFirst({
      where: {
        email: normalizedEmail,
        status: {
          in: ["PENDING", "APPROVED", "PAYMENT_PENDING", "PAYMENT_VERIFIED"],
        },
      },
    });

    if (existingApplication) {
      return res.status(409).json({
        message: "An active instructor application already exists for this email",
      });
    }

    const application = await prisma.instructorApplication.create({
      
      data: {
        name: name.trim(),
        email: normalizedEmail,
        phone: typeof phone === "string" ? phone.trim() || null : null,
        areaOfExpertise: areaOfExpertise.trim(),
        yearsExperience:
          yearsExperience === undefined || yearsExperience === null
            ? null
            : Number(yearsExperience),
        qualifications:
          typeof qualifications === "string" ? qualifications.trim() || null : null,
        portfolioUrl:
          typeof portfolioUrl === "string" ? portfolioUrl.trim() || null : null,
        message: typeof message === "string" ? message.trim() || null : null,
      },
    });
    await sendTriggeredTemplateEmail({
  trigger: "INSTRUCTOR_APPLICATION_RECEIVED",
  recipientEmail: application.email,
  variables: {
    name: application.name,
  },
});

    await notifySuperAdmins({
      title: "New instructor application",
      message: `${application.name} (${application.email}) applied to become an instructor in ${application.areaOfExpertise}.`,
      category: "INSTRUCTOR",
    });

    return res.status(201).json({
      message: "Instructor application submitted successfully",
      application: {
        id: application.id,
        name: application.name,
        email: application.email,
        status: application.status,
        createdAt: application.createdAt,
      },
    });
  } catch (error) {
    return fail(res, error, "Failed to submit instructor application");
  }
};

// Super Admin: list applications
const listApplications = async (req, res) => {
  try {
    const applications = await prisma.instructorApplication.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        payments: {
          select: {
            id: true,
            amount: true,
            currency: true,
            status: true,
            provider: true,
            createdAt: true,
          },
        },
        createdInstructor: {
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
          },
        },
      },
    });

    return res.json({ applications });
  } catch (error) {
    return fail(res, error, "Failed to fetch instructor applications");
  }
};

// Super Admin: approve or reject an application
const reviewApplication = async (req, res) => {
  const { status, rejectionReason } = req.body || {};

  if (!["APPROVED", "REJECTED"].includes(status)) {
    return res.status(400).json({
      message: "Status must be APPROVED or REJECTED",
    });
  }

  if (
    status === "REJECTED" &&
    (typeof rejectionReason !== "string" || !rejectionReason.trim())
  ) {
    return res.status(400).json({
      message: "A rejection reason is required",
    });
  }

  try {
    const application = await prisma.$transaction(async (tx) => {
      const existing = await tx.instructorApplication.findUnique({
        where: { id: req.params.id },
      });

      if (!existing) {
        const error = new Error("Application not found");
        error.code = "NOT_FOUND";
        throw error;
      }

      if (existing.status !== "PENDING") {
        const error = new Error("Only pending applications can be reviewed");
        error.code = "INVALID_STATUS";
        throw error;
      }

      const updated = await tx.instructorApplication.update({
        where: { id: existing.id },
        data: {
          status: status === "APPROVED" ? "PAYMENT_PENDING" : "REJECTED",
          reviewedById: req.user.userId,
          reviewedAt: new Date(),
          rejectionReason:
            status === "REJECTED" ? rejectionReason.trim() : null,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action:
            status === "APPROVED"
              ? "INSTRUCTOR_APPLICATION_APPROVED"
              : "INSTRUCTOR_APPLICATION_REJECTED",
          resourceType: "InstructorApplication",
          resourceId: existing.id,
          before: { status: existing.status },
          after: { status: updated.status },
          metadata:
            status === "REJECTED"
              ? { rejectionReason: rejectionReason.trim() }
              : undefined,
          ipAddress: req.ip,
        },
      });

      return updated;
    });

   try {
  if (status === "APPROVED") {
    const feeSetting = await prisma.platformSetting.findUnique({
      where: { key: ONBOARDING_FEE_KEY },
    });

    await sendTriggeredTemplateEmail({
      trigger: "INSTRUCTOR_APPLICATION_APPROVED",
      recipientEmail: application.email,
      variables: {
        name: application.name,
        onboardingFee: feeSetting
          ? Number(feeSetting.value)
          : "Not configured",
        currency: "INR",
        paymentLink: buildPaymentLink(application.id),
      },
    });
  } else {
    await sendTriggeredTemplateEmail({
      trigger: "INSTRUCTOR_APPLICATION_REJECTED",
      recipientEmail: application.email,
      variables: {
        name: application.name,
        rejectionReason: rejectionReason.trim(),
      },
    });
  }
} catch (emailError) {
  console.error("Instructor application email failed:", emailError.message);
}

    await notifySuperAdmins({
      title:
        status === "APPROVED"
          ? "Instructor application approved"
          : "Instructor application rejected",
      message: `${application.name} (${application.email}) was ${status === "APPROVED" ? "approved — onboarding payment is now pending" : `rejected — ${rejectionReason.trim()}`}.`,
      category: "INSTRUCTOR",
    });

    return res.json({
      message:
        status === "APPROVED"
          ? "Application approved. Onboarding payment is now pending."
          : "Application rejected successfully",
      application,
    });
  } catch (error) {
    if (error.code === "NOT_FOUND") {
      return res.status(404).json({ message: error.message });
    }

    if (error.code === "INVALID_STATUS") {
      return res.status(409).json({ message: error.message });
    }

    return fail(res, error, "Failed to review instructor application");
  }
};

// Super Admin: view onboarding fee
const getOnboardingFee = async (req, res) => {
  try {
    const setting = await prisma.platformSetting.findUnique({
      where: { key: ONBOARDING_FEE_KEY },
    });

    return res.json({
      onboardingFee: setting ? Number(setting.value) : null,
      currency: "INR",
    });
  } catch (error) {
    return fail(res, error, "Failed to fetch instructor onboarding fee");
  }
};

// Super Admin: update onboarding fee
const updateOnboardingFee = async (req, res) => {
  const amount = Number(req.body?.amount);

  if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) {
    return res.status(400).json({
      message: "Enter a valid onboarding fee greater than zero",
    });
  }

  try {
    const saved = await prisma.$transaction(async (tx) => {
      const before = await tx.platformSetting.findUnique({
        where: { key: ONBOARDING_FEE_KEY },
      });

      const setting = await tx.platformSetting.upsert({
        where: { key: ONBOARDING_FEE_KEY },
        create: {
          key: ONBOARDING_FEE_KEY,
          value: amount,
          updatedById: req.user.userId,
        },
        update: {
          value: amount,
          updatedById: req.user.userId,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_ONBOARDING_FEE_UPDATED",
          resourceType: "PlatformSetting",
          resourceId: ONBOARDING_FEE_KEY,
          before: before?.value,
          after: amount,
          ipAddress: req.ip,
        },
      });

      return setting;
    });

    return res.json({
      message: "Instructor onboarding fee updated successfully",
      onboardingFee: Number(saved.value),
      currency: "INR",
    });
  } catch (error) {
    return fail(res, error, "Failed to update instructor onboarding fee");
  }
};

// Shared settlement step for a verified instructor onboarding payment.
// Records the SUCCEEDED transaction, marks the application PAYMENT_VERIFIED,
// provisions the instructor account (INSTRUCTOR role, inactive until the
// emailed activation link is used) and sends the notification emails.
// Used by both Super Admin manual verification and the applicant-facing
// demo payment endpoint.
const settleOnboardingPayment = async ({
  application,
  amount,
  provider,
  providerReference,
  actorId,
  ipAddress,
}) => {
  // Hash outside the transaction: bcrypt is CPU-bound and would otherwise
  // eat into the interactive-transaction timeout on a remote database.
  const existingUserPreview = await prisma.user.findUnique({
    where: { email: application.email },
    select: { id: true },
  });
  const temporaryPasswordHash = existingUserPreview
    ? null
    : await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 12);

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.paymentTransaction.create({
      data: {
        type: "INSTRUCTOR_ONBOARDING_FEE",
        status: "SUCCEEDED",
        amount,
        currency: "INR",
        provider,
        providerReference,
        idempotencyKey: `instructor-onboarding-${application.id}`,
        instructorApplicationId: application.id,
      },
    });

    const updated = await tx.instructorApplication.update({
      where: { id: application.id },
      data: {
        status: "PAYMENT_VERIFIED",
        paymentVerifiedAt: new Date(),
      },
    });

    const existingUser = await tx.user.findUnique({
      where: { email: application.email },
      select: { id: true, isActive: true },
    });

    let instructor = existingUser;
    let activationLink = null;
    let activationNonce = null;
    let accountCreated = false;

    if (existingUser) {
      await tx.userRoleAssignment.upsert({
        where: {
          userId_role: { userId: existingUser.id, role: "INSTRUCTOR" },
        },
        update: {},
        create: { userId: existingUser.id, role: "INSTRUCTOR" },
      });
    } else {
      instructor = await tx.user.create({
        data: {
          name: application.name,
          email: application.email,
          // Random unusable password; the instructor sets their own via the
          // signed activation link. Account stays inactive until then.
          password: temporaryPasswordHash,
          isActive: false,
          roles: { create: [{ role: "INSTRUCTOR" }] },
        },
      });
      accountCreated = true;
      activationNonce = crypto.randomUUID();
      activationLink = buildActivationLink(
        instructor.id,
        application.id,
        activationNonce
      );
    }

    await tx.instructorApplication.update({
      where: { id: application.id },
      data: { createdInstructorId: instructor.id },
    });

    await tx.auditLog.create({
      data: {
        actorId: actorId || null,
        action: "INSTRUCTOR_PAYMENT_VERIFIED",
        resourceType: "InstructorApplication",
        resourceId: application.id,
        before: { status: application.status },
        after: {
          status: updated.status,
          paymentId: payment.id,
          instructorId: instructor.id,
          accountCreated,
        },
        ipAddress: ipAddress || null,
      },
    });

    if (accountCreated && activationNonce) {
      await tx.auditLog.create({
        data: {
          actorId: actorId || null,
          action: "INSTRUCTOR_ACTIVATION_LINK_ISSUED",
          resourceType: "InstructorApplication",
          resourceId: application.id,
          after: { nonce: activationNonce, userId: instructor.id },
          ipAddress: ipAddress || null,
        },
      });
    }

    return { payment, updated, instructor, activationLink, accountCreated };
  }, { timeout: 20000 });

  try {
    await sendTriggeredTemplateEmail({
      trigger: "INSTRUCTOR_PAYMENT_CONFIRMED",
      recipientEmail: application.email,
      variables: {
        name: application.name,
        amount,
        currency: "INR",
        providerReference,
      },
    });

    if (result.accountCreated) {
      await sendTriggeredTemplateEmail({
        trigger: "INSTRUCTOR_ACCOUNT_ACTIVATED",
        recipientEmail: application.email,
        variables: {
          name: application.name,
          activationLink: result.activationLink,
        },
      });
    } else {
      await sendTriggeredTemplateEmail({
        trigger: "INSTRUCTOR_WELCOME",
        recipientEmail: application.email,
        variables: { name: application.name },
      });
    }
  } catch (emailError) {
    console.error("Instructor payment/account email failed:", emailError.message);
  }

  await notifySuperAdmins({
    title: "Instructor onboarding payment verified",
    message: `${application.name} (${application.email}) completed the onboarding payment (${provider}). ${
      result.accountCreated
        ? "Instructor account created — activation email sent."
        : "Existing account granted the INSTRUCTOR role."
    }`,
    category: "INSTRUCTOR",
  });

  return result;
};

// Super Admin: record a verified onboarding payment and provision the instructor account.
// Verification is performed by an authorised Super Admin against an external
// receipt (UPI/bank reference). The instructor account stays inactive until
// they set a password through the signed activation link sent by email.
const verifyOnboardingPayment = async (req, res) => {
  const providerReference =
    typeof req.body?.providerReference === "string"
      ? req.body.providerReference.trim()
      : "";
  const provider =
    typeof req.body?.provider === "string" && req.body.provider.trim()
      ? req.body.provider.trim()
      : "MANUAL";

  if (!providerReference) {
    return res.status(400).json({
      message: "providerReference is required to verify the onboarding payment",
    });
  }

  try {
    const application = await prisma.instructorApplication.findUnique({
      where: { id: req.params.id },
    });

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    if (application.status === "PAYMENT_VERIFIED") {
      return res.status(409).json({
        message: "Onboarding payment for this application is already verified",
      });
    }

    if (application.status !== "PAYMENT_PENDING") {
      return res.status(409).json({
        message: "Only approved applications awaiting payment can be verified",
      });
    }

    const feeSetting = await prisma.platformSetting.findUnique({
      where: { key: ONBOARDING_FEE_KEY },
    });
    const amount = feeSetting ? Number(feeSetting.value) : null;

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        message:
          "The instructor onboarding fee is not configured; set it before verifying payments",
      });
    }

    // Idempotent: a reused provider reference or a repeated verification
    // attempt must not create a second payment or account.
    const existingReference = await prisma.paymentTransaction.findUnique({
      where: { providerReference },
      select: { id: true, instructorApplicationId: true, status: true },
    });
    if (existingReference) {
      return res.status(409).json({
        message: "This payment reference has already been recorded",
      });
    }

    const existingPayment = await prisma.paymentTransaction.findFirst({
      where: {
        instructorApplicationId: application.id,
        type: "INSTRUCTOR_ONBOARDING_FEE",
        status: "SUCCEEDED",
      },
      select: { id: true },
    });
    if (existingPayment) {
      return res.status(409).json({
        message: "A successful onboarding payment already exists for this application",
      });
    }

    const result = await settleOnboardingPayment({
      application,
      amount,
      provider,
      providerReference,
      actorId: req.user.userId,
      ipAddress: req.ip,
    });

    return res.json({
      message: result.accountCreated
        ? "Payment verified. Instructor account created; activation email sent."
        : "Payment verified. INSTRUCTOR role added to the existing account.",
      application: {
        ...result.updated,
        createdInstructorId: result.instructor.id,
      },
      payment: {
        id: result.payment.id,
        amount: Number(result.payment.amount),
        currency: result.payment.currency,
        status: result.payment.status,
      },
      instructor: {
        id: result.instructor.id,
        email: application.email,
        accountCreated: result.accountCreated,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This payment has already been recorded",
      });
    }
    return fail(res, error, "Failed to verify instructor onboarding payment");
  }
};

// Public: return safe onboarding-payment details for an approved applicant.
// Access is granted by the signed payment link emailed after approval.
const getOnboardingDetails = async (req, res) => {
  const payload = verifyPaymentToken(
    typeof req.query?.token === "string" ? req.query.token : ""
  );

  if (!payload) {
    return res.status(400).json({
      message: "This payment link is invalid or has expired",
    });
  }

  try {
    const application = await prisma.instructorApplication.findUnique({
      where: { id: payload.applicationId },
      select: {
        id: true,
        name: true,
        email: true,
        areaOfExpertise: true,
        yearsExperience: true,
        status: true,
        createdInstructor: {
          select: { isActive: true },
        },
      },
    });

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    const feeSetting = await prisma.platformSetting.findUnique({
      where: { key: ONBOARDING_FEE_KEY },
    });

    const canPay = application.status === "PAYMENT_PENDING";
    const alreadyVerified = application.status === "PAYMENT_VERIFIED";

    return res.json({
      application: {
        name: application.name,
        email: application.email,
        areaOfExpertise: application.areaOfExpertise,
        yearsExperience: application.yearsExperience,
        status: application.status,
        accountActive: application.createdInstructor?.isActive === true,
      },
      onboardingFee:
        canPay && feeSetting ? Number(feeSetting.value) : null,
      currency: "INR",
      canPay,
      alreadyVerified,
      feeConfigured: Boolean(feeSetting),
    });
  } catch (error) {
    return fail(res, error, "Failed to fetch onboarding details");
  }
};

// Public: applicant-facing DEMO payment for the instructor onboarding fee.
// No real payment gateway is used — the transaction is recorded with
// provider "DEMO" so it is clearly identifiable as simulated. Pass
// simulateFailure=true to exercise the failed-payment retry path.
const DEMO_PAYMENT_PROVIDER = "DEMO";

const submitDemoOnboardingPayment = async (req, res) => {
  const { token, simulateFailure } = req.body || {};

  const payload = verifyPaymentToken(
    typeof token === "string" ? token : ""
  );

  if (!payload) {
    return res.status(400).json({
      message: "This payment link is invalid or has expired",
    });
  }

  try {
    const application = await prisma.instructorApplication.findUnique({
      where: { id: payload.applicationId },
    });

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    if (application.status === "PAYMENT_VERIFIED") {
      return res.status(409).json({
        message: "Onboarding payment for this application is already verified",
      });
    }

    if (application.status !== "PAYMENT_PENDING") {
      return res.status(409).json({
        message: "This application is not awaiting onboarding payment",
      });
    }

    const feeSetting = await prisma.platformSetting.findUnique({
      where: { key: ONBOARDING_FEE_KEY },
    });
    const amount = feeSetting ? Number(feeSetting.value) : null;

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        message:
          "The instructor onboarding fee is not configured yet. Please contact support.",
      });
    }

    // A previously recorded successful payment must never be duplicated.
    const existingPayment = await prisma.paymentTransaction.findFirst({
      where: {
        instructorApplicationId: application.id,
        type: "INSTRUCTOR_ONBOARDING_FEE",
        status: "SUCCEEDED",
      },
      select: { id: true },
    });
    if (existingPayment) {
      return res.status(409).json({
        message: "A successful onboarding payment already exists for this application",
      });
    }

    if (simulateFailure === true) {
      const failedPayment = await prisma.paymentTransaction.create({
        data: {
          type: "INSTRUCTOR_ONBOARDING_FEE",
          status: "FAILED",
          amount,
          currency: "INR",
          provider: DEMO_PAYMENT_PROVIDER,
          providerReference: `DEMO-FAIL-${crypto.randomUUID()}`,
          instructorApplicationId: application.id,
        },
      });

      await prisma.auditLog.create({
        data: {
          action: "INSTRUCTOR_ONBOARDING_PAYMENT_FAILED",
          resourceType: "InstructorApplication",
          resourceId: application.id,
          after: { paymentId: failedPayment.id, simulated: true },
          ipAddress: req.ip,
        },
      });

      return res.json({
        outcome: "FAILED",
        message:
          "Demo payment failed (simulated). No amount was charged — you can try again.",
        payment: {
          id: failedPayment.id,
          amount: Number(failedPayment.amount),
          currency: failedPayment.currency,
          status: failedPayment.status,
        },
      });
    }

    const providerReference = `DEMO-${crypto.randomUUID()}`;
    const result = await settleOnboardingPayment({
      application,
      amount,
      provider: DEMO_PAYMENT_PROVIDER,
      providerReference,
      actorId: null,
      ipAddress: req.ip,
    });

    return res.json({
      outcome: "SUCCEEDED",
      message: result.accountCreated
        ? "Demo payment successful. Your instructor account is being created — check your email for the activation link."
        : "Demo payment successful. Your instructor account is ready — check your email.",
      application: {
        ...result.updated,
        createdInstructorId: result.instructor.id,
      },
      payment: {
        id: result.payment.id,
        amount: Number(result.payment.amount),
        currency: result.payment.currency,
        status: result.payment.status,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This payment has already been recorded",
      });
    }
    return fail(res, error, "Failed to process onboarding payment");
  }
};

// Super Admin: resend the instructor activation email with a fresh token.
// Only payment-verified applications whose instructor account is still
// inactive and was never activated are eligible. Issuing a new link records a
// new nonce, which invalidates every previously sent activation link.
const resendActivation = async (req, res) => {
  try {
    const application = await prisma.instructorApplication.findUnique({
      where: { id: req.params.id },
      include: {
        createdInstructor: {
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            roles: { select: { role: true } },
          },
        },
      },
    });

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    if (application.status !== "PAYMENT_VERIFIED") {
      return res.status(409).json({
        message: "Activation can only be resent for payment-verified applications",
      });
    }

    const instructor = application.createdInstructor;
    const hasInstructorRole = instructor?.roles?.some(
      (role) => role.role === "INSTRUCTOR"
    );
    if (!instructor || instructor.isActive || !hasInstructorRole) {
      return res.status(409).json({
        message:
          "The instructor account is missing, already active, or lacks the INSTRUCTOR role",
      });
    }

    const priorActivation = await prisma.auditLog.findFirst({
      where: {
        action: "INSTRUCTOR_ACCOUNT_ACTIVATED",
        resourceType: "InstructorApplication",
        resourceId: application.id,
      },
      select: { id: true },
    });
    if (priorActivation) {
      return res.status(409).json({
        message:
          "This instructor account was already activated; manage access from User Management instead",
      });
    }

    const nonce = crypto.randomUUID();
    const activationLink = buildActivationLink(
      instructor.id,
      application.id,
      nonce
    );

    const emailResult = await sendTriggeredTemplateEmail({
      trigger: "INSTRUCTOR_ACCOUNT_ACTIVATED",
      recipientEmail: instructor.email,
      variables: {
        name: instructor.name || application.name,
        activationLink,
      },
    });

    if (!emailResult.sent) {
      return res.status(503).json({
        message:
          emailResult.message ||
          "Activation email could not be sent; check the email template and provider configuration",
      });
    }

    // Only record the nonce after a successful send — this is what
    // invalidates all previously issued activation links.
    await prisma.auditLog.create({
      data: {
        actorId: req.user.userId,
        action: "INSTRUCTOR_ACTIVATION_LINK_ISSUED",
        resourceType: "InstructorApplication",
        resourceId: application.id,
        after: { nonce, userId: instructor.id, resent: true },
        ipAddress: req.ip,
      },
    });

    await notifySuperAdmins({
      title: "Instructor activation email resent",
      message: `A new instructor activation link was sent to ${instructor.email} for ${application.name}.`,
      category: "INSTRUCTOR",
    });

    return res.json({
      message: "Activation email resent with a fresh link",
      email: instructor.email,
    });
  } catch (error) {
    return fail(res, error, "Failed to resend instructor activation email");
  }
};

// Super Admin: AI-assisted analysis of an instructor application (advisory only)
const analyzeApplication = async (req, res) => {
  try {
    const application = await prisma.instructorApplication.findUnique({
      where: { id: req.params.id },
    });

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    const { instructorApplicationAnalysis } = require("../services/aiService");
    const analysis = await instructorApplicationAnalysis({ application });

    await prisma.auditLog.create({
      data: {
        actorId: req.user.userId,
        action: "INSTRUCTOR_APPLICATION_AI_ANALYZED",
        resourceType: "InstructorApplication",
        resourceId: application.id,
        metadata: { engine: analysis.engine || "unknown", recommendation: analysis.recommendation },
        ipAddress: req.ip,
      },
    });

    return res.json({ analysis });
  } catch (error) {
    if (error.code === "AI_NOT_CONFIGURED") {
      return res.status(503).json({ message: "AI analysis is not available yet." });
    }
    console.error("Instructor application AI analysis failed:", error.message);
    return res.status(502).json({ message: "The AI analysis is temporarily unavailable. Please try again." });
  }
};

module.exports = {
  submitApplication,
  listApplications,
  reviewApplication,
  verifyOnboardingPayment,
  getOnboardingDetails,
  submitDemoOnboardingPayment,
  resendActivation,
  getOnboardingFee,
  updateOnboardingFee,
  analyzeApplication,
};
