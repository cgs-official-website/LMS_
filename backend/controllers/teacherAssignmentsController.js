
const fs = require("fs/promises");
const path = require("path");

const dataDirectory = path.join(__dirname, "../data");
const dataFile = path.join(dataDirectory, "teacherAssignments.json");

async function readAssignments() {
  try {
    const data = await fs.readFile(dataFile, "utf8");
    return JSON.parse(data);
  } catch (error) {
    if (error.code === "ENOENT") {
      return {};
    }
    throw error;
  }
}

async function saveAssignments(data) {
  await fs.mkdir(dataDirectory, { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2));
}

// GET: Load assignments for the logged-in Teacher
const getMyAssignments = async (req, res) => {
  try {
    const allAssignments = await readAssignments();
    const userId = req.user.userId;

    if (!Array.isArray(allAssignments[userId])) {
      allAssignments[userId] = [
        {
          id: 1,
          title: "Programming Basics",
          course: "Introduction to Programming",
          dueDate: "2026-12-25",
          totalMarks: 100,
          status: "Active",
        },
        {
          id: 2,
          title: "HTML and CSS Task",
          course: "Web Development Fundamentals",
          dueDate: "2026-12-28",
          totalMarks: 50,
          status: "Active",
        },
      ];

      await saveAssignments(allAssignments);
    }

    res.json({ assignments: allAssignments[userId] });
  } catch (error) {
    console.error("Get assignments error:", error);
    res.status(500).json({ message: "Unable to load assignments" });
  }
};

// POST: Create a new assignment
const createAssignment = async (req, res) => {
  try {
    const { title, course, dueDate, totalMarks } = req.body;

    if (
      !title?.trim() ||
      !course?.trim() ||
      !dueDate ||
      !Number.isFinite(Number(totalMarks)) ||
      Number(totalMarks) <= 0
    ) {
      return res.status(400).json({
        message: "Please provide valid assignment details",
      });
    }

    const allAssignments = await readAssignments();
    const userId = req.user.userId;

    if (!Array.isArray(allAssignments[userId])) {
      allAssignments[userId] = [];
    }

    const newAssignment = {
      id: Date.now(),
      title: title.trim(),
      course: course.trim(),
      dueDate,
      totalMarks: Number(totalMarks),
      status: "Active",
    };

    allAssignments[userId].push(newAssignment);
    await saveAssignments(allAssignments);

    res.status(201).json({
      message: "Assignment created successfully",
      assignment: newAssignment,
    });
  } catch (error) {
    console.error("Create assignment error:", error);
    res.status(500).json({ message: "Unable to create assignment" });
  }
};

// DELETE: Delete an assignment
const deleteAssignment = async (req, res) => {
  try {
    const allAssignments = await readAssignments();
    const userId = req.user.userId;

    const assignments = allAssignments[userId] || [];
    const updatedAssignments = assignments.filter(
      (item) => String(item.id) !== req.params.id
    );

    if (updatedAssignments.length === assignments.length) {
      return res.status(404).json({
        message: "Assignment not found",
      });
    }

    allAssignments[userId] = updatedAssignments;
    await saveAssignments(allAssignments);

    res.json({ message: "Assignment deleted successfully" });
  } catch (error) {
    console.error("Delete assignment error:", error);
    res.status(500).json({ message: "Unable to delete assignment" });
  }
};

module.exports = {
  getMyAssignments,
  createAssignment,
  deleteAssignment,
};

