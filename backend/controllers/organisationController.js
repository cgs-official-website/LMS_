
const prisma = require("../prisma");

// Create a new organisation
const createOrganisation = async (req, res) => {
  try {
    const { name, email, phone, address, organisationType } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Organisation name is required",
      });
    }

    const organisation = await prisma.organisation.create({
      data: {
        name: name.trim(),
        email: email?.trim().toLowerCase() || null,
        phone: phone?.trim() || null,
        address: address?.trim() || null,
        organisationType: organisationType?.trim() || null,
      },
    });

    return res.status(201).json({
      message: "Organisation created successfully",
      organisation,
    });
  } catch (error) {
    console.error("Create organisation error:", error);

    return res.status(500).json({
      message: "Unable to create organisation",
    });
  }
};

// Get organisation details
const getOrganisationById = async (req, res) => {
  try {
    const { id } = req.params;

    const organisation = await prisma.organisation.findUnique({
      where: { id },
      include: {
        members: {
          select: {
            id: true,
            userId: true,
            memberType: true,
            createdAt: true,
          },
        },
      },
    });

    if (!organisation) {
      return res.status(404).json({
        message: "Organisation not found",
      });
    }

    return res.status(200).json({
      message: "Organisation retrieved successfully",
      organisation,
    });
  } catch (error) {
    console.error("Get organisation error:", error);

    return res.status(500).json({
      message: "Unable to retrieve organisation",
    });
  }
};
// Get the logged-in Organisation Admin's organisation
const getMyOrganisation = async (req, res) => {
    try {
      const userId = req.user.userId;
  
      const assignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId },
          include: {
            organisation: true,
          },
        });
  
      if (!assignment) {
        return res.status(404).json({
          message: "No organisation assigned to this admin",
        });
      }
  
      if (!assignment.organisation.isActive) {
        return res.status(403).json({
          message: "This organisation is inactive",
        });
      }
  
      return res.status(200).json({
        message: "Organisation retrieved successfully",
        organisation: assignment.organisation,
      });
    } catch (error) {
      console.error("Get my organisation error:", error);
  
      return res.status(500).json({
        message: "Unable to retrieve organisation",
      });
    }
  };

// Update the logged-in Organisation Admin's organisation
const updateMyOrganisation = async (req, res) => {
    try {
      const userId = req.user.userId;
  
      const {
        name,
        email,
        phone,
        address,
        organisationType,
      } = req.body;
  
      // Find the logged-in admin's organisation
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
      });
  
      if (!organisation) {
        return res.status(404).json({
          message: "Organisation not found",
        });
      }
  
      if (!organisation.isActive) {
        return res.status(403).json({
          message: "This organisation is inactive",
        });
      }
  
      // Validate the organisation name
      if (name !== undefined && !name.trim()) {
        return res.status(400).json({
          message: "Organisation name cannot be empty",
        });
      }
  
      // Update only permitted fields
      const updatedOrganisation = await prisma.organisation.update({
        where: { id: assignment.organisationId },
        data: {
          ...(name !== undefined && { name: name.trim() }),
          ...(email !== undefined && {
            email: email.trim().toLowerCase() || null,
          }),
          ...(phone !== undefined && {
            phone: phone.trim() || null,
          }),
          ...(address !== undefined && {
            address: address.trim() || null,
          }),
          ...(organisationType !== undefined && {
            organisationType: organisationType.trim() || null,
          }),
        },
      });
  
      return res.status(200).json({
        message: "Organisation profile updated successfully",
        organisation: updatedOrganisation,
      });
    } catch (error) {
      console.error("Update organisation error:", error);
  
      return res.status(500).json({
        message: "Unable to update organisation profile",
      });
    }
  };
  
// Assign an Organisation Admin to an organisation
const assignOrganisationAdmin = async (req, res) => {
    try {
      const { userId, organisationId } = req.body;
  
      if (!userId || !organisationId) {
        return res.status(400).json({
          message: "User ID and Organisation ID are required",
        });
      }
  
      // Check whether the user exists
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });
  
      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }
  
      // Verify the user has the Organisation Admin role
      const roleAssignment = await prisma.userRoleAssignment.findFirst({
        where: {
          userId,
          role: "ORGANISATION_ADMIN",
        },
      });
  
      if (!roleAssignment) {
        return res.status(400).json({
          message: "This user does not have the Organisation Admin role",
        });
      }
  
      // Check whether the organisation exists
      const organisation = await prisma.organisation.findUnique({
        where: { id: organisationId },
      });
  
      if (!organisation) {
        return res.status(404).json({
          message: "Organisation not found",
        });
      }
  
      // Prevent assigning the same admin to multiple organisations
      const existingAssignment =
        await prisma.organisationAdminAssignment.findUnique({
          where: { userId },
        });
  
      if (existingAssignment) {
        return res.status(409).json({
          message: "This Organisation Admin is already assigned to an organisation",
        });
      }
  
      const assignment = await prisma.organisationAdminAssignment.create({
        data: {
          userId,
          organisationId,
        },
      });
  
      return res.status(201).json({
        message: "Organisation Admin assigned successfully",
        assignment,
      });
    } catch (error) {
      console.error("Assign Organisation Admin error:", error);
  
      return res.status(500).json({
        message: "Unable to assign Organisation Admin",
      });
    }
  };

  module.exports = {
    createOrganisation,
    getOrganisationById,
    assignOrganisationAdmin,
    getMyOrganisation,
    updateMyOrganisation,
  };