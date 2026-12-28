const express = require("express");
const { submitContactEnquiry } = require("../controllers/contactController");

const router = express.Router();

// Public contact form endpoint
router.post("/", submitContactEnquiry);

module.exports = router;
