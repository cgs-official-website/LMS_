
const fs = require("fs/promises");
const path = require("path");

const dataFile = path.join(__dirname, "../data/instructorLessons.json");

const initialLessons = [
  {
    id: 1,
    title: "Introduction to HTML",
    course: "Full Stack Web Development",
    type: "Video",
    duration: "25 min",
    status: "Published",
    date: "2026-12-10",
  },
  {
    id: 2,
    title: "CSS Fundamentals",
    course: "Full Stack Web Development",
    type: "Document",
    duration: "20 min",
    status: "Published",
    date: "2026-12-12",
  },
  {
    id: 3,
    title: "Python Variables and Data Types",
    course: "Python Programming",
    type: "Video",
    duration: "35 min",
    status: "Draft",
    date: "2026-12-14",
  },
  {
    id: 4,
    title: "Design Principles",
    course: "UI/UX Design Fundamentals",
    type: "Text",
    duration: "15 min",
    status: "Published",
    date: "2026-12-15",
  },
];

async function readLessonsData() {
  try {
    const content = await fs.readFile(dataFile, "utf8");
    return JSON.parse(content);
  } catch (error) {
    if (error.code === "ENOENT") {
      return {};
    }
    throw error;
  }
}

async function writeLessonsData(data) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2));
}

async function getMyLessons(req, res) {
  try {
    const data = await readLessonsData();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = initialLessons;
      await writeLessonsData(data);
    }

    return res.json({
      message: "Lessons fetched successfully.",
      lessons: data[userId],
    });
  } catch (error) {
    console.error("Get instructor lessons error:", error);
    return res.status(500).json({
      message: "Unable to fetch lessons.",
    });
  }
}

async function createLesson(req, res) {
  try {
    const { title, course, type, duration, status } = req.body;

    if (
      !title?.trim() ||
      !course?.trim() ||
      !duration?.trim() ||
      !type ||
      !status
    ) {
      return res.status(400).json({
        message: "Please provide all lesson details.",
      });
    }

    if (!["Video", "Document", "Text"].includes(type)) {
      return res.status(400).json({
        message: "Invalid lesson type.",
      });
    }

    if (!["Draft", "Published"].includes(status)) {
      return res.status(400).json({
        message: "Invalid lesson status.",
      });
    }

    const data = await readLessonsData();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = initialLessons;
    }

    const newLesson = {
      id: Date.now(),
      title: title.trim(),
      course: course.trim(),
      type,
      duration: duration.trim(),
      status,
      date: new Date().toISOString().slice(0, 10),
    };

    data[userId].unshift(newLesson);
    await writeLessonsData(data);

    return res.status(201).json({
      message: "Lesson created successfully.",
      lesson: newLesson,
    });
  } catch (error) {
    console.error("Create instructor lesson error:", error);
    return res.status(500).json({
      message: "Unable to create lesson.",
    });
  }
}

async function updateLesson(req, res) {
  try {
    const lessonId = Number(req.params.id);
    const { title, course, type, duration, status } = req.body;

    if (
      !title?.trim() ||
      !course?.trim() ||
      !duration?.trim() ||
      !type ||
      !status
    ) {
      return res.status(400).json({
        message: "Please provide all lesson details.",
      });
    }

    if (!["Video", "Document", "Text"].includes(type)) {
      return res.status(400).json({
        message: "Invalid lesson type.",
      });
    }

    if (!["Draft", "Published"].includes(status)) {
      return res.status(400).json({
        message: "Invalid lesson status.",
      });
    }

    const data = await readLessonsData();
    const userId = req.user.userId;

    if (!data[userId]) {
      return res.status(404).json({
        message: "Lesson not found.",
      });
    }

    const lessonIndex = data[userId].findIndex(
      (lesson) => lesson.id === lessonId
    );

    if (lessonIndex === -1) {
      return res.status(404).json({
        message: "Lesson not found.",
      });
    }

    const updatedLesson = {
      ...data[userId][lessonIndex],
      title: title.trim(),
      course: course.trim(),
      type,
      duration: duration.trim(),
      status,
    };

    data[userId][lessonIndex] = updatedLesson;
    await writeLessonsData(data);

    return res.json({
      message: "Lesson updated successfully.",
      lesson: updatedLesson,
    });
  } catch (error) {
    console.error("Update instructor lesson error:", error);
    return res.status(500).json({
      message: "Unable to update lesson.",
    });
  }
}

async function deleteLesson(req, res) {
  try {
    const data = await readLessonsData();
    const userId = req.user.userId;
    const lessonId = Number(req.params.id);

    if (!data[userId]) {
      return res.status(404).json({
        message: "Lesson not found.",
      });
    }

    const existingLessons = data[userId];
    const updatedLessons = existingLessons.filter(
      (lesson) => lesson.id !== lessonId
    );

    if (updatedLessons.length === existingLessons.length) {
      return res.status(404).json({
        message: "Lesson not found.",
      });
    }

    data[userId] = updatedLessons;
    await writeLessonsData(data);

    return res.json({
      message: "Lesson deleted successfully.",
    });
  } catch (error) {
    console.error("Delete instructor lesson error:", error);
    return res.status(500).json({
      message: "Unable to delete lesson.",
    });
  }
}

module.exports = {
  getMyLessons,
  createLesson,
  updateLesson,
  deleteLesson,
};
