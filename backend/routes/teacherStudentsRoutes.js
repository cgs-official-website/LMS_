
const express = require('express')
const router = express.Router()

const authenticateToken = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')

const {
  getMyStudents,
} = require('../controllers/teacherStudentsController')

router.get(
  '/',
  authenticateToken,
  authorizeRoles('TEACHER'),
  getMyStudents
)

module.exports = router
