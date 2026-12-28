
const express = require('express')
const router = express.Router()

const authenticateToken = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')

const {
  getMyProgress,
} = require('../controllers/teacherProgressController')

router.get(
  '/',
  authenticateToken,
  authorizeRoles('TEACHER'),
  getMyProgress
)

module.exports = router
