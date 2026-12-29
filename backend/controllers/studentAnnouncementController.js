
const prisma = require("../prisma");

const getStudentAnnouncements = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Get the active student's institution and class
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

    const now = new Date();

    // Fetch published announcements for this institution
    const announcements = await prisma.studentAnnouncement.findMany({
      where: {
        organisationId: studentRecord.organisationId,
        isPublished: true,

        // Students see institution-wide announcements
        // and announcements targeted to their own class.
        ...(studentRecord.classId
          ? {
              OR: [
                { classId: null },
                { classId: studentRecord.classId },
              ],
            }
          : {
              classId: null,
            }),

        // Exclude expired announcements
        AND: [
          {
            OR: [
              { expiresAt: null },
              { expiresAt: { gt: now } },
            ],
          },
        ],
      },

      include: {
        createdBy: {
          select: {
            name: true,
          },
        },
        class: {
          select: {
            name: true,
            section: true,
          },
        },
      },

      orderBy: [
        {
          publishedAt: "desc",
        },
        {
          createdAt: "desc",
        },
      ],
    });

    return res.status(200).json({
      message: "Student announcements loaded successfully.",
      announcements,
      total: announcements.length,
    });
  } catch (error) {
    console.error("Student announcements error:", error);

    return res.status(500).json({
      message: "Unable to load student announcements.",
    });
  }
};

module.exports = {
  getStudentAnnouncements,
};
