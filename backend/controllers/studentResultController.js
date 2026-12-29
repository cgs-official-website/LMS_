
const prisma = require("../prisma");

const getStudentResults = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Get the student's active institutional record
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

    if (!studentRecord.classId) {
      return res.status(200).json({
        message: "No class assigned to this student.",
        results: [],
      });
    }

    // Fetch only this student's published results
    const results = await prisma.examinationResult.findMany({
      where: {
        userId,
        isPublished: true,
        examination: {
          is: {
            classId: studentRecord.classId,
            class: {
              is: {
                organisationId: studentRecord.organisationId,
              },
            },
          },
        },
      },
      select: {
        id: true,
        totalMarks: true,
        obtainedMarks: true,
        percentage: true,
        isPassed: true,
        publishedAt: true,

        examination: {
          select: {
            id: true,
            title: true,
            totalMarks: true,
            passingMarks: true,
            subject: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },

        attempt: {
          select: {
            attemptNumber: true,
            submittedAt: true,
          },
        },
      },
      orderBy: {
        publishedAt: "desc",
      },
    });

    const formattedResults = results.map((result) => ({
      id: result.id,
      examinationId: result.examination.id,
      examinationTitle: result.examination.title,
      subject: result.examination.subject,
      totalMarks: Number(result.totalMarks),
      obtainedMarks: Number(result.obtainedMarks),
      percentage: Number(result.percentage),
      passingMarks: result.examination.passingMarks,
      isPassed: result.isPassed,
      publishedAt: result.publishedAt,
      attemptNumber: result.attempt.attemptNumber,
      submittedAt: result.attempt.submittedAt,
    }));

    const totalExaminations = formattedResults.length;

    const passedExaminations = formattedResults.filter(
      (result) => result.isPassed
    ).length;

    const failedExaminations =
      totalExaminations - passedExaminations;

    const averagePercentage =
      totalExaminations > 0
        ? Number(
            (
              formattedResults.reduce(
                (sum, result) => sum + result.percentage,
                0
              ) / totalExaminations
            ).toFixed(2)
          )
        : 0;

    return res.status(200).json({
      message: "Student results loaded successfully.",
      summary: {
        totalExaminations,
        passedExaminations,
        failedExaminations,
        averagePercentage,
      },
      results: formattedResults,
    });
  } catch (error) {
    console.error("Student results error:", error);

    return res.status(500).json({
      message: "Unable to load student results.",
    });
  }
};

module.exports = {
  getStudentResults,
};
