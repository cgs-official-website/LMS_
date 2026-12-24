
const fs = require("fs/promises");
const path = require("path");

const DATA_FILE = path.join(
  __dirname,
  "../data/instructorGrades.json"
);

const initialGrades = [
  {
    id: 1,
    learner: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    initials: "AS",
    assessment: "React Fundamentals Quiz",
    course: "Full Stack Web Development",
    marks: 18,
    maxMarks: 20,
    feedback: "Good understanding of React fundamentals.",
    status: "Graded",
    date: "2026-12-16",
  },
  {
    id: 2,
    learner: "Diya Patel",
    email: "diya.patel@example.com",
    initials: "DP",
    assessment: "JavaScript Programming Test",
    course: "JavaScript Masterclass",
    marks: 42,
    maxMarks: 50,
    feedback: "Good work. Practise advanced array methods.",
    status: "Graded",
    date: "2026-12-15",
  },
  {
    id: 3,
    learner: "Rohan Kumar",
    email: "rohan.kumar@example.com",
    initials: "RK",
    assessment: "Database Concepts Assessment",
    course: "Database Management",
    marks: "",
    maxMarks: 25,
    feedback: "",
    status: "Pending",
    date: "2026-12-15",
  },
  {
    id: 4,
    learner: "Meera Nair",
    email: "meera.nair@example.com",
    initials: "MN",
    assessment: "HTML and CSS Knowledge Check",
    course: "Frontend Development",
    marks: 14,
    maxMarks: 15,
    feedback: "Excellent work and clear understanding.",
    status: "Graded",
    date: "2026-12-14",
  },
  {
    id: 5,
    learner: "Arjun Reddy",
    email: "arjun.reddy@example.com",
    initials: "AR",
    assessment: "Node.js REST API",
    course: "Full Stack Web Development",
    marks: "",
    maxMarks: 30,
    feedback: "",
    status: "Pending",
    date: "2026-12-13",
  },
  {
    id: 6,
    learner: "Isha Verma",
    email: "isha.verma@example.com",
    initials: "IV",
    assessment: "JavaScript DOM Project",
    course: "JavaScript Masterclass",
    marks: 22,
    maxMarks: 25,
    feedback: "Nice implementation and good structure.",
    status: "Graded",
    date: "2026-12-12",
  },
];

async function readGradesData() {
  await fs.mkdir(path.dirname(DATA_FILE), {
    recursive: true,
  });

  try {
    const content = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(content);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }

    await fs.writeFile(
      DATA_FILE,
      JSON.stringify({}, null, 2)
    );

    return {};
  }
}

async function writeGradesData(data) {
  await fs.writeFile(
    DATA_FILE,
    JSON.stringify(data, null, 2)
  );
}

// GET instructor grades
const getMyGrades = async (req, res) => {
  try {
    const data = await readGradesData();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = initialGrades;
      await writeGradesData(data);
    }

    return res.status(200).json({
      message: "Grades fetched successfully.",
      grades: data[userId],
    });
  } catch (error) {
    console.error("Get grades error:", error);

    return res.status(500).json({
      message: "Unable to fetch grades.",
    });
  }
};

// UPDATE a grade
const updateGrade = async (req, res) => {
  try {
    const data = await readGradesData();
    const userId = req.user.userId;
    const gradeId = Number(req.params.id);

    if (!data[userId]) {
      return res.status(404).json({
        message: "Grade records not found.",
      });
    }

    const gradeIndex = data[userId].findIndex(
      (item) => item.id === gradeId
    );

    if (gradeIndex === -1) {
      return res.status(404).json({
        message: "Grade record not found.",
      });
    }

    const { marks, feedback } = req.body;
    const currentGrade = data[userId][gradeIndex];

    if (
      marks === undefined ||
      marks === null ||
      String(marks).trim() === "" ||
      !Number.isFinite(Number(marks))
    ) {
      return res.status(400).json({
        message: "Please enter valid marks.",
      });
    }

    const enteredMarks = Number(marks);

    if (
      enteredMarks < 0 ||
      enteredMarks > currentGrade.maxMarks
    ) {
      return res.status(400).json({
        message: `Marks must be between 0 and ${currentGrade.maxMarks}.`,
      });
    }

    if (feedback !== undefined && typeof feedback !== "string") {
      return res.status(400).json({
        message: "Feedback must be text.",
      });
    }

    const updatedGrade = {
      ...currentGrade,
      marks: enteredMarks,
      feedback: (feedback || "").trim(),
      status: "Graded",
    };

    data[userId][gradeIndex] = updatedGrade;

    await writeGradesData(data);

    return res.status(200).json({
      message: "Grade updated successfully.",
      grade: updatedGrade,
    });
  } catch (error) {
    console.error("Update grade error:", error);

    return res.status(500).json({
      message: "Unable to update grade.",
    });
  }
};

module.exports = {
  getMyGrades,
  updateGrade,
};

