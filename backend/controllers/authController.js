
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const prisma = require("../prisma");
const bcrypt = require("bcryptjs");

const {
  sendTriggeredTemplateEmail,
} = require("../services/emailService");

const { notifySuperAdmins } = require("../services/platformNotifications");

// Register a new independent Learner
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

    await sendTriggeredTemplateEmail({
      trigger: "LEARNER_WELCOME",
      recipientEmail: user.email,
      variables: {
        name: user.name,
      },
    });

    await notifySuperAdmins({
      title: "New Learner Registered",
      message: `${user.name} (${user.email}) registered as an individual learner on ${new Date().toLocaleDateString("en-IN")}. User ID: ${user.id}.`,
      category: "LEARNER",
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

// Login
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

// Change learner password
const changePassword = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message: "All password fields are required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must contain at least 8 characters",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: "New password and confirm password do not match",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        message: "Current password is incorrect",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return res.status(200).json({
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      message: "Unable to change password",
    });
  }
};

// Get learner account details
const getAccountDetails = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({ user });
  } catch (error) {
    console.error("Get account error:", error);
    return res.status(500).json({
      message: "Unable to fetch account details",
    });
  }
};

// Update learner account details
const updateAccountDetails = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;
    const { name, email } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        message: "Name and email are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser && existingUser.id !== userId) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        name: name.trim(),
        email: normalizedEmail,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    return res.status(200).json({
      message: "Account details updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update account error:", error);
    return res.status(500).json({
      message: "Unable to update account details",
    });
  }
};

// Activate instructor account
const activateInstructorAccount = async (req, res) => {
  try {
    const { token, password } = req.body || {};

    if (typeof token !== "string" || !token.trim()) {
      return res.status(400).json({
        message: "Activation token is required",
      });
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
      return res.status(400).json({
        message: "Invalid activation token",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: {
        roles: {
          select: { role: true },
        },
      },
    });

    const hasInstructorRole = user?.roles?.some(
      (r) => r.role === "INSTRUCTOR"
    );

    if (!user || user.isActive || !hasInstructorRole) {
      return res.status(400).json({
        message: "This account cannot be activated with this link",
      });
    }

    const application = await prisma.instructorApplication.findUnique({
      where: { id: payload.applicationId },
      select: {
        id: true,
        status: true,
        createdInstructorId: true,
      },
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
        message:
          "This activation link has been superseded. Use the newest link from your email.",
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
      return res.status(400).json({
        message: "This account has already been activated",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          isActive: true,
        },
      });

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
    return res.status(500).json({
      message: "Account activation failed",
    });
  }
};

// Activate Organisation Admin account
const activateOrganisationAdmin = async (req, res) => {
  try {
    const { token, password } = req.body || {};

    if (typeof token !== "string" || !token.trim()) {
      return res.status(400).json({
        message: "Activation token is required",
      });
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
      return res.status(400).json({
        message: "Invalid activation token",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: {
        roles: {
          select: { role: true },
        },
      },
    });

    const hasAdminRole = user?.roles?.some(
      (r) => r.role === "ORGANISATION_ADMIN"
    );

    if (!user || user.isActive || !hasAdminRole) {
      return res.status(400).json({
        message: "This account cannot be activated with this link",
      });
    }

    const application = await prisma.organisationApplication.findUnique({
      where: { id: payload.applicationId },
      select: {
        id: true,
        status: true,
        adminUserId: true,
      },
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
        message:
          "This activation link has been superseded. Use the newest link from your email.",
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
        data: {
          password: hashedPassword,
          isActive: true,
        },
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
    return res.status(500).json({
      message: "Account activation failed",
    });
  }
};

// Forgot password
const forgotPassword = async (req, res) => {
  const genericResponse = {
    message:
      "If an account exists for that email, a password reset link has been sent.",
  };

  try {
    const { email } = req.body || {};

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        message: "Email is required",
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });

    if (user?.isActive) {
      const nonce = crypto.randomBytes(32).toString("hex");

      const token = jwt.sign(
        {
          purpose: "password_reset",
          userId: user.id,
          nonce,
        },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
      );

      const frontendUrl = (
        process.env.FRONTEND_URL || "http://localhost:5173"
      ).replace(/\/$/, "");

      await prisma.auditLog.create({
        data: {
          action: "PASSWORD_RESET_LINK_ISSUED",
          resourceType: "User",
          resourceId: user.id,
          targetUserId: user.id,
          after: { nonce },
          ipAddress: req.ip,
        },
      });

      await sendTriggeredTemplateEmail({
        trigger: "PASSWORD_RESET",
        recipientEmail: user.email,
        variables: {
          name: user.name,
          resetLink: `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`,
        },
      });
    }

    return res.json(genericResponse);
  } catch (error) {
    console.error("Password reset request error:", error);

    return res.status(500).json({
      message: "Could not process the reset request",
    });
  }
};

// Reset password
const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body || {};

    if (typeof token !== "string" || !token.trim()) {
      return res.status(400).json({
        message: "Reset token is required",
      });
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
        message: "This reset link is invalid or has expired",
      });
    }

    if (
      payload.purpose !== "password_reset" ||
      !payload.userId ||
      !payload.nonce
    ) {
      return res.status(400).json({
        message: "Invalid reset token",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return res.status(400).json({
        message: "This account cannot be reset with this link",
      });
    }

    const latestLink = await prisma.auditLog.findFirst({
      where: {
        action: "PASSWORD_RESET_LINK_ISSUED",
        resourceType: "User",
        resourceId: user.id,
      },
      orderBy: { createdAt: "desc" },
      select: {
        createdAt: true,
        after: true,
      },
    });

    if (latestLink?.after?.nonce !== payload.nonce) {
      return res.status(400).json({
        message: "This reset link has been superseded. Request a new one.",
      });
    }

    const completedReset = await prisma.auditLog.findFirst({
      where: {
        action: "PASSWORD_RESET_COMPLETED",
        resourceType: "User",
        resourceId: user.id,
        createdAt: { gt: latestLink.createdAt },
      },
      select: { id: true },
    });

    if (completedReset) {
      return res.status(400).json({
        message: "This reset link has already been used. Request a new one.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "PASSWORD_RESET_COMPLETED",
          resourceType: "User",
          resourceId: user.id,
          targetUserId: user.id,
          ipAddress: req.ip,
        },
      });
    });

    await sendTriggeredTemplateEmail({
      trigger: "ACCOUNT_PASSWORD_CHANGED",
      recipientEmail: user.email,
      variables: { name: user.name },
    });

    return res.json({
      message: "Password updated. You can now sign in.",
    });
  } catch (error) {
    console.error("Password reset error:", error);

    return res.status(500).json({
      message: "Password reset failed",
    });
  }
};

module.exports = {
  register,
  login,
  changePassword,
  getAccountDetails,
  updateAccountDetails,
  activateInstructorAccount,
  activateOrganisationAdmin,
  forgotPassword,
  resetPassword,
};
