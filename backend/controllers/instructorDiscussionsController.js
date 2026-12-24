
const fs = require("fs/promises");
const path = require("path");

const DATA_FILE = path.join(
  __dirname,
  "../data/instructorDiscussions.json"
);

const initialDiscussions = [
  {
    id: 1,
    title: "Understanding React useEffect",
    learner: "Aarav Sharma",
    initials: "AS",
    course: "Full Stack Web Development",
    date: "2026-12-17",
    status: "Open",
    content:
      "I understand the basic use of useEffect, but I am confused about how the dependency array controls when the effect runs. Could you explain with a simple example?",
    messages: [
      {
        id: 1,
        author: "Aarav Sharma",
        role: "Learner",
        date: "17 Dec 2026",
        message:
          "I understand the basic use of useEffect, but I am confused about how the dependency array controls when the effect runs. Could you explain with a simple example?",
      },
      {
        id: 2,
        author: "Diya Patel",
        role: "Learner",
        date: "17 Dec 2026",
        message:
          "I also have this doubt. It would be helpful to see an example.",
      },
    ],
  },
  {
    id: 2,
    title: "JavaScript Array Methods",
    learner: "Diya Patel",
    initials: "DP",
    course: "JavaScript Masterclass",
    date: "2026-12-16",
    status: "Open",
    content:
      "When should we use map() instead of forEach()? I would like to understand the difference in practical projects.",
    messages: [
      {
        id: 1,
        author: "Diya Patel",
        role: "Learner",
        date: "16 Dec 2026",
        message:
          "When should we use map() instead of forEach()? I would like to understand the difference in practical projects.",
      },
    ],
  },
  {
    id: 3,
    title: "Database Relationships",
    learner: "Rohan Kumar",
    initials: "RK",
    course: "Database Management",
    date: "2026-12-15",
    status: "Resolved",
    content:
      "I need clarification about one-to-many relationships and how they are represented using foreign keys.",
    messages: [
      {
        id: 1,
        author: "Rohan Kumar",
        role: "Learner",
        date: "15 Dec 2026",
        message:
          "I need clarification about one-to-many relationships and how they are represented using foreign keys.",
      },
      {
        id: 2,
        author: "Instructor",
        role: "Instructor",
        date: "15 Dec 2026",
        message:
          "In a one-to-many relationship, the foreign key is generally placed on the many side. For example, one department can have many students.",
      },
    ],
  },
  {
    id: 4,
    title: "Responsive CSS Layout",
    learner: "Meera Nair",
    initials: "MN",
    course: "Frontend Development",
    date: "2026-12-14",
    status: "Open",
    content:
      "My page looks correct on desktop but some cards overflow on smaller screens. What is the best way to handle this?",
    messages: [
      {
        id: 1,
        author: "Meera Nair",
        role: "Learner",
        date: "14 Dec 2026",
        message:
          "My page looks correct on desktop but some cards overflow on smaller screens. What is the best way to handle this?",
      },
      {
        id: 2,
        author: "Aarav Sharma",
        role: "Learner",
        date: "14 Dec 2026",
        message:
          "You can also check whether the grid columns have a suitable minimum width.",
      },
    ],
  },
  {
    id: 5,
    title: "Node.js API Error Handling",
    learner: "Arjun Reddy",
    initials: "AR",
    course: "Full Stack Web Development",
    date: "2026-12-13",
    status: "Resolved",
    content:
      "I would like to know how to handle errors consistently across Express routes.",
    messages: [
      {
        id: 1,
        author: "Arjun Reddy",
        role: "Learner",
        date: "13 Dec 2026",
        message:
          "I would like to know how to handle errors consistently across Express routes.",
      },
      {
        id: 2,
        author: "Instructor",
        role: "Instructor",
        date: "13 Dec 2026",
        message:
          "You can use centralized error-handling middleware in Express to keep your route handlers cleaner.",
      },
    ],
  },
];

async function readDiscussionsData() {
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

    await fs.writeFile(DATA_FILE, JSON.stringify({}, null, 2));
    return {};
  }
}

async function writeDiscussionsData(data) {
  await fs.writeFile(
    DATA_FILE,
    JSON.stringify(data, null, 2)
  );
}

// GET instructor discussions
const getMyDiscussions = async (req, res) => {
  try {
    const data = await readDiscussionsData();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = initialDiscussions;
      await writeDiscussionsData(data);
    }

    return res.status(200).json({
      message: "Discussions fetched successfully.",
      discussions: data[userId],
    });
  } catch (error) {
    console.error("Get discussions error:", error);

    return res.status(500).json({
      message: "Unable to fetch discussions.",
    });
  }
};

// POST instructor reply
const addDiscussionReply = async (req, res) => {
  try {
    const data = await readDiscussionsData();
    const userId = req.user.userId;
    const discussionId = Number(req.params.id);

    if (!data[userId]) {
      return res.status(404).json({
        message: "Discussion records not found.",
      });
    }

    const discussion = data[userId].find(
      (item) => item.id === discussionId
    );

    if (!discussion) {
      return res.status(404).json({
        message: "Discussion not found.",
      });
    }

    const { message } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        message: "Please enter a reply.",
      });
    }

    const newMessage = {
      id: Date.now(),
      author: "Instructor",
      role: "Instructor",
      date: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      message: message.trim(),
    };

    discussion.messages.push(newMessage);
    discussion.status = "Open";

    await writeDiscussionsData(data);

    return res.status(201).json({
      message: "Reply added successfully.",
      discussion,
    });
  } catch (error) {
    console.error("Add discussion reply error:", error);

    return res.status(500).json({
      message: "Unable to add reply.",
    });
  }
};

// UPDATE discussion status
const updateDiscussionStatus = async (req, res) => {
  try {
    const data = await readDiscussionsData();
    const userId = req.user.userId;
    const discussionId = Number(req.params.id);
    const { status } = req.body;

    if (!data[userId]) {
      return res.status(404).json({
        message: "Discussion records not found.",
      });
    }

    const discussion = data[userId].find(
      (item) => item.id === discussionId
    );

    if (!discussion) {
      return res.status(404).json({
        message: "Discussion not found.",
      });
    }

    if (!["Open", "Resolved"].includes(status)) {
      return res.status(400).json({
        message: "Invalid discussion status.",
      });
    }

    discussion.status = status;

    await writeDiscussionsData(data);

    return res.status(200).json({
      message: "Discussion status updated successfully.",
      discussion,
    });
  } catch (error) {
    console.error("Update discussion status error:", error);

    return res.status(500).json({
      message: "Unable to update discussion status.",
    });
  }
};

module.exports = {
  getMyDiscussions,
  addDiscussionReply,
  updateDiscussionStatus,
};
