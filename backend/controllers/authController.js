
const jwt = require("jsonwebtoken");
const prisma = require("../prisma");
const bcrypt = require("bcryptjs");
const {
  sendTriggeredTemplateEmail,
} = require("../services/emailService");

// Register a new user
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const role = "LEARNER";

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        roles: {
          create: [{ role }],
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        roles: {
          select: {
            role: true,
          },
        },
      },
    });

    // Send welcome email without interrupting registration
    await sendTriggeredTemplateEmail({
      trigger: "LEARNER_WELCOME",
      recipientEmail: user.email,
      variables: {
        name: user.name,
      },
    });

    return res.status(201).json({
      message: "Registration successful",
      user,
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({
      message: "Registration failed",
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        roles: {
          select: {
            role: true,
          },
        },
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        roles: user.roles.map((item) => item.role),
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login failed",
    });
  }
};

// Activate an instructor account created after verified onboarding payment.
// The instructor sets their own password through a signed, expiring token —
// no permanent password is ever sent by email.
const activateInstructorAccount = async (req, res) => {
  try {
    const { token, password } = req.body || {};

    if (typeof token !== "string" || !token.trim()) {
      return res.status(400).json({ message: "Activation token is required" });
    }
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    ) {
      return res.status(400).json({
        message: "Password must be between 8 and 128 characters",
      });
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(400).json({
        message: "This activation link is invalid or has expired",
      });
    }

    if (
      payload.purpose !== "instructor_activation" ||
      !payload.userId ||
      !payload.applicationId ||
      !payload.nonce
    ) {
      return res.status(400).json({ message: "Invalid activation token" });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { roles: { select: { role: true } } },
    });

    const hasInstructorRole = user?.roles?.some((r) => r.role === "INSTRUCTOR");
    if (!user || user.isActive || !hasInstructorRole) {
      return res.status(400).json({
        message: "This account cannot be activated with this link",
      });
    }

    // The token is only valid while its application remains payment-verified
    // and still points at this instructor account.
    const application = await prisma.instructorApplication.findUnique({
      where: { id: payload.applicationId },
      select: { id: true, status: true, createdInstructorId: true },
    });
    if (
      !application ||
      application.status !== "PAYMENT_VERIFIED" ||
      application.createdInstructorId !== user.id
    ) {
      return res.status(400).json({
        message: "This activation link is no longer valid",
      });
    }

    // Only the nonce from the most recently issued activation link is
    // accepted, so resending an email invalidates older links.
    const latestLink = await prisma.auditLog.findFirst({
      where: {
        action: "INSTRUCTOR_ACTIVATION_LINK_ISSUED",
        resourceType: "InstructorApplication",
        resourceId: application.id,
      },
      orderBy: { createdAt: "desc" },
      select: { after: true },
    });
    if (latestLink?.after?.nonce !== payload.nonce) {
      return res.status(400).json({
        message: "This activation link has been superseded. Use the newest link from your email.",
      });
    }

    // Single-use: once activated, no link — old or new — can activate again,
    // including after an administrator deactivates the account.
    const priorActivation = await prisma.auditLog.findFirst({
      where: {
        action: "INSTRUCTOR_ACCOUNT_ACTIVATED",
        resourceType: "InstructorApplication",
        resourceId: application.id,
      },
      select: { id: true },
    });
    if (priorActivation) {
      return res.status(400).json({
        message: "This account has already been activated",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { password: hashedPassword, isActive: true },
      });
      if (payload.applicationId) {
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            action: "INSTRUCTOR_ACCOUNT_ACTIVATED",
            resourceType: "InstructorApplication",
            resourceId: payload.applicationId,
            after: { userId: user.id },
            ipAddress: req.ip,
          },
        });
      }
    });

    await sendTriggeredTemplateEmail({
      trigger: "INSTRUCTOR_WELCOME",
      recipientEmail: user.email,
      variables: { name: user.name },
    });

    return res.json({
      message: "Account activated. You can now log in.",
      email: user.email,
    });
  } catch (error) {
    console.error("Instructor activation error:", error);
    return res.status(500).json({ message: "Account activation failed" });
  }
};

// Public: organisation admin activates their account using the signed link
// sent after verified subscription payment. Mirrors the instructor activation
// flow: single-use, nonce-checked, and only valid while the application is
// ACTIVATED and still points at this user.
const activateOrganisationAdmin = async (req, res) => {
  try {
    const { token, password } = req.body || {};

    if (typeof token !== "string" || !token.trim()) {
      return res.status(400).json({ message: "Activation token is required" });
    }
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    ) {
      return res.status(400).json({
        message: "Password must be between 8 and 128 characters",
      });
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(400).json({
        message: "This activation link is invalid or has expired",
      });
    }

    if (
      payload.purpose !== "org_admin_activation" ||
      !payload.userId ||
      !payload.applicationId ||
      !payload.nonce
    ) {
      return res.status(400).json({ message: "Invalid activation token" });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { roles: { select: { role: true } } },
    });

    const hasAdminRole = user?.roles?.some((r) => r.role === "ORGANISATION_ADMIN");
    if (!user || user.isActive || !hasAdminRole) {
      return res.status(400).json({
        message: "This account cannot be activated with this link",
      });
    }

    const application = await prisma.organisationApplication.findUnique({
      where: { id: payload.applicationId },
      select: { id: true, status: true, adminUserId: true },
    });
    if (
      !application ||
      application.status !== "ACTIVATED" ||
      application.adminUserId !== user.id
    ) {
      return res.status(400).json({
        message: "This activation link is no longer valid",
      });
    }

    const latestLink = await prisma.auditLog.findFirst({
      where: {
        action: "ORG_ADMIN_ACTIVATION_LINK_ISSUED",
        resourceType: "OrganisationApplication",
        resourceId: application.id,
      },
      orderBy: { createdAt: "desc" },
      select: { after: true },
    });
    if (latestLink?.after?.nonce !== payload.nonce) {
      return res.status(400).json({
        message: "This activation link has been superseded. Use the newest link from your email.",
      });
    }

    const priorActivation = await prisma.auditLog.findFirst({
      where: {
        action: "ORGANISATION_ADMIN_ACTIVATED",
        resourceType: "OrganisationApplication",
        resourceId: application.id,
      },
      select: { id: true },
    });
    if (priorActivation) {
      return res.status(400).json({
        message: "This account has already been activated",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { password: hashedPassword, isActive: true },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "ORGANISATION_ADMIN_ACTIVATED",
          resourceType: "OrganisationApplication",
          resourceId: application.id,
          after: { userId: user.id },
          ipAddress: req.ip,
        },
      });
    });

    await sendTriggeredTemplateEmail({
      trigger: "ORGANISATION_ADMIN_WELCOME",
      recipientEmail: user.email,
      variables: { name: user.name },
    });

    return res.json({
      message: "Account activated. You can now log in.",
      email: user.email,
    });
  } catch (error) {
    console.error("Organisation admin activation error:", error);
    return res.status(500).json({ message: "Account activation failed" });
  }
};

module.exports = { register, login, activateInstructorAccount, activateOrganisationAdmin };
