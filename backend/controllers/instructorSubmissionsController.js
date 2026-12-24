
const fs = require("fs/promises");
const path = require("path");

const DATA_FILE = path.join(__dirname, "../data/instructorSubmissions.json");

const initialSubmissions = [
  {
    id: 1,
    learner: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    initials: "AS",
    assignment: "Build a React Portfolio",
    course: "Full Stack Web Development",
    submittedAt: "2026-12-16",
    status: "Pending Review",
    marks: "",
    maxMarks: 20,
    fileName: "react-portfolio.zip",
    answer:
      "I created a responsive portfolio using React components. The project includes a navigation bar, profile section, project cards and a contact form.",
    feedback: "",
  },
  {
    id: 2,
    learner: "Diya Patel",
    email: "diya.patel@example.com",
    initials: "DP",
    assignment: "JavaScript Array Methods",
    course: "JavaScript Masterclass",
    submittedAt: "2026-12-15",
    status: "Reviewed",
    marks: 18,
    maxMarks: 20,
    fileName: "array-methods.js",
    answer:
      "The assignment demonstrates map, filter, reduce and forEach with suitable examples and explanations.",
    feedback: "Good work. Your examples are clear and well organised.",
  },
  {
    id: 3,
    learner: "Rohan Kumar",
    email: "rohan.kumar@example.com",
    initials: "RK",
    assignment: "Database Design Exercise",
    course: "Database Management",
    submittedAt: "2026-12-14",
    status: "Pending Review",
    marks: "",
    maxMarks: 25,
    fileName: "database-design.pdf",
    answer:
      "I prepared an ER diagram for a library management system and explained the relationships between the main entities.",
    feedback: "",
  },
  {
    id: 4,
    learner: "Meera Nair",
    email: "meera.nair@example.com",
    initials: "MN",
    assignment: "HTML and CSS Landing Page",
    course: "Frontend Development",
    submittedAt: "2026-12-13",
    status: "Reviewed",
    marks: 14,
    maxMarks: 15,
    fileName: "landing-page.zip",
    answer:
      "The landing page uses semantic HTML and CSS. It includes a hero section, feature cards and a responsive footer.",
    feedback: "Excellent layout and responsive design.",
  },
  {
    id: 5,
    learner: "Arjun Reddy",
    email: "arjun.reddy@example.com",
    initials: "AR",
    assignment: "Node.js REST API",
    course: "Full Stack Web Development",
    submittedAt: "2026-12-12",
    status: "Late",
    marks: "",
    maxMarks: 30,
    fileName: "node-api.zip",
    answer:
      "I created a basic REST API with routes for creating, reading, updating and deleting records.",
    feedback: "",
  },
  {
    id: 6,
    learner: "Isha Verma",
    email: "isha.verma@example.com",
    initials: "IV",
    assignment: "JavaScript DOM Project",
    course: "JavaScript Masterclass",
    submittedAt: "2026-12-11",
    status: "Reviewed",
    marks: 22,
    maxMarks: 25,
    fileName: "dom-project.zip",
    answer:
      "The project demonstrates DOM selection, event handling and dynamic updates to page content.",
    feedback: "Nice implementation. Add a few more comments to explain your logic.",
  },
];

async function readSubmissionsData() {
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

async function writeSubmissionsData(data) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
}

async function getMySubmissions(req, res) {
  try {
    const data = await readSubmissionsData();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = initialSubmissions;
      await writeSubmissionsData(data);
    }

    return res.status(200).json({
      message: "Submissions fetched successfully.",
      submissions: data[userId],
    });
  } catch (error) {
    console.error("Get submissions error:", error);
    return res.status(500).json({
      message: "Unable to fetch submissions.",
    });
  }
}

async function reviewSubmission(req, res) {
  try {
    const data = await readSubmissionsData();
    const userId = req.user.userId;
    const submissionId = Number(req.params.id);

    if (!data[userId]) {
      return res.status(404).json({
        message: "Submission not found.",
      });
    }

    const submissionIndex = data[userId].findIndex(
      (item) => item.id === submissionId,
    );

    if (submissionIndex === -1) {
      return res.status(404).json({
        message: "Submission not found.",
      });
    }

    const { marks, feedback } = req.body;
    const submission = data[userId][submissionIndex];

    if (
      marks === undefined ||
      marks === null ||
      marks === "" ||
      !Number.isFinite(Number(marks)) ||
      Number(marks) < 0 ||
      Number(marks) > submission.maxMarks
    ) {
      return res.status(400).json({
        message: `Marks must be between 0 and ${submission.maxMarks}.`,
      });
    }

    if (typeof feedback !== "string") {
      return res.status(400).json({
        message: "Feedback must be text.",
      });
    }

    data[userId][submissionIndex] = {
      ...submission,
      marks: Number(marks),
      feedback: feedback.trim(),
      status: "Reviewed",
    };

    await writeSubmissionsData(data);

    return res.status(200).json({
      message: "Submission reviewed successfully.",
      submission: data[userId][submissionIndex],
    });
  } catch (error) {
    console.error("Review submission error:", error);
    return res.status(500).json({
      message: "Unable to save submission review.",
    });
  }
}

module.exports = {
  getMySubmissions,
  reviewSubmission,
};
