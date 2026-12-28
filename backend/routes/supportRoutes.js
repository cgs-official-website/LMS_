const express = require("express");
const authenticateToken = require("../middleware/authMiddleware");
const {
  submitOwnSupportTicket,
  listOwnSupportTickets,
  getOwnSupportTicket,
} = require("../controllers/communicationsController");

const router = express.Router();

router.use(authenticateToken);

// Authenticated users can raise support requests for themselves and read
// only their own tickets and replies
router.post("/tickets", submitOwnSupportTicket);
router.get("/tickets", listOwnSupportTickets);
router.get("/tickets/:id", getOwnSupportTicket);

module.exports = router;
