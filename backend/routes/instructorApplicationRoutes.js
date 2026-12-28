
const express = require("express");
const instructorApplication = require("../controllers/instructorApplicationController");

const router = express.Router();

// Public instructor application submission
router.post("/", instructorApplication.submitApplication);

module.exports = router;
