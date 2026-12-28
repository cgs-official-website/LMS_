const express = require("express");
const router = express.Router();

const { register, login, activateInstructorAccount, activateOrganisationAdmin, forgotPassword, resetPassword } = require("../controllers/authController");

router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/activate-instructor", activateInstructorAccount);
router.post("/activate-organisation-admin", activateOrganisationAdmin);

module.exports = router;