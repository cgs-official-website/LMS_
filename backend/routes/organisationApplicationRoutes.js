const express = require("express");
const { submitApplication } = require("../controllers/organisationApplicationController");

const router = express.Router();

// Public organisation application submission
router.post("/", submitApplication);

module.exports = router;
