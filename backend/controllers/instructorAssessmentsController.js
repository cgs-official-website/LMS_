
const fs = require("fs/promises");
const path = require("path");

const DATA_FILE = path.join(__dirname, "../data/instructorAssessments.json");

const initialAssessments = [
  {
    id: 1,
    title: "React Fundamentals Quiz",
    course: "Full Stack Web Development",
    type: "Quiz",
    questions: 20,
    duration: 30,
    totalMarks: 20,
    submissions: 68,
    learners: 85,
    dueDate: "2026-12-22",
    status: "Published",
  },
  {
    id: 2,
    title: "JavaScript Programming Test",
    course: "JavaScript Masterclass",
    type: "Examination",
    questions: 30,
    duration: 60,
    totalMarks: 50,
    submissions: 42,
    learners: 60,
    dueDate: "2026-12-25",
    status: "Published",
  },
  {
    id: 3,
    title: "Database Concepts Assessment",
    course: "Database Management",
    type: "Assignment",
    questions: 10,
    duration: 45,
    totalMarks: 25,
    submissions: 0,
    learners: 45,
    dueDate: "2026-12-28",
    status: "Draft",
  },
  {
    id: 4,
    title: "HTML and CSS Knowledge Check",
    course: "Frontend Development",
    type: "Quiz",
    questions: 15,
    duration: 20,
    totalMarks: 15,
    submissions: 35,
    learners: 55,
    dueDate: "2026-12-18",
    status: "Closed",
  },
];

async function readAssessmentsData() {
  try {
    const content = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(content);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;

    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify({}, null, 2));
    return {};
  }
}

async function writeAssessmentsData(data) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
}

function validateAssessment(body) {
  const {
    title,
    course,
    type,
    questions,
    duration,
    totalMarks,
    dueDate,
    status,
  } = body;

  if (
    !title?.trim() ||
    !course?.trim() ||
    !dueDate ||
    !["Quiz", "Examination", "Assignment"].includes(type) ||
    !["Draft", "Published", "Closed"].includes(status)
  ) {
    return "Please provide valid assessment details.";
  }

  if (
    !Number.isInteger(Number(questions)) ||
    Number(questions) < 1 ||
    !Number.isInteger(Number(duration)) ||
    Number(duration) < 1 ||
    !Number.isInteger(Number(totalMarks)) ||
    Number(totalMarks) < 1
  ) {
    return "Questions, duration and total marks must be positive whole numbers.";
  }

  return null;
}

async function getMyAssessments(req, res) {
  try {
    const data = await readAssessmentsData();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = initialAssessments;
      await writeAssessmentsData(data);
    }

    return res.status(200).json({
      message: "Assessments fetched successfully.",
      assessments: data[userId],
    });
  } catch (error) {
    console.error("Get assessments error:", error);
    return res.status(500).json({
      message: "Unable to fetch assessments.",
    });
  }
}

async function createAssessment(req, res) {
  try {
    const validationError = validateAssessment(req.body);

    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const data = await readAssessmentsData();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = initialAssessments;
    }

    const assessment = {
      id: Date.now(),
      title: req.body.title.trim(),
      course: req.body.course.trim(),
      type: req.body.type,
      questions: Number(req.body.questions),
      duration: Number(req.body.duration),
      totalMarks: Number(req.body.totalMarks),
      dueDate: req.body.dueDate,
      status: req.body.status,
      submissions: 0,
      learners: 0,
    };

    data[userId].unshift(assessment);
    await writeAssessmentsData(data);

    return res.status(201).json({
      message: "Assessment created successfully.",
      assessment,
    });
  } catch (error) {
    console.error("Create assessment error:", error);
    return res.status(500).json({
      message: "Unable to create assessment.",
    });
  }
}

async function updateAssessment(req, res) {
  try {
    const validationError = validateAssessment(req.body);

    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const data = await readAssessmentsData();
    const userId = req.user.userId;
    const assessments = data[userId] || [];
    const assessmentId = Number(req.params.id);

    const index = assessments.findIndex(
      (item) => item.id === assessmentId
    );

    if (index === -1) {
      return res.status(404).json({
        message: "Assessment not found.",
      });
    }

    const existing = assessments[index];

    assessments[index] = {
      ...existing,
      title: req.body.title.trim(),
      course: req.body.course.trim(),
      type: req.body.type,
      questions: Number(req.body.questions),
      duration: Number(req.body.duration),
      totalMarks: Number(req.body.totalMarks),
      dueDate: req.body.dueDate,
      status: req.body.status,
    };

    data[userId] = assessments;
    await writeAssessmentsData(data);

    return res.status(200).json({
      message: "Assessment updated successfully.",
      assessment: assessments[index],
    });
  } catch (error) {
    console.error("Update assessment error:", error);
    return res.status(500).json({
      message: "Unable to update assessment.",
    });
  }
}

async function deleteAssessment(req, res) {
  try {
    const data = await readAssessmentsData();
    const userId = req.user.userId;
    const assessments = data[userId] || [];
    const assessmentId = Number(req.params.id);

    const updatedAssessments = assessments.filter(
      (item) => item.id !== assessmentId
    );

    if (updatedAssessments.length === assessments.length) {
      return res.status(404).json({
        message: "Assessment not found.",
      });
    }

    data[userId] = updatedAssessments;
    await writeAssessmentsData(data);

    return res.status(200).json({
      message: "Assessment deleted successfully.",
    });
  } catch (error) {
    console.error("Delete assessment error:", error);
    return res.status(500).json({
      message: "Unable to delete assessment.",
    });
  }
}

module.exports = {
  getMyAssessments,
  createAssessment,
  updateAssessment,
  deleteAssessment,
};
