
const prisma = require("../prisma");

// GET Student Study Materials
const getStudentStudyMaterials = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Find the logged-in student's active institutional record
    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        organisationId: true,
        classId: true,
      },
    });

    if (!studentRecord) {
      return res.status(404).json({
        message: "No active student record found.",
      });
    }

    // Student must belong to a class to access its materials
    if (!studentRecord.classId) {
      return res.status(200).json({
        message: "No class assigned to this student.",
        materials: [],
      });
    }

    // Fetch materials only for this student's organisation and class
    const materials = await prisma.studentMaterial.findMany({
      where: {
        organisationId: studentRecord.organisationId,
        classId: studentRecord.classId,
        isActive: true,
      },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
          },
        },
        uploadedBy: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      message: "Study materials loaded successfully.",
      materials,
    });
  } catch (error) {
    console.error("Student study materials error:", error);

    return res.status(500).json({
      message: "Unable to load study materials.",
    });
  }
};

module.exports = {
  getStudentStudyMaterials,
};
