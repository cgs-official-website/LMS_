const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const prisma = require("../prisma");
const { sendActivationEmail } = require("../emailService");
const createRegistrationLink = async (req, res) => {
    try {
      const { role } = req.body;
      const userId = req.user.userId;
  
      // Only teachers and students can use these registration links.
      if (!["TEACHER", "STUDENT"].includes(role)) {
        return res.status(400).json({
          message: "Only TEACHER and STUDENT registration links are allowed.",
        });
      }
  
      // Find the logged-in Organisation Admin's organisation.
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId },
          include: { organisation: true },
        });
  
      if (!assignment || !assignment.organisation.isActive) {
        return res.status(403).json({
          message: "Active organisation assignment not found.",
        });
      }
  
      // Generate a secure random token.
      const rawToken = crypto.randomBytes(32).toString("hex");
  
      // Store only the token hash in the database.
      const tokenHash = crypto
        .createHash("sha256")
        .update(rawToken)
        .digest("hex");
  
      // Registration link expires after 30 days.
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);
  
      const registrationLink =
        await prisma.organisationRegistrationLink.create({
          data: {
            organisationId: assignment.organisationId,
            role,
            tokenHash,
            expiresAt,
          },
        });
  
      const frontendUrl =
        process.env.FRONTEND_URL || "http://localhost:5173";
  
      const registrationUrl =
        `${frontendUrl}/register/${role.toLowerCase()}?token=${rawToken}`;
  
      return res.status(201).json({
        message: `${role} registration link created successfully.`,
        registrationLink: {
          id: registrationLink.id,
          role: registrationLink.role,
          url: registrationUrl,
          expiresAt: registrationLink.expiresAt,
        },
      });
    } catch (error) {
      console.error("Registration link creation error:", error);
  
      return res.status(500).json({
        message: "Unable to create registration link.",
      });
    }
  };
  const verifyRegistrationLink = async (req, res) => {
    try {
      const { token } = req.query;
  
      if (!token || typeof token !== "string") {
        return res.status(400).json({
          message: "Registration token is required.",
        });
      }
  
      const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
  
      const registrationLink =
        await prisma.organisationRegistrationLink.findUnique({
          where: { tokenHash },
          include: {
            organisation: {
              select: {
                id: true,
                name: true,
                isActive: true,
              },
            },
          },
        });
  
      if (!registrationLink) {
        return res.status(404).json({
          message: "Invalid registration link.",
        });
      }
  
      if (
        registrationLink.revokedAt ||
        registrationLink.expiresAt <= new Date() ||
        !registrationLink.organisation.isActive
      ) {
        return res.status(410).json({
          message: "This registration link has expired or is unavailable.",
        });
      }
  
      return res.status(200).json({
        message: "Registration link verified successfully.",
        registration: {
          role: registrationLink.role,
          organisationId: registrationLink.organisation.id,
          organisationName: registrationLink.organisation.name,
        },
      });
    } catch (error) {
      console.error("Registration link verification error:", error);
  
      return res.status(500).json({
        message: "Unable to verify registration link.",
      });
    }
  };
  const registerOrganisationMember = async (req, res) => {
    try {
      const { token, name, email, studentRegistrationNumber } = req.body;
  
      if (
        !token ||
        typeof token !== "string" ||
        !name ||
        typeof name !== "string" ||
        !name.trim()
      ) {
        return res.status(400).json({
          message: "Registration token and full name are required.",
        });
      }
  
      const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
  
      const registrationLink =
        await prisma.organisationRegistrationLink.findUnique({
          where: { tokenHash },
          include: { organisation: true },
        });
  
      if (
        !registrationLink ||
        registrationLink.revokedAt ||
        registrationLink.expiresAt <= new Date() ||
        !registrationLink.organisation.isActive
      ) {
        return res.status(410).json({
          message: "Registration link is invalid or expired.",
        });
      }
  
      const role = registrationLink.role;
  
      let normalizedEmail = null;
      let normalizedRegistrationNumber = null;
  
      if (role === "TEACHER") {
        if (typeof email !== "string" || !email.trim()) {
          return res.status(400).json({
            message: "Teacher email address is required.",
          });
        }
  
        normalizedEmail = email.trim().toLowerCase();
  
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
          return res.status(400).json({
            message: "Please enter a valid email address.",
          });
        }
      } else if (role === "STUDENT") {
        if (
          typeof studentRegistrationNumber !== "string" ||
          !studentRegistrationNumber.trim()
        ) {
          return res.status(400).json({
            message: "Student registration number is required.",
          });
        }
  
        normalizedRegistrationNumber =
          studentRegistrationNumber.trim().toUpperCase();
  
        if (email !== undefined && email !== null && email !== "") {
          if (typeof email !== "string" ||
              !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({
              message: "Please enter a valid email address.",
            });
          }
  
          normalizedEmail = email.trim().toLowerCase();
        }
      }
  
      const duplicateUser = await prisma.user.findFirst({
        where: {
          OR: [
            ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
            ...(normalizedRegistrationNumber
              ? [{ studentRegistrationNumber: normalizedRegistrationNumber }]
              : []),
          ],
        },
        select: { id: true },
      });
  
      if (duplicateUser) {
        return res.status(409).json({
          message: "Email or student registration number is already registered.",
        });
      }
  
      const activationToken = crypto.randomBytes(32).toString("hex");
  
      const activationTokenHash = crypto
        .createHash("sha256")
        .update(activationToken)
        .digest("hex");
  
      const activationExpiresAt = new Date(
        Date.now() + 24 * 60 * 60 * 1000
      );
  
      const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: name.trim(),
            email: normalizedEmail,
            studentRegistrationNumber: normalizedRegistrationNumber,
            password: null,
            isActivated: false,
            roles: {
              create: [{ role }],
            },
            organisationMemberships: {
              create: [{
                organisationId: registrationLink.organisationId,
                memberType: role,
              }],
            },
            activationTokens: {
              create: [{
                tokenHash: activationTokenHash,
                expiresAt: activationExpiresAt,
              }],
            },
          },
          select: {
            id: true,
            name: true,
            email: true,
            studentRegistrationNumber: true,
          },
        });
  
        return user;
      });
  
      const frontendUrl =
  process.env.FRONTEND_URL || "http://localhost:5173";

