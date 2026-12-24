
const prisma = require("../prisma");

// GET Student Profile
const getStudentProfile = async (req, res) => {
  try {
    const userId = req.user.userId;

    const user = await prisma.user.findUnique({
      where: { id: userId },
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

    if (!user) {
      return res.status(404).json({
        message: "Student account not found.",
      });
    }

    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      include: {
        organisation: {
          select: { name: true },
        },
        class: {
          select: {
            name: true,
            section: true,
          },
        },
      },
    });

    if (!studentRecord) {
      return res.status(404).json({
        message: "No active student record found.",
      });
    }

    return res.status(200).json({
      message: "Student profile fetched successfully.",
      profile: {
        ...user,
        rollNumber: studentRecord.rollNumber,
        institutionName: studentRecord.organisation.name,
        className: studentRecord.class?.name || "Not assigned",
        section: studentRecord.class?.section || null,
        admissionYear: studentRecord.admissionYear,
      },
    });
  } catch (error) {
    console.error("Get Student Profile Error:", error);

    return res.status(500).json({
      message: "Unable to fetch student profile.",
    });
  }
};

// UPDATE Student Profile
const updateStudentProfile = async (req, res) => {
  try {
    const userId = req.user.userId;

    const {
      name,
      email,
      phone,
      education,
      skills,
      interests,
    } = req.body;

    const stringFields = {
      name,
      email,
      phone,
      education,
      skills,
      interests,
    };

    for (const [field, value] of Object.entries(stringFields)) {
      if (value !== undefined && value !== null && typeof value !== "string") {
        return res.status(400).json({
          message: `${field} must be text.`,
        });
      }
    }

    if (name !== undefined && !name.trim()) {
      return res.status(400).json({
        message: "Name cannot be empty.",
      });
    }

    if (email !== undefined) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(email.trim())) {
        return res.status(400).json({
          message: "Please enter a valid email address.",
        });
      }
    }

    const updateData = {};

    if (name !== undefined) updateData.name = name.trim();
    if (email !== undefined) updateData.email = email.trim().toLowerCase();
    if (phone !== undefined) updateData.phone = phone.trim() || null;
    if (education !== undefined) updateData.education = education.trim() || null;
    if (skills !== undefined) updateData.skills = skills.trim() || null;
    if (interests !== undefined) updateData.interests = interests.trim() || null;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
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

    return res.status(200).json({
      message: "Student profile updated successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update Student Profile Error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This email address is already registered.",
      });
    }

    return res.status(500).json({
      message: "Unable to update student profile.",
    });
  }
};

module.exports = {
  getStudentProfile,
  updateStudentProfile,
};
