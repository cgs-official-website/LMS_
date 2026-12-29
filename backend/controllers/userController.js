
const prisma = require("../prisma");
const bcrypt = require("bcryptjs");

const createUser = async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const { name, email, password, role, organisationId } = body;
    const validRoles = ["LEARNER", "ORGANISATION_ADMIN", "INSTRUCTOR"];

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        message: "Name, email, password and role are required",
      });
    }

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof role !== "string"
    ) {
      return res.status(400).json({
        message: "Name, email, password and role must be valid strings",
      });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedName || !normalizedEmail || !password.trim()) {
      return res.status(400).json({
        message: "Name, email and password cannot be empty",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: "A valid email address is required",
      });
    }

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        message: "Password must be between 8 and 128 characters",
      });
    }

    if (!validRoles.includes(role)) {
      return res.status(400).json({
        message: "Invalid role",
      });
    }

    if (
      role === "ORGANISATION_ADMIN" &&
      typeof organisationId !== "string"
    ) {
      return res.status(400).json({
        message: "A valid organisationId is required for Organisation Admin",
      });
    }

    if (
      role === "ORGANISATION_ADMIN" &&
      !organisationId.trim()
    ) {
      return res.status(400).json({
        message: "A valid organisationId is required for Organisation Admin",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.$transaction(async (transaction) => {
      const existingUser = await transaction.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });

      if (existingUser) {
        const error = new Error("Email already registered");
        error.code = "DUPLICATE_EMAIL";
        throw error;
      }

      if (role === "ORGANISATION_ADMIN") {
        const organisation = await transaction.organisation.findUnique({
          where: { id: organisationId.trim() },
          select: { id: true },
        });

        if (!organisation) {
          const error = new Error("Organisation not found");
          error.code = "INVALID_ORGANISATION";
          throw error;
        }
      }

      const created = await transaction.user.create({
        data: {
          name: normalizedName,
          email: normalizedEmail,
          password: hashedPassword,
          roles: {
            create: [{ role }],
          },
          ...(role === "ORGANISATION_ADMIN" && {
            memberships: {
              create: [{
                organisationId: organisationId.trim(),
                roleAssignments: {
                  create: [{ role: "ORGANISATION_ADMIN" }],
                },
              }],
            },
          }),
        },
        select: {
          id: true,
          name: true,
          email: true,
          roles: {
            select: { role: true },
          },
          memberships: {
            select: {
              organisationId: true,
              roleAssignments: {
                select: { role: true },
              },
            },
          },
        },
      });

      await transaction.auditLog.create({
        data: {
          actorId: req.user.userId,
          targetUserId: created.id,
          organisationId:
            role === "ORGANISATION_ADMIN"
              ? organisationId.trim()
              : null,
          action: "USER_CREATED",
          resourceType: "User",
          resourceId: created.id,
          after: {
            name: created.name,
            email: created.email,
            role,
          },
          ipAddress: req.ip,
        },
      });

      return created;
    });

    return res.status(201).json({
      message: "User created successfully",
      user,
    });
  } catch (error) {
    if (
      error.code === "DUPLICATE_EMAIL" ||
      error.code === "P2002"
    ) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    if (
      error.code === "INVALID_ORGANISATION" ||
      error.code === "P2003"
    ) {
      return res.status(400).json({
        message: "Organisation not found",
      });
    }

    console.error("Create user error:", error);

    return res.status(500).json({
      message: "Unable to create user",
    });
  }
};

// Get all users
const getAllUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        roles: {
          select: {
            role: true,
          },
        },
        memberships: {
          select: {
            id: true,
            organisationId: true,
            status: true,
            joinedAt: true,
            organisation: {
              select: {
                name: true,
              },
            },
            roleAssignments: {
              select: {
                role: true,
              },
            },
          },
        },
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.status(200).json({
      message: "Users retrieved successfully",
      totalUsers: users.length,
      users,
    });
  } catch (error) {
    console.error("Get users error:", error);

    res.status(500).json({
      message: "Unable to retrieve users",
    });
  }
};

// Get a single user by ID
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        roles: {
          select: {
            role: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json({
      message: "User retrieved successfully",
      user,
    });
  } catch (error) {
    console.error("Get user error:", error);

    res.status(500).json({
      message: "Unable to retrieve user",
    });
  }
};

