
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const prisma = require("./prisma");

const {
  authenticateToken,
  authorizeRoles,
} = require("./middleware/authMiddleware");

// Common routes
const authRoutes = require("./routes/authRoutes");
const roleRoutes = require("./routes/roleRoutes");
const userRoutes = require("./routes/userRoutes");
const permissionRoutes = require("./routes/permissionRoutes");

const aiRoutes = require("./routes/aiRoutes");


// Super Admin and Organisation Admin routes
const organisationRoutes = require("./routes/organisationRoutes");
const superAdminRoutes = require("./routes/superAdminRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const organisationApplicationRoutes = require("./routes/organisationApplicationRoutes");

// Student and Learner routes
const learnerRoutes = require("./routes/learnerRoutes");
const studentRoutes = require("./routes/studentRoutes");
const learnerCourseRoutes = require("./routes/learnerCourseRoutes");
const learnerEnrolmentRoutes = require("./routes/learnerEnrolmentRoutes");
const learnerLearningRoutes = require("./routes/learnerLearningRoutes");
const learnerAssignmentRoutes = require("./routes/learnerAssignmentRoutes");
const learnerExaminationRoutes = require("./routes/learnerExaminationRoutes");
const learnerResultRoutes = require("./routes/learnerResultRoutes");
const learnerCertificateRoutes = require("./routes/learnerCertificateRoutes");
const learnerNotificationRoutes = require("./routes/learnerNotificationRoutes");
const learnerPackageRoutes = require("./routes/learnerPackageRoutes");
const learnerPurchaseRoutes = require("./routes/learnerPurchaseRoutes");
const learnerWishlistRoutes = require("./routes/learnerWishlistRoutes");
const courseReviewRoutes = require("./routes/courseReviewRoutes");
const learnerNoteRoutes = require("./routes/learnerNoteRoutes");
const studyPlanRoutes = require("./routes/studyPlanRoutes");
const learnerFeedbackRoutes = require("./routes/learnerFeedbackRoutes");
const learnerSkillRoutes = require("./routes/learnerSkillRoutes");
const learnerGoalRoutes = require("./routes/learnerGoalRoutes");
const learnerNotificationPreferenceRoutes = require("./routes/learnerNotificationPreferenceRoutes");
const learnerLearningPreferenceRoutes = require("./routes/learnerLearningPreferenceRoutes");
const learnerPrivacyPreferenceRoutes = require("./routes/learnerPrivacyPreferenceRoutes");
const learnerContinueLearningRoutes = require("./routes/learnerContinueLearningRoutes");
const learnerSupportRoutes = require("./routes/learnerSupportRoutes");
const learnerPaymentHistoryRoutes = require("./routes/learnerPaymentHistoryRoutes");

// Teacher and Instructor routes
const teacherRoutes = require("./routes/teacherRoutes");
const instructorRoutes = require("./routes/instructorRoutes");
const instructorApplicationRoutes = require("./routes/instructorApplicationRoutes");

// Other platform routes
const contactRoutes = require("./routes/contactRoutes");
const supportRoutes = require("./routes/supportRoutes");
const planRoutes = require("./routes/planRoutes");
const courseRoutes = require("./routes/courseRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Common API routes
app.use("/api/auth", authRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/permissions", permissionRoutes);
app.use("/api/users", userRoutes);

// Student and Learner routes
app.use("/api/learner", learnerRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/learner-courses", learnerCourseRoutes);
app.use("/api/learner-enrolments", learnerEnrolmentRoutes);
app.use("/api/learner-learning", learnerLearningRoutes);
app.use("/api/learner-assignments", learnerAssignmentRoutes);
app.use("/api/learner-examinations", learnerExaminationRoutes);
app.use("/api/learner-results", learnerResultRoutes);
app.use("/api/learner-certificates", learnerCertificateRoutes);
app.use("/api/learner-notifications", learnerNotificationRoutes);
app.use("/api/learner-packages", learnerPackageRoutes);
app.use("/api/learner-purchases", learnerPurchaseRoutes);
app.use("/api/learner-wishlist", learnerWishlistRoutes);
app.use("/api/course-reviews", courseReviewRoutes);
app.use("/api/learner-notes", learnerNoteRoutes);
app.use("/api/study-plans", studyPlanRoutes);
app.use("/api/learner-feedback", learnerFeedbackRoutes);
app.use("/api/learner-skills", learnerSkillRoutes);
app.use("/api/learner-goals", learnerGoalRoutes);
app.use(
  "/api/learner-notification-preferences",
  learnerNotificationPreferenceRoutes
);
app.use(
  "/api/learner-continue-learning",
  learnerContinueLearningRoutes
);
app.use("/api/learner-support", learnerSupportRoutes);
app.use("/api/learner-payment-history", learnerPaymentHistoryRoutes);
app.use(
  "/api/learner-privacy-preferences",
  learnerPrivacyPreferenceRoutes
);
app.use(
  "/api/learner-learning-preferences",
  learnerLearningPreferenceRoutes
);

// Teacher and Instructor routes
app.use("/api/teacher", teacherRoutes);
app.use("/api/instructor", instructorRoutes);
app.use("/api/instructor-applications", instructorApplicationRoutes);

// Super Admin and Organisation Admin routes
app.use("/api/organisations", organisationRoutes);
app.use("/api/super-admin", superAdminRoutes);
app.use("/api/notifications", notificationRoutes);
app.use(
  "/api/organisation-applications",
  organisationApplicationRoutes
);

// Other platform routes
app.use("/api/contact", contactRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.use("/api/ai", aiRoutes);

// Backend test
app.get("/", (req, res) => {
  res.send("NEXORA Backend is running successfully!");
});

// Admin test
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

// Protected route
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