const activationUrl =
  `${frontendUrl}/activate-account?token=${activationToken}`;

if (role === "TEACHER") {
  try {
    await sendActivationEmail(
      normalizedEmail,
      activationUrl,
      result.name
    );
  } catch (emailError) {
    console.error("Teacher activation email failed:", emailError);

    return res.status(503).json({
      message:
        "Your account was created, but the activation email could not be sent. Please contact your organisation administrator.",
      user: result,
    });
  }
}

return res.status(201).json({
  message:
    role === "TEACHER"
      ? "Registration successful. An activation email has been sent."
      : "Registration successful. Account activation is required.",
  user: result,
  ...(role === "STUDENT" ? { activationUrl } : {}),
  activationExpiresAt,
});
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "Email or student registration number is already registered.",
        });
      }
    
      console.error("Member registration error:", error);
    
      return res.status(500).json({
        message: "Registration failed.",
      });
    }
  };
  const activateOrganisationMember = async (req, res) => {
    try {
      const { token, password } = req.body;
  
      if (
        !token ||
        typeof token !== "string" ||
        !password ||
        typeof password !== "string"
      ) {
        return res.status(400).json({
          message: "Activation token and password are required.",
        });
      }
  
      if (password.length < 8) {
        return res.status(400).json({
          message: "Password must contain at least 8 characters.",
        });
      }
  
      const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
  
      const activationRecord =
        await prisma.accountActivationToken.findUnique({
          where: { tokenHash },
          include: { user: true },
        });
  
      if (
        !activationRecord ||
        activationRecord.usedAt ||
        activationRecord.expiresAt <= new Date()
      ) {
        return res.status(410).json({
          message: "Activation link is invalid or expired.",
        });
      }
  
      if (activationRecord.user.isActivated) {
        return res.status(409).json({
          message: "This account is already activated.",
        });
      }
  
      const hashedPassword = await bcrypt.hash(password, 12);
  
      await prisma.$transaction(async (tx) => {
        const updated = await tx.accountActivationToken.updateMany({
          where: {
            id: activationRecord.id,
            usedAt: null,
            expiresAt: { gt: new Date() },
          },
          data: {
            usedAt: new Date(),
          },
        });
  
        if (updated.count !== 1) {
          throw new Error("ACTIVATION_TOKEN_ALREADY_USED");
        }
  
        await tx.user.update({
          where: { id: activationRecord.userId },
          data: {
            password: hashedPassword,
            isActivated: true,
          },
        });
      });
  
      return res.status(200).json({
        message: "Your account has been activated successfully.",
      });
    } catch (error) {
      if (error.message === "ACTIVATION_TOKEN_ALREADY_USED") {
        return res.status(410).json({
          message: "Activation link is invalid or expired.",
        });
      }
  
      console.error("Account activation error:", error);
  
      return res.status(500).json({
        message: "Account activation failed.",
      });
    }
  };
  const getRegistrationLinkHistory = async (req, res) => {
    try {
      const userId = req.user.userId;
  
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId },
        });
  
      if (!assignment) {
        return res.status(403).json({
          message: "Organisation Admin assignment not found.",
        });
      }
  
      const links = await prisma.organisationRegistrationLink.findMany({
        where: {
          organisationId: assignment.organisationId,
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          role: true,
          createdAt: true,
          expiresAt: true,
          revokedAt: true,
        },
      });
  
      const registrationLinks = links.map((link) => ({
        ...link,
        status: link.revokedAt
          ? "REVOKED"
          : link.expiresAt <= new Date()
            ? "EXPIRED"
            : "ACTIVE",
      }));
  
      return res.status(200).json({
        registrationLinks,
      });
    } catch (error) {
      console.error("Registration link history error:", error);
  
      return res.status(500).json({
        message: "Unable to retrieve registration link history.",
      });
    }
  };
  const revokeRegistrationLink = async (req, res) => {
    try {
      const userId = req.user.userId;
      const { id } = req.params;
  
      if (!id) {
        return res.status(400).json({
          message: "Registration link ID is required.",
        });
      }
  
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId },
        });
  
      if (!assignment) {
        return res.status(403).json({
          message: "Organisation Admin assignment not found.",
        });
      }
  
      const registrationLink =
        await prisma.organisationRegistrationLink.findFirst({
          where: {
            id,
            organisationId: assignment.organisationId,
          },
        });
  
      if (!registrationLink) {
        return res.status(404).json({
          message: "Registration link not found.",
        });
      }
  
      if (registrationLink.revokedAt) {
        return res.status(409).json({
          message: "This registration link has already been revoked.",
        });
      }
  
      await prisma.organisationRegistrationLink.update({
        where: { id },
        data: {
          revokedAt: new Date(),
        },
      });
  
      return res.status(200).json({
        message: "Registration link revoked successfully.",
      });
    } catch (error) {
      console.error("Registration link revocation error:", error);
  
      return res.status(500).json({
        message: "Unable to revoke registration link.",
      });
    }
  };
  module.exports = {
    createRegistrationLink,
    getRegistrationLinkHistory,
    revokeRegistrationLink,
    verifyRegistrationLink,
    registerOrganisationMember,
    activateOrganisationMember,
  };