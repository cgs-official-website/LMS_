
const fs = require("fs/promises");
const path = require("path");

const DATA_FOLDER = path.join(__dirname, "../data");

async function readUserData(fileName, userId) {
  const filePath = path.join(DATA_FOLDER, fileName);

  try {
    const content = await fs.readFile(filePath, "utf8");
    const data = JSON.parse(content);

    return Array.isArray(data[userId]) ? data[userId] : [];
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }

    throw error;
  }
}

async function getInstructorReports(req, res) {
  try {
    const userId = req.user.userId;

    const [courses, learners, submissions, grades] =
      await Promise.all([
        readUserData("instructorCourses.json", userId),
        readUserData("instructorLearners.json", userId),
        readUserData("instructorSubmissions.json", userId),
        readUserData("instructorGrades.json", userId),
      ]);

    const courseReports = courses.map((course) => {
      const courseLearners = learners.filter(
        (learner) => learner.course === course.title
      );

      const courseSubmissions = submissions.filter(
        (submission) => submission.course === course.title
      );

      const courseGrades = grades.filter(
        (grade) => grade.course === course.title
      );

      const totalLearners = courseLearners.length;

      const average = (records, field) => {
        const values = records
          .map((record) => Number(record[field]))
          .filter((value) => Number.isFinite(value));

        if (values.length === 0) return 0;

        return Math.round(
          values.reduce((sum, value) => sum + value, 0) /
            values.length
        );
      };

      const activeLearners = courseLearners.filter(
        (learner) => learner.status === "Active"
      ).length;

      return {
        id: course.id,
        title: course.title,
        category: course.category,
        learners: totalLearners,
        completion: average(courseLearners, "progress"),
        averageScore: average(courseLearners, "score"),
        engagement:
          totalLearners > 0
            ? Math.round((activeLearners / totalLearners) * 100)
            : 0,
        submissions: courseSubmissions.length,
        gradedAssessments: courseGrades.filter(
          (grade) => grade.status === "Graded"
        ).length,
        pendingAssessments: courseGrades.filter(
          (grade) => grade.status === "Pending"
        ).length,
      };
    });

    const totalLearners = learners.length;

    const averageOf = (records, field) => {
      if (records.length === 0) return 0;

      return Math.round(
        records.reduce(
          (sum, record) => sum + Number(record[field] || 0),
          0
        ) / records.length
      );
    };

    const activeLearners = learners.filter(
      (learner) => learner.status === "Active"
    ).length;

    const gradedRecords = grades.filter(
      (grade) =>
        grade.status === "Graded" &&
        grade.marks !== "" &&
        Number.isFinite(Number(grade.marks))
    );

    const averageGrade =
      gradedRecords.length > 0
        ? Math.round(
            (gradedRecords.reduce(
              (sum, grade) =>
                sum +
                (Number(grade.marks) / Number(grade.maxMarks)) *
                  100,
              0
            ) /
              gradedRecords.length) *
              10
          ) / 10
        : 0;

    return res.status(200).json({
      message: "Instructor reports fetched successfully.",
      summary: {
        totalCourses: courses.length,
        totalLearners,
        averageCompletion: averageOf(learners, "progress"),
        averageScore: averageOf(learners, "score"),
        averageEngagement:
          totalLearners > 0
            ? Math.round((activeLearners / totalLearners) * 100)
            : 0,
        totalSubmissions: submissions.length,
        totalGrades: grades.length,
        gradedAssessments: gradedRecords.length,
        averageGrade,
      },
      courses: courseReports,
    });
  } catch (error) {
    console.error("Get instructor reports error:", error);

    return res.status(500).json({
      message: "Unable to fetch instructor reports.",
    });
  }
}

module.exports = {
  getInstructorReports,
};
