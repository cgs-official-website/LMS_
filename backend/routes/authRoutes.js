const express = require("express");
const router = express.Router();

const { register, login, activateInstructorAccount, activateOrganisationAdmin } = require("../controllers/authController");

router.post("/register", register);
router.post("/login", login);
router.post("/activate-instructor", activateInstructorAccount);
router.post("/activate-organisation-admin", activateOrganisationAdmin);

module.exports = router;