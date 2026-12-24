const authenticateToken = require("./middleware/authMiddleware");
const express = require("express");
const authorizeRoles = require("./middleware/roleMiddleware");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const roleRoutes = require("./routes/roleRoutes");
const userRoutes = require("./routes/userRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const instructorRoutes = require("./routes/instructorRoutes");
require("dotenv").config();

const prisma = require("./prisma");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/users", userRoutes);
app.use("/api/teacher", teacherRoutes);
app.use("/api/instructor", instructorRoutes);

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
});
