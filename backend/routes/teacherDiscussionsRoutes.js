
const express = require('express')
const router = express.Router()

const authenticateToken = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')

const {
  getMyDiscussions,
  addDiscussionReply,
} = require('../controllers/teacherDiscussionsController')

router.get(
  '/',
  authenticateToken,
  authorizeRoles('TEACHER'),
  getMyDiscussions
)

router.post(
  '/:id/replies',
  authenticateToken,
  authorizeRoles('TEACHER'),
  addDiscussionReply
)

module.exports = router
