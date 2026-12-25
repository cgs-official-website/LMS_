
const prisma = require("../prisma");

// Get the logged-in Teacher's profile
const getMyProfile = async (req, res) => {
  try {
    const userId = req.user.userId;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "Teacher profile not found",
      });
    }

    return res.status(200).json({
      message: "Teacher profile retrieved successfully",
      profile: user,
    });
  } catch (error) {
    console.error("Get teacher profile error:", error);

    return res.status(500).json({
      message: "Unable to retrieve teacher profile",
    });
  }
};

// Update the logged-in Teacher's name
const updateMyProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { name } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "A valid name is required",
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        name: name.trim(),
      },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        updatedAt: true,
      },
    });

    return res.status(200).json({
      message: "Teacher profile updated successfully",
      profile: updatedUser,
    });
  } catch (error) {
    console.error("Update teacher profile error:", error);

    return newResponse(res);
  }
};

function newResponse(res) {
  return res.status(500).json({
    message: "Unable to update teacher profile",
  });
}

module.exports = {
  getMyProfile,
  updateMyProfile,
};
