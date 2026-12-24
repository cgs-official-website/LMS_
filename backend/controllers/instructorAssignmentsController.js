
const fs = require("fs/promises");
const path = require("path");

const dataFile = path.join(__dirname, "../data/instructorAssignments.json");

const initialAssignments = [
  {
    id: 1,
    title: "HTML Portfolio Development",
    course: "Full Stack Web Development",
    dueDate: "2026-12-22",
    submissions: 32,
    totalLearners: 45,
    status: "Active",
    points: 100,
  },
  {
    id: 2,
    title: "Python Data Handling",
    course: "Python Programming",
    dueDate: "2026-12-25",
    submissions: 18,
    totalLearners: 30,
    status: "Active",
    points: 50,
  },
  {
    id: 3,
    title: "Wireframe Design Task",
    course: "UI/UX Design Fundamentals",
    dueDate: "2026-12-15",
    submissions: 24,
    totalLearners: 24,
    status: "Closed",
    points: 75,
  },
];

async function readAssignmentsData() {
  try {
    const content = await fs.readFile(dataFile, "utf8");
    return JSON.parse(content);
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

async function writeAssignmentsData(data) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2));
}

async function getMyAssignments(req, res) {
  try {
    const data = await readAssignmentsData();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = initialAssignments;
      await writeAssignmentsData(data);
    }

    return res.json({
      message: "Assignments fetched successfully.",
      assignments: data[userId],
    });
  } catch (error) {
    console.error("Get instructor assignments error:", error);
    return res.status(500).json({
      message: "Unable to fetch assignments.",
    });
  }
}

async function createAssignment(req, res) {
  try {
    const { title, course, dueDate, points, status } = req.body;
    const numericPoints = Number(points);

    if (
      !title?.trim() ||
      !course?.trim() ||
      !dueDate ||
      !Number.isInteger(numericPoints) ||
      numericPoints < 1 ||
      numericPoints > 1000
    ) {
      return res.status(400).json({
        message: "Please provide valid assignment details.",
      });
    }

    if (!["Active", "Closed"].includes(status)) {
      return res.status(400).json({
        message: "Invalid assignment status.",
      });
    }

    const data = await readAssignmentsData();
    const userId = req.user.userId;

    if (!data[userId]) data[userId] = initialAssignments;

    const newAssignment = {
      id: Date.now(),
      title: title.trim(),
      course: course.trim(),
      dueDate,
      points: numericPoints,
      status,
      submissions: 0,
      totalLearners: 0,
    };

    data[userId].unshift(newAssignment);
    await writeAssignmentsData(data);

    return res.status(201).json({
      message: "Assignment created successfully.",
      assignment: newAssignment,
    });
  } catch (error) {
    console.error("Create instructor assignment error:", error);
    return res.status(500).json({
      message: "Unable to create assignment.",
    });
  }
}

async function updateAssignment(req, res) {
  try {
    const assignmentId = Number(req.params.id);
    const { title, course, dueDate, points, status } = req.body;
    const numericPoints = Number(points);

    if (
      !title?.trim() ||
      !course?.trim() ||
      !dueDate ||
      !Number.isInteger(numericPoints) ||
      numericPoints < 1 ||
      numericPoints > 1000
    ) {
      return res.status(400).json({
        message: "Please provide valid assignment details.",
      });
    }

    if (!["Active", "Closed"].includes(status)) {
      return res.status(400).json({
        message: "Invalid assignment status.",
      });
    }

    const data = await readAssignmentsData();
    const userId = req.user.userId;

    if (!data[userId]) {
      return res.status(404).json({ message: "Assignment not found." });
    }

    const index = data[userId].findIndex(
      (assignment) => assignment.id === assignmentId
    );

    if (index === -1) {
      return res.status(404).json({ message: "Assignment not found." });
    }

    const updatedAssignment = {
      ...data[userId][index],
      title: title.trim(),
      course: course.trim(),
      dueDate,
      points: numericPoints,
      status,
    };

    data[userId][index] = updatedAssignment;
    await writeAssignmentsData(data);

    return res.json({
      message: "Assignment updated successfully.",
      assignment: updatedAssignment,
    });
  } catch (error) {
    console.error("Update instructor assignment error:", error);
    return res.status(500).json({
      message: "Unable to update assignment.",
    });
  }
}

async function deleteAssignment(req, res) {
  try {
    const data = await readAssignmentsData();
    const userId = req.user.userId;
    const assignmentId = Number(req.params.id);

    if (!data[userId]) {
      return res.status(404).json({ message: "Assignment not found." });
    }

    const existing = data[userId];
    const updated = existing.filter(
      (assignment) => assignment.id !== assignmentId
    );

    if (updated.length === existing.length) {
      return res.status(404).json({ message: "Assignment not found." });
    }

    data[userId] = updated;
    await writeAssignmentsData(data);

    return res.json({ message: "Assignment deleted successfully." });
  } catch (error) {
    console.error("Delete instructor assignment error:", error);
    return res.status(500).json({
      message: "Unable to delete assignment.",
    });
  }
}

module.exports = {
  getMyAssignments,
  createAssignment,
  updateAssignment,
  deleteAssignment,
};
