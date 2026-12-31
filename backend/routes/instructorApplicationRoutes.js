
const express = require("express");
const instructorApplication = require("../controllers/instructorApplicationController");

const router = express.Router();

// Public instructor application submission
router.post("/", instructorApplication.submitApplication);

// Public applicant onboarding payment (signed payment link from approval email)
router.get("/onboarding", instructorApplication.getOnboardingDetails);
router.post("/onboarding/pay", instructorApplication.submitDemoOnboardingPayment);

module.exports = router;
