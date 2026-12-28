
const fs = require("fs/promises");
const path = require("path");

const DATA_FILE = path.join(__dirname, "../data/instructorLearners.json");

const initialLearners = [
  {
    id: 1,
    name: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    initials: "AS",
    course: "Full Stack Web Development",
    progress: 85,
    completedLessons: 17,
    totalLessons: 20,
    lastActive: "Today",
    status: "Active",
    score: 92,
  },
  {
    id: 2,
    name: "Diya Patel",
    email: "diya.patel@example.com",
    initials: "DP",
    course: "JavaScript Masterclass",
    progress: 72,
    completedLessons: 18,
    totalLessons: 25,
    lastActive: "Today",
    status: "Active",
    score: 86,
  },
  {
    id: 3,
    name: "Rohan Kumar",
    email: "rohan.kumar@example.com",
    initials: "RK",
    course: "Database Management",
    progress: 45,
    completedLessons: 9,
    totalLessons: 20,
    lastActive: "Yesterday",
    status: "Active",
    score: 74,
  },
  {
    id: 4,
    name: "Meera Nair",
    email: "meera.nair@example.com",
    initials: "MN",
    course: "Frontend Development",
    progress: 100,
    completedLessons: 15,
    totalLessons: 15,
    lastActive: "Today",
    status: "Active",
    score: 96,
  },
  {
    id: 5,
    name: "Arjun Reddy",
    email: "arjun.reddy@example.com",
    initials: "AR",
    course: "Full Stack Web Development",
    progress: 28,
    completedLessons: 6,
    totalLessons: 20,
    lastActive: "5 days ago",
    status: "Inactive",
    score: 61,
  },
  {
    id: 6,
    name: "Isha Verma",
    email: "isha.verma@example.com",
    initials: "IV",
    course: "JavaScript Masterclass",
    progress: 64,
    completedLessons: 16,
    totalLessons: 25,
    lastActive: "Yesterday",
    status: "Active",
    score: 81,
  },
];

async function readLearnersData() {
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

async function writeLearnersData(data) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
}

async function getMyLearners(req, res) {
  try {
    const data = await readLearnersData();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = initialLearners;
      await writeLearnersData(data);
    }

    return res.status(200).json({
      message: "Learners fetched successfully.",
      learners: data[userId],
    });
  } catch (error) {
    console.error("Get learners error:", error);
    return res.status(500).json({
      message: "Unable to fetch learners.",
    });
  }
}

module.exports = {
  getMyLearners,
};
