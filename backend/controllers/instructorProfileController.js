
const fs = require("fs/promises");
const path = require("path");

const DATA_FILE = path.join(
  __dirname,
  "../data/instructorProfiles.json"
);

async function readProfiles() {
  try {
    const data = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(data);
  } catch (error) {
    if (error.code === "ENOENT") {
      return {};
    }

    throw error;
  }
}

async function writeProfiles(profiles) {
  await fs.mkdir(path.dirname(DATA_FILE), {
    recursive: true,
  });

  await fs.writeFile(
    DATA_FILE,
    JSON.stringify(profiles, null, 2),
    "utf8"
  );
}

// GET instructor profile
const getInstructorProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const profiles = await readProfiles();

    if (!profiles[userId]) {
      profiles[userId] = {
        name: "",
        email: "",
        designation: "Instructor",
        department: "Computer Science",
        bio: "",
      };

      await writeProfiles(profiles);
    }

    return res.status(200).json({
      message: "Instructor profile fetched successfully",
      profile: profiles[userId],
    });
  } catch (error) {
    console.error("Get instructor profile error:", error);

    return res.status(500).json({
      message: "Unable to fetch instructor profile",
    });
  }
};

// UPDATE instructor profile
const updateInstructorProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { name, email, designation, department, bio } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Full name is required",
      });
    }

    const profiles = await readProfiles();

    const existingProfile = profiles[userId] || {
      name: "",
      email: "",
      designation: "Instructor",
      department: "Computer Science",
      bio: "",
    };

    profiles[userId] = {
      name: name.trim(),
      email: existingProfile.email || email || "",
      designation: designation?.trim() || "Instructor",
      department: department?.trim() || "Computer Science",
      bio: bio?.trim() || "",
    };

    await writeProfiles(profiles);

    return res.status(200).json({
      message: "Instructor profile updated successfully",
      profile: profiles[userId],
    });
  } catch (error) {
    console.error("Update instructor profile error:", error);

    return res.status(500).json({
      message: "Unable to update instructor profile",
    });
  }
};

module.exports = {
  getInstructorProfile,
  updateInstructorProfile,
};
