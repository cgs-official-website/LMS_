
const fs = require("fs/promises");
const path = require("path");

const DATA_FILE = path.join(
  __dirname,
  "../data/instructorCalendar.json"
);

const initialEvents = [
  {
    id: 1,
    title: "Full Stack Live Class",
    type: "Live Class",
    course: "Full Stack Web Development",
    date: "2026-12-17",
    time: "10:00",
    duration: "60 minutes",
    description: "Live session covering React component development.",
  },
  {
    id: 2,
    title: "React Portfolio Submission",
    type: "Assignment Deadline",
    course: "Full Stack Web Development",
    date: "2026-12-18",
    time: "23:59",
    duration: "Deadline",
    description: "Final deadline for the React portfolio assignment.",
  },
  {
    id: 3,
    title: "JavaScript Programming Test",
    type: "Assessment",
    course: "JavaScript Masterclass",
    date: "2026-12-22",
    time: "11:00",
    duration: "60 minutes",
    description: "JavaScript programming assessment for enrolled learners.",
  },
  {
    id: 4,
    title: "Database Discussion Session",
    type: "Live Class",
    course: "Database Management",
    date: "2026-12-23",
    time: "14:00",
    duration: "45 minutes",
    description: "Discussion about database relationships and SQL queries.",
  },
  {
    id: 5,
    title: "Database Assignment Deadline",
    type: "Assignment Deadline",
    course: "Database Management",
    date: "2026-12-26",
    time: "23:59",
    duration: "Deadline",
    description: "Last date to submit the database design exercise.",
  },
  {
    id: 6,
    title: "Frontend Development Class",
    type: "Live Class",
    course: "Frontend Development",
    date: "2026-12-28",
    time: "10:30",
    duration: "60 minutes",
    description: "Responsive layouts and modern CSS techniques.",
  },
  {
    id: 7,
    title: "Frontend Knowledge Check",
    type: "Assessment",
    course: "Frontend Development",
    date: "2026-12-30",
    time: "12:00",
    duration: "30 minutes",
    description: "HTML and CSS knowledge assessment.",
  },
];

async function readCalendarData() {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });

  try {
    const content = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(content);
  } catch (error) {
    if (error.code === "ENOENT") {
      await fs.writeFile(DATA_FILE, "{}", "utf8");
      return {};
    }

    throw error;
  }
}

async function writeCalendarData(data) {
  await fs.writeFile(
    DATA_FILE,
    JSON.stringify(data, null, 2),
    "utf8"
  );
}

// GET: Fetch instructor calendar events
const getMyCalendarEvents = async (req, res) => {
  try {
    const userId = req.user.userId;
    const data = await readCalendarData();

    if (!data[userId]) {
      data[userId] = initialEvents;
      await writeCalendarData(data);
    }

    return res.status(200).json({
      message: "Calendar events fetched successfully.",
      events: data[userId],
    });
  } catch (error) {
    console.error("Get instructor calendar error:", error);
    return res.status(500).json({
      message: "Failed to fetch calendar events.",
    });
  }
};

// POST: Add a calendar event
const createCalendarEvent = async (req, res) => {
  try {
    const userId = req.user.userId;

    const {
      title,
      type,
      course,
      date,
      time,
      duration,
      description,
    } = req.body;

    const allowedTypes = [
      "Live Class",
      "Assignment Deadline",
      "Assessment",
      "Other",
    ];

    if (
      !title?.trim() ||
      !course?.trim() ||
      !date ||
      !time ||
      !type ||
      !allowedTypes.includes(type)
    ) {
      return res.status(400).json({
        message: "Please provide valid required event details.",
      });
    }

    const data = await readCalendarData();
    const events = data[userId] || [];

    const newEvent = {
      id: Date.now(),
      title: title.trim(),
      type,
      course: course.trim(),
      date,
      time,
      duration: duration?.trim() || "",
      description: description?.trim() || "",
    };

    events.push(newEvent);
    data[userId] = events;

    await writeCalendarData(data);

    return res.status(201).json({
      message: "Calendar event created successfully.",
      event: newEvent,
      events,
    });
  } catch (error) {
    console.error("Create calendar event error:", error);
    return res.status(500).json({
      message: "Failed to create calendar event.",
    });
  }
};

// DELETE: Delete a calendar event
const deleteCalendarEvent = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const data = await readCalendarData();
    const events = data[userId] || [];

    const updatedEvents = events.filter(
      (event) => String(event.id) !== String(id)
    );

    if (updatedEvents.length === events.length) {
      return res.status(404).json({
        message: "Calendar event not found.",
      });
    }

    data[userId] = updatedEvents;
    await writeCalendarData(data);

    return res.status(200).json({
      message: "Calendar event deleted successfully.",
      events: updatedEvents,
    });
  } catch (error) {
    console.error("Delete calendar event error:", error);
    return res.status(500).json({
      message: "Failed to delete calendar event.",
    });
  }
};

module.exports = {
  getMyCalendarEvents,
  createCalendarEvent,
  deleteCalendarEvent,
};
