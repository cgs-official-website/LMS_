const express = require("express");
const { listPublicPlans } = require("../controllers/commerceController");

const router = express.Router();

// Public read-only subscription plan catalogue for the landing page
router.get("/", listPublicPlans);

module.exports = router;
