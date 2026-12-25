
const express = require('express')
const router = express.Router()

const authenticateToken = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')

const {
  getMySubmissions,
  updateSubmissionEvaluation,
} = require('../controllers/teacherSubmissionsController')

router.get(
  '/',
  authenticateToken,
  authorizeRoles('TEACHER'),
  getMySubmissions
)

router.put(
  '/:id/evaluation',
  authenticateToken,
  authorizeRoles('TEACHER'),
  updateSubmissionEvaluation
)

module.exports = router