// Update user details
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email } = req.body || {};

    if (name === undefined && email === undefined) {
      return res.status(400).json({
        message: "At least one editable user field is required",
      });
    }

    if (name !== undefined && (typeof name !== "string" || !name.trim())) {
      return res.status(400).json({
        message: "Name cannot be empty",
      });
    }

    if (
      email !== undefined &&
      (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      )
    ) {
      return res.status(400).json({
        message: "A valid email is required",
      });
    }

    const updatedUser = await prisma.$transaction(async (transaction) => {
      const existingUser = await transaction.user.findUnique({
        where: { id },
      });

      if (!existingUser) {
        const error = new Error("User not found");
        error.code = "P2025";
        throw error;
      }

      const updated = await transaction.user.update({
        where: { id },
        data: {
          ...(name !== undefined && { name: name.trim() }),
          ...(email !== undefined && {
            email: email.trim().toLowerCase(),
          }),
        },
        select: {
          id: true,
          name: true,
          email: true,
          isActive: true,
          roles: {
            select: { role: true },
          },
          updatedAt: true,
        },
      });

      await transaction.auditLog.create({
        data: {
          actorId: req.user.userId,
          targetUserId: id,
          action: "USER_UPDATED",
          resourceType: "User",
          resourceId: id,
          before: {
            name: existingUser.name,
            email: existingUser.email,
          },
          after: {
            name: updated.name,
            email: updated.email,
          },
          ipAddress: req.ip,
        },
      });

      return updated;
    });

    res.status(200).json({
      message: "User updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    console.error("Update user error:", error);

    res.status(500).json({
      message: "Unable to update user",
    });
  }
};

// Delete user
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    await prisma.$transaction(async (transaction) => {
      await transaction.user.delete({
        where: { id },
      });

      await transaction.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "USER_DELETED",
          resourceType: "User",
          resourceId: id,
          before: {
            name: user.name,
            email: user.email,
          },
          ipAddress: req.ip,
        },
      });
    });

    res.status(200).json({
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error("Delete user error:", error);

    res.status(500).json({
      message: "Unable to delete user",
    });
  }
};

// Get logged-in user's profile
const getMyProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        education: true,
        skills: true,
        interests: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json({
      message: "Profile retrieved successfully",
      user,
    });
  } catch (error) {
    console.error("Get profile error:", error);

    res.status(500).json({
      message: "Unable to retrieve profile",
    });
  }
};

// Update logged-in user's profile
const updateMyProfile = async (req, res) => {
  try {
    const { phone, education, skills, interests } = req.body;

    const updatedUser = await prisma.user.update({
      where: { id: req.user.userId },
      data: {
        ...(phone !== undefined && { phone: phone.trim() }),
        ...(education !== undefined && { education: education.trim() }),
        ...(skills !== undefined && { skills: skills.trim() }),
        ...(interests !== undefined && { interests: interests.trim() }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        education: true,
        skills: true,
        interests: true,
      },
    });

    res.status(200).json({
      message: "Profile updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update profile error:", error);

    res.status(500).json({
      message: "Unable to update profile",
    });
  }
};

// Activate or deactivate a user (Super Admin)
const updateUserStatus = async (req, res) => {
  const { isActive } = req.body || {};

  if (typeof isActive !== "boolean") {
    return res.status(400).json({
      message: "isActive must be a boolean",
    });
  }

  try {
    const user = await prisma.$transaction(async (transaction) => {
      const before = await transaction.user.findUnique({
        where: { id: req.params.id },
      });

      if (!before) {
        const error = new Error("User not found");
        error.code = "P2025";
        throw error;
      }

      const updated = await transaction.user.update({
        where: { id: req.params.id },
        data: { isActive },
        select: {
          id: true,
          name: true,
          email: true,
          isActive: true,
          updatedAt: true,
        },
      });

      await transaction.auditLog.create({
        data: {
          actorId: req.user.userId,
          targetUserId: updated.id,
          action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
          resourceType: "User",
          resourceId: updated.id,
          before: {
            isActive: before.isActive,
          },
          after: {
            isActive,
          },
          ipAddress: req.ip,
        },
      });

      return updated;
    });

    return res.json({
      message: `User ${isActive ? "activated" : "deactivated"}`,
      user,
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "User not found",
      });
    }

    console.error("Update user status error:", error);

    return res.status(500).json({
      message: "Unable to update user status",
    });
  }
};

module.exports = {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getMyProfile,
  updateMyProfile,
  updateUserStatus,
};
