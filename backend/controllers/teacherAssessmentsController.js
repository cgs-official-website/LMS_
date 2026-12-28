
const fs = require("fs/promises");
const path = require("path");

const dataFile = path.join(__dirname, "../data/teacherAssessments.json");

async function readAssessments() {
  try {
    const content = await fs.readFile(dataFile, "utf8");
    return JSON.parse(content);
  } catch (error) {
    if (error.code === "ENOENT") {
      await fs.mkdir(path.dirname(dataFile), { recursive: true });
      await fs.writeFile(dataFile, JSON.stringify({}, null, 2));
      return {};
    }
    throw error;
  }
}

async function saveAssessments(data) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2));
}

async function getMyAssessments(req, res) {
  try {
    const data = await readAssessments();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = [
        {
          id: 1,
          title: "Programming Fundamentals Quiz",
          course: "Introduction to Programming",
          type: "Quiz",
          totalMarks: 20,
          duration: 30,
          status: "Published",
        },
        {
          id: 2,
          title: "Web Development Examination",
          course: "Web Development Fundamentals",
          type: "Exam",
          totalMarks: 100,
          duration: 90,
          status: "Draft",
        },
      ];

      await saveAssessments(data);
    }

    res.json({ assessments: data[userId] });
  } catch (error) {
    console.error("Get assessments error:", error);
    res.status(500).json({ message: "Unable to fetch assessments." });
  }
}

async function createAssessment(req, res) {
  try {
    const { title, course, type, totalMarks, duration } = req.body;

    if (
      !title?.trim() ||
      !course?.trim() ||
      !["Quiz", "Exam", "Test"].includes(type) ||
      !Number.isFinite(Number(totalMarks)) ||
      Number(totalMarks) <= 0 ||
      !Number.isFinite(Number(duration)) ||
      Number(duration) <= 0
    ) {
      return res.status(400).json({ message: "Please provide valid assessment details." });
    }

    const data = await readAssessments();
    const userId = req.user.userId;

    if (!data[userId]) data[userId] = [];

    const assessment = {
      id: Date.now(),
      title: title.trim(),
      course: course.trim(),
      type,
      totalMarks: Number(totalMarks),
      duration: Number(duration),
      status: "Draft",
    };

    data[userId].push(assessment);
    await saveAssessments(data);

    res.status(201).json({ assessment });
  } catch (error) {
    console.error("Create assessment error:", error);
    res.status(500).json({ message: "Unable to create assessment." });
  }
}

async function deleteAssessment(req, res) {
  try {
    const data = await readAssessments();
    const userId = req.user.userId;

    if (!data[userId]) {
      return res.status(404).json({ message: "Assessment not found." });
    }

    const assessmentId = Number(req.params.id);
    const updated = data[userId].filter(
      (item) => item.id !== assessmentId
    );

    if (updated.length === data[userId].length) {
      return res.status(404).json({ message: "Assessment not found." });
    }

    data[userId] = updated;
    await saveAssessments(data);

    res.json({ message: "Assessment deleted successfully." });
  } catch (error) {
    console.error("Delete assessment error:", error);
    res.status(500).json({ message: "Unable to delete assessment." });
  }
}

module.exports = {
  getMyAssessments,
  createAssessment,
  deleteAssessment,
};
