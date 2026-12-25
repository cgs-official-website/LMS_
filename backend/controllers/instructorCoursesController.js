
const fs = require("fs/promises");
const path = require("path");

const dataFile = path.join(__dirname, "../data/instructorCourses.json");

const initialCourses = [
  {
    id: 1,
    title: "Full Stack Web Development",
    category: "Programming",
    level: "Intermediate",
    learners: 85,
    rating: 4.7,
    lessons: 12,
    progress: 78,
    status: "Published",
    image: "code",
  },
  {
    id: 2,
    title: "Python Programming",
    category: "Programming",
    level: "Beginner",
    learners: 96,
    rating: 4.6,
    lessons: 14,
    progress: 65,
    status: "Published",
    image: "python",
  },
  {
    id: 3,
    title: "UI/UX Design Fundamentals",
    category: "Design",
    level: "Beginner",
    learners: 64,
    rating: 4.8,
    lessons: 10,
    progress: 0,
    status: "Draft",
    image: "design",
  },
];

async function readCourses() {
  try {
    const content = await fs.readFile(dataFile, "utf8");
    const data = JSON.parse(content);

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Invalid course data format");
    }

    return data;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;

    const initialData = {};
    await writeCourses(initialData);
    return initialData;
  }
}

async function writeCourses(data) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2));
}

const getMyCourses = async (req, res) => {
  try {
    const data = await readCourses();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = initialCourses;
      await writeCourses(data);
    }

    res.json({
      message: "Instructor courses fetched successfully",
      courses: data[userId],
    });
  } catch (error) {
    console.error("Get instructor courses error:", error);
    res.status(500).json({ message: "Unable to fetch courses" });
  }
};

const createCourse = async (req, res) => {
  try {
    const { title, category, level, status } = req.body;

    if (!title?.trim() || !category?.trim()) {
      return res.status(400).json({
        message: "Course title and category are required",
      });
    }

    if (!["Beginner", "Intermediate", "Advanced"].includes(level)) {
      return res.status(400).json({ message: "Invalid learning level" });
    }

    if (!["Draft", "Published", "Archived"].includes(status)) {
      return res.status(400).json({ message: "Invalid course status" });
    }

    const data = await readCourses();
    const userId = req.user.userId;

    if (!data[userId]) data[userId] = initialCourses;

    const newCourse = {
      id: Date.now(),
      title: title.trim(),
      category: category.trim(),
      level,
      learners: 0,
      rating: 0,
      lessons: 0,
      progress: 0,
      status,
      image: "new",
    };

    data[userId].push(newCourse);
    await writeCourses(data);

    res.status(201).json({
      message: "Course created successfully",
      course: newCourse,
    });
  } catch (error) {
    console.error("Create instructor course error:", error);
    res.status(500).json({ message: "Unable to create course" });
  }
};

const updateCourse = async (req, res) => {
  try {
    const courseId = Number(req.params.id);
    const { title, category, level, status } = req.body;

    if (!title?.trim() || !category?.trim()) {
      return res.status(400).json({
        message: "Course title and category are required",
      });
    }

    if (!["Beginner", "Intermediate", "Advanced"].includes(level)) {
      return res.status(400).json({ message: "Invalid learning level" });
    }

    if (!["Draft", "Published", "Archived"].includes(status)) {
      return res.status(400).json({ message: "Invalid course status" });
    }

    const data = await readCourses();
    const userId = req.user.userId;
    const courses = data[userId] || [];
    const index = courses.findIndex((course) => course.id === courseId);

    if (index === -1) {
      return res.status(404).json({ message: "Course not found" });
    }

    courses[index] = {
      ...courses[index],
      title: title.trim(),
      category: category.trim(),
      level,
      status,
    };

    data[userId] = courses;
    await writeCourses(data);

    res.json({
      message: "Course updated successfully",
      course: courses[index],
    });
  } catch (error) {
    console.error("Update instructor course error:", error);
    res.status(500).json({ message: "Unable to update course" });
  }
};

const deleteCourse = async (req, res) => {
  try {
    const courseId = Number(req.params.id);
    const data = await readCourses();
    const userId = req.user.userId;
    const courses = data[userId] || [];

    const updatedCourses = courses.filter(
      (course) => course.id !== courseId
    );

    if (updatedCourses.length === courses.length) {
      return res.status(404).json({ message: "Course not found" });
    }

    data[userId] = updatedCourses;
    await writeCourses(data);

    res.json({ message: "Course deleted successfully" });
  } catch (error) {
    console.error("Delete instructor course error:", error);
    res.status(500).json({ message: "Unable to delete course" });
  }
};

module.exports = {
  getMyCourses,
  createCourse,
  updateCourse,
  deleteCourse,
};
