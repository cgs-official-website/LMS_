
const fs = require("fs/promises");
const path = require("path");

const dataFile = path.join(__dirname, "../data/instructorMaterials.json");

const initialMaterials = [
  {
    id: 1,
    title: "HTML and CSS Introduction",
    course: "Full Stack Web Development",
    type: "PDF",
    date: "2026-12-10",
    link: "https://example.com/html-css",
  },
  {
    id: 2,
    title: "JavaScript Basics",
    course: "Full Stack Web Development",
    type: "Video",
    date: "2026-12-12",
    link: "https://example.com/javascript",
  },
  {
    id: 3,
    title: "Python Learning Notes",
    course: "Python Programming",
    type: "Document",
    date: "2026-12-14",
    link: "https://example.com/python-notes",
  },
];

async function readMaterialsData() {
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

async function writeMaterialsData(data) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2));
}

async function getMyMaterials(req, res) {
  try {
    const data = await readMaterialsData();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = initialMaterials;
      await writeMaterialsData(data);
    }

    return res.json({
      message: "Materials fetched successfully.",
      materials: data[userId],
    });
  } catch (error) {
    console.error("Get instructor materials error:", error);
    return res.status(500).json({
      message: "Unable to fetch materials.",
    });
  }
}

async function addMaterial(req, res) {
  try {
    const { title, course, type, link } = req.body;

    if (!title?.trim() || !course?.trim() || !type || !link?.trim()) {
      return res.status(400).json({
        message: "Please provide all material details.",
      });
    }

    const allowedTypes = ["PDF", "Video", "Document", "Link"];

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        message: "Invalid material type.",
      });
    }

    let parsedLink;

    try {
      parsedLink = new URL(link.trim());
    } catch {
      return res.status(400).json({
        message: "Please provide a valid link.",
      });
    }

    if (!["http:", "https:"].includes(parsedLink.protocol)) {
      return res.status(400).json({
        message: "Only HTTP and HTTPS links are allowed.",
      });
    }

    const data = await readMaterialsData();
    const userId = req.user.userId;

    if (!data[userId]) {
      data[userId] = initialMaterials;
    }

    const newMaterial = {
      id: Date.now(),
      title: title.trim(),
      course: course.trim(),
      type,
      date: new Date().toISOString().slice(0, 10),
      link: link.trim(),
    };

    data[userId].unshift(newMaterial);
    await writeMaterialsData(data);

    return res.status(201).json({
      message: "Material added successfully.",
      material: newMaterial,
    });
  } catch (error) {
    console.error("Add instructor material error:", error);
    return res.status(500).json({
      message: "Unable to add material.",
    });
  }
}

async function deleteMaterial(req, res) {
  try {
    const data = await readMaterialsData();
    const userId = req.user.userId;
    const materialId = Number(req.params.id);

    if (!data[userId]) {
      return res.status(404).json({
        message: "Material not found.",
      });
    }

    const existingMaterials = data[userId];
    const updatedMaterials = existingMaterials.filter(
      (material) => material.id !== materialId
    );

    if (updatedMaterials.length === existingMaterials.length) {
      return res.status(404).json({
        message: "Material not found.",
      });
    }

    data[userId] = updatedMaterials;
    await writeMaterialsData(data);

    return res.json({
      message: "Material deleted successfully.",
    });
  } catch (error) {
    console.error("Delete instructor material error:", error);
    return res.status(500).json({
      message: "Unable to delete material.",
    });
  }
}

module.exports = {
  getMyMaterials,
  addMaterial,
  deleteMaterial,
};
