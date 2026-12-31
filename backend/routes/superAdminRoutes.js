
const express = require("express");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const learning = require("../controllers/learningController");
const commerce = require("../controllers/commerceController");
const communications = require("../controllers/communicationsController");
const profileSettings = require("../controllers/profileSettingsController");
const instructorApplication = require("../controllers/instructorApplicationController");
const organisationApplication = require("../controllers/organisationApplicationController");
const monitoring = require("../controllers/monitoringController");

const router = express.Router();

router.use(authenticateToken, authorizeRoles("SUPER_ADMIN"));

// Courses
router.get("/courses", learning.listCourses);
router.patch("/courses/:id/review", learning.reviewCourse);

// Subscription plans
router.get("/subscription-plans", commerce.listPlans);
router.post("/subscription-plans", commerce.createPlan);
router.put("/subscription-plans/:id", commerce.updatePlan);

// Subscriptions
router.get("/subscriptions", commerce.listSubscriptions);
router.post("/subscriptions", commerce.createSubscription);
router.patch("/subscriptions/:id", commerce.updateSubscription);

// Payments
router.get("/payments", commerce.listPayments);
router.post("/payments/checkout", commerce.createPaymentCheckout);
router.post("/payments", commerce.recordPayment);
router.post("/payments/:id/refund", commerce.refundPaymentTransaction);

// Instructors
router.get("/instructors", commerce.listInstructors);
router.get("/instructors/:id/earnings", commerce.getInstructorEarnings);
router.get("/revenue-allocations", commerce.listRevenueAllocations);

// Instructor applications
router.get(
  "/instructor-applications",
  instructorApplication.listApplications
);

router.patch(
  "/instructor-applications/:id/review",
  instructorApplication.reviewApplication
);

router.post(
  "/instructor-applications/:id/analyze",
  instructorApplication.analyzeApplication
);

router.post(
  "/instructor-applications/:id/verify-payment",
  instructorApplication.verifyOnboardingPayment
);

router.post(
  "/instructor-applications/:id/resend-activation",
  instructorApplication.resendActivation
);

// Organisation monitoring centre
router.get("/organisations-monitoring", monitoring.listMonitoring);
router.get("/organisations-monitoring/:id", monitoring.getMonitoringDetail);

// Organisation applications
router.get(
  "/organisation-applications",
  organisationApplication.listApplications
);

router.get(
  "/organisation-applications/:id",
  organisationApplication.getApplication
);

router.patch(
  "/organisation-applications/:id/review",
  organisationApplication.reviewApplication
);

router.post(
  "/organisation-applications/:id/setup",
  organisationApplication.setupOrganisation
);

router.post(
  "/organisation-applications/:id/activate",
  organisationApplication.activateOrganisation
);

// Instructor onboarding fee
router.get(
  "/instructor-onboarding-fee",
  instructorApplication.getOnboardingFee
);

router.put(
  "/instructor-onboarding-fee",
  instructorApplication.updateOnboardingFee
);

// Content
router.get("/content", learning.listContent);
router.patch("/content/:id/review", learning.reviewContent);

// Assessments
router.get("/assessments", learning.listAssessments);
router.get(
  "/assessments/:assessmentId/attempts",
  learning.listAssessmentAttempts
);

// Support
router.get("/support/tickets", communications.listSupportTickets);
router.post("/support/tickets", communications.createSupportTicket);
router.patch("/support/tickets/:id", communications.updateSupportTicket);
router.post(
  "/support/tickets/:id/replies",
  communications.replyToSupportTicket
);

// Notifications
router.get("/notifications", communications.listNotifications);
router.get("/notifications/:id/application", communications.getNotificationApplication);
router.post("/notifications", communications.createNotification);
router.get("/users/:id/communication", communications.getUserCommunication);

// Email templates
router.get("/email-templates", communications.listEmailTemplates);
router.post("/email-templates", communications.createEmailTemplate);
router.put("/email-templates/:id", communications.updateEmailTemplate);
router.post(
  "/email-templates/:id/send",
  communications.recordEmailDeliveryAttempt
);

// Reports and settings
router.get("/reports/summary", profileSettings.getReportSummary);
router.get("/reports/export.csv", profileSettings.exportReport);
router.get("/settings", profileSettings.getSettings);
router.put("/settings", profileSettings.updateSettings);

// Profile
router.get("/profile", profileSettings.getProfile);
router.patch("/profile", profileSettings.updateProfile);
router.post("/profile/password", profileSettings.changePassword);

module.exports = router;
