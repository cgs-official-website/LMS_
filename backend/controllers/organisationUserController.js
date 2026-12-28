
const prisma = require("../prisma");

// Get all users belonging to the logged-in admin's organisation
const getOrganisationUsers = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Find the admin's organisation
    const assignment =
      await prisma.organisationAdminAssignment.findUnique({
        where: { userId },
      });

    if (!assignment) {
      return res.status(404).json({
        message: "No organisation assigned to this admin",
      });
    }

    // Check whether the organisation is active
    const organisation = await prisma.organisation.findUnique({
      where: { id: assignment.organisationId },
      select: { isActive: true },
    });

    if (!organisation || !organisation.isActive) {
      return res.status(403).json({
        message: "Organisation is inactive or unavailable",
      });
    }

    // Retrieve only this organisation's members
    const members = await prisma.organisationMember.findMany({
      where: {
        organisationId: assignment.organisationId,
      },
      include: {
        user: {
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
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      message: "Organisation users retrieved successfully",
      totalUsers: members.length,
      users: members,
    });
  } catch (error) {
    console.error("Get organisation users error:", error);

    return res.status(500).json({
      message: "Unable to retrieve organisation users",
    });
  }
};

const bcrypt = require("bcryptjs");

// Create a user inside the logged-in admin's organisation
const createOrganisationUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const adminId = req.user.userId;

    const allowedRoles = [
      "STUDENT",
      "LEARNER",
      "TEACHER",
      "INSTRUCTOR",
    ];

    if (!name?.trim() || !email?.trim() || !password || !role) {
      return res.status(400).json({
        message: "Name, email, password and role are required",
      });
    }

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        message: "Invalid member role",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters",
      });
    }

    // Find the admin's organisation
    const assignment =
      await prisma.organisationAdminAssignment.findUnique({
        where: { userId: adminId },
      });

    if (!assignment) {
      return res.status(404).json({
        message: "No organisation assigned to this admin",
      });
    }

    // Verify that the organisation is active
    const organisation = await prisma.organisation.findUnique({
      where: { id: assignment.organisationId },
      select: { isActive: true },
    });

    if (!organisation || !organisation.isActive) {
      return res.status(403).json({
        message: "Organisation is inactive or unavailable",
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

    // Create user, assign role and add organisation membership
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        roles: {
          create: [{ role }],
        },
        organisationMemberships: {
          create: [{
            organisationId: assignment.organisationId,
            memberType: role,
          }],
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        createdAt: true,
        roles: {
          select: { role: true },
        },
      },
    });

    return res.status(201).json({
      message: "Organisation user created successfully",
      user,
    });
  } catch (error) {
    console.error("Create organisation user error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This email is already registered",
      });
    }

    return res.status(500).json({
      message: "Unable to create organisation user",
    });
  }
};

// Update a member belonging to the logged-in admin's organisation
const updateOrganisationUser = async (req, res) => {
    try {
      const adminId = req.user.userId;
      const { id } = req.params;
      const { name } = req.body;
  
      if (name === undefined) {
        return res.status(400).json({
          message: "Name is required for update",
        });
      }
  
      if (name !== undefined &&
          (typeof name !== "string" || !name.trim())) {
        return res.status(400).json({
          message: "Name cannot be empty",
        });
      }
  
      // Find the admin's organisation
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId: adminId },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      // Verify the organisation is active
      const organisation = await prisma.organisation.findUnique({
        where: { id: assignment.organisationId },
        select: { isActive: true },
      });
  
      if (!organisation || !organisation.isActive) {
        return res.status(403).json({
          message: "Organisation is inactive or unavailable",
        });
      }
  
      // Verify that the target user belongs to this organisation
      const membership = await prisma.organisationMember.findUnique({
        where: {
          organisationId_userId: {
            organisationId: assignment.organisationId,
            userId: id,
          },
        },
      });
  
      if (!membership) {
        return res.status(404).json({
          message: "User not found in your organisation",
        });
      }
  
      // Update only permitted fields
      const updatedUser = await prisma.user.update({
        where: { id },
        data: {
          name: name.trim(),
        },
        select: {
          id: true,
          name: true,
          email: true,
          updatedAt: true,
        },
      });
  
      return res.status(200).json({
        message: "Organisation user updated successfully",
        user: updatedUser,
      });
    } catch (error) {
      console.error("Update organisation user error:", error);
  
      return res.status(500).json({
        message: "Unable to update organisation user",
      });
    }
  };
  // Remove a member from the logged-in admin's organisation
const removeOrganisationUser = async (req, res) => {
  try {
    const adminId = req.user.userId;
    const { id } = req.params;

    // Find the admin's organisation
    const assignment =
      await prisma.organisationAdminAssignment.findUnique({
        where: { userId: adminId },
      });

    if (!assignment) {
      return res.status(404).json({
        message: "No organisation assigned to this admin",
      });
    }

    // Verify that the organisation is active
    const organisation = await prisma.organisation.findUnique({
      where: { id: assignment.organisationId },
      select: { isActive: true },
    });

    if (!organisation || !organisation.isActive) {
      return res.status(403).json({
        message: "Organisation is inactive or unavailable",
      });
    }

    // Verify that the member belongs to this organisation
    const membership = await prisma.organisationMember.findUnique({
      where: {
        organisationId_userId: {
          organisationId: assignment.organisationId,
          userId: id,
        },
      },
    });

    if (!membership) {
      return res.status(404).json({
        message: "User not found in your organisation",
      });
    }

    // Remove only the organisation membership
    await prisma.organisationMember.delete({
      where: {
        organisationId_userId: {
          organisationId: assignment.organisationId,
          userId: id,
        },
      },
    });

    return res.status(200).json({
      message: "Member removed from your organisation successfully",
    });
  } catch (error) {
    console.error("Remove organisation user error:", error);

    return res.status(500).json({
      message: "Unable to remove organisation member",
    });
  }
};



module.exports = {
  getOrganisationUsers,
  createOrganisationUser,
  updateOrganisationUser,
  removeOrganisationUser,
};