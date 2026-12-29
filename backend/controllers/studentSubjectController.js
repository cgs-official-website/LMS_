
const prisma = require("../prisma");

// GET Subjects assigned to the logged-in student's class
const getStudentSubjects = async (req, res) => {
  try {
    const userId = req.user.userId;

    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        id: true,
        organisationId: true,
        classId: true,
        class: {
          select: {
            id: true,
            name: true,
            section: true,
            classSubjects: {
              where: {
                subject: {
                  isActive: true,
                },
              },
              select: {
                subject: {
                  select: {
                    id: true,
                    name: true,
                    code: true,
                    description: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!studentRecord) {
      return res.status(404).json({
        message: "No active student record found.",
      });
    }

    if (!studentRecord.class) {
      return res.status(200).json({
        message: "No class has been assigned to this student yet.",
        className: null,
        subjects: [],
        totalSubjects: 0,
      });
    }

    const subjects = studentRecord.class.classSubjects.map(
      (item) => item.subject
    );

    return res.status(200).json({
      message: "Student subjects fetched successfully.",
      className: studentRecord.class.name,
      section: studentRecord.class.section,
      subjects,
      totalSubjects: subjects.length,
    });
  } catch (error) {
    console.error("Get Student Subjects Error:", error);

    return res.status(500).json({
      message: "Unable to fetch student subjects.",
    });
  }
};

module.exports = {
  getStudentSubjects,
};
