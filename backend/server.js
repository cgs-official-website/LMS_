const authenticateToken = require("./middleware/authMiddleware");
const express = require("express");
const authorizeRoles = require("./middleware/roleMiddleware");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const roleRoutes = require("./routes/roleRoutes");
const userRoutes = require("./routes/userRoutes");
require("dotenv").config();

const prisma = require("./prisma");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/users", userRoutes);
app.use("/api/students", require("./routes/studentRoutes"));
app.use("/api/organisations", require("./routes/organisationRoutes"));
app.use(
  "/api/organisation-registration",
  require("./routes/organisationRegistrationRoutes")
);
app.use(
  "/api/organisation-users",
  require("./routes/organisationUserRoutes")
);
app.use(
  "/api/organisation-courses",
  require("./routes/organisationCourseRoutes")
);
app.use("/api/departments", require("./routes/departmentRoutes"));
app.use(
  "/api/academic-groups",
  require("./routes/academicGroupRoutes")
);
app.use(
  "/api/organisation-permissions",
  require("./routes/organisationPermissionRoutes")
);
app.use("/api/calendar", require("./routes/calendarRoutes"));
app.use(
  "/api/teacher-courses",
  require("./routes/teacherCourseRoutes")
);
app.use(
  "/api/teacher-class-allocations",
  require("./routes/teacherClassAllocationRoutes")
);


// Backend test
app.get("/", (req, res) => {
  res.send("NEXORA Backend is running successfully!");
});

app.get(
  "/api/admin",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  (req, res) => {
    res.json({
      message: "Welcome, Super Admin!",
    });
  }
);

app.get(
  "/api/organisation-admin",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  (req, res) => {
    res.json({
      message: "Welcome, Organisation Admin!",
      userId: req.user.userId,
    });
  }
);
app.get("/api/protected", authenticateToken, (req, res) => {
  res.json({
    message: "Authentication successful!",
    userId: req.user.userId,
  });
});

// Database connection test
app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      message: "NEXORA backend and database are connected successfully!",
    });
  } catch (error) {
    res.status(500).json({
      message: "Database connection failed",
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`NEXORA Backend running on port ${PORT}`);
});
