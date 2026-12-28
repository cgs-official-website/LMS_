
const fs = require('fs/promises')
const path = require('path')

const dataFile = path.join(
  __dirname,
  '../data/teacherDiscussions.json'
)

const sampleDiscussions = [
  {
    id: 1,
    student: 'Arun Kumar',
    course: 'React Fundamentals',
    subject: 'Doubt about React Components',
    message: 'Can you explain functional components again?',
    date: '2026-12-15',
    replies: [],
  },
  {
    id: 2,
    student: 'Priya Sharma',
    course: 'JavaScript Basics',
    subject: 'Assignment Clarification',
    message: 'Should we include examples in the assignment?',
    date: '2026-12-16',
    replies: [],
  },
]

async function readDiscussionData() {
  try {
    const content = await fs.readFile(dataFile, 'utf8')
    return JSON.parse(content)
  } catch (error) {
    if (error.code === 'ENOENT') {
      return {}
    }

    throw error
  }
}

async function writeDiscussionData(data) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true })
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2))
}

// GET all discussions for the logged-in Teacher
const getMyDiscussions = async (req, res) => {
  try {
    const userId = req.user.userId
    const data = await readDiscussionData()

    if (!data[userId]) {
      data[userId] = sampleDiscussions
      await writeDiscussionData(data)
    }

    return res.status(200).json({
      message: 'Discussions fetched successfully.',
      discussions: data[userId],
    })
  } catch (error) {
    console.error('Get discussions error:', error)

    return res.status(500).json({
      message: 'Unable to fetch discussions.',
    })
  }
}

// POST a teacher reply
const addDiscussionReply = async (req, res) => {
  try {
    const userId = req.user.userId
    const discussionId = Number(req.params.id)
    const { reply } = req.body

    if (!reply || typeof reply !== 'string' || !reply.trim()) {
      return res.status(400).json({
        message: 'Reply cannot be empty.',
      })
    }

    const data = await readDiscussionData()
    const discussions = data[userId] || []

    const discussionIndex = discussions.findIndex(
      (item) => item.id === discussionId
    )

    if (discussionIndex === -1) {
      return res.status(404).json({
        message: 'Discussion not found.',
      })
    }

    discussions[discussionIndex].replies = Array.isArray(
      discussions[discussionIndex].replies
    )
      ? discussions[discussionIndex].replies
      : []

    discussions[discussionIndex].replies.push(reply.trim())

    data[userId] = discussions
    await writeDiscussionData(data)

    return res.status(200).json({
      message: 'Reply added successfully.',
      discussion: discussions[discussionIndex],
    })
  } catch (error) {
    console.error('Add discussion reply error:', error)

    return res.status(500).json({
      message: 'Unable to save discussion reply.',
    })
  }
}

module.exports = {
  getMyDiscussions,
  addDiscussionReply,
}
