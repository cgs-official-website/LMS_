
const prisma = require("../prisma");

const getStudentTimetable = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Find the logged-in student's active class
    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        classId: true,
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

    if (!studentRecord.classId) {
      return res.status(200).json({
        message: "No class assigned.",
        className: null,
        section: null,
        timetable: [],
      });
    }

    // Fetch timetable for the student's class
    const timetable = await prisma.timetableEntry.findMany({
      where: {
        classId: studentRecord.classId,
        isActive: true,
      },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        teacher: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: [
        { day: "asc" },
        { startTime: "asc" },
      ],
    });

    return res.status(200).json({
      message: "Student timetable fetched successfully.",
      className: studentRecord.class.name,
      section: studentRecord.class.section,
      timetable,
      totalClasses: timetable.length,
    });
  } catch (error) {
    console.error("Get Student Timetable Error:", error);

    return res.status(500).json({
      message: "Unable to fetch student timetable.",
    });
  }
};

module.exports = {
  getStudentTimetable,
};
