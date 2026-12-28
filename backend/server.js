
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const authenticateToken = require("./middleware/authMiddleware");
const authorizeRoles = require("./middleware/roleMiddleware");
const prisma = require("./prisma");

const authRoutes = require("./routes/authRoutes");
const roleRoutes = require("./routes/roleRoutes");
const userRoutes = require("./routes/userRoutes");
const permissionRoutes = require("./routes/permissionRoutes");
const organisationRoutes = require("./routes/organisationRoutes");
const superAdminRoutes = require("./routes/superAdminRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const instructorRoutes = require("./routes/instructorRoutes");
const instructorApplicationRoutes = require("./routes/instructorApplicationRoutes");
const contactRoutes = require("./routes/contactRoutes");
const supportRoutes = require("./routes/supportRoutes");
const planRoutes = require("./routes/planRoutes");
const courseRoutes = require("./routes/courseRoutes");
const organisationApplicationRoutes = require("./routes/organisationApplicationRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

// Teacher portal
const teacherRoutes = require("./routes/teacherRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/permissions", permissionRoutes);
app.use("/api/users", userRoutes);
app.use("/api/organisations", organisationRoutes);
app.use("/api/super-admin", superAdminRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/instructor", instructorRoutes);
app.use("/api/instructor-applications", instructorApplicationRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/organisation-applications", organisationApplicationRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/teacher", teacherRoutes);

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
  require("./services/subscriptionLifecycle").startSubscriptionLifecycleScheduler();
});
