
const fs = require('fs/promises')
const path = require('path')

const dataFile = path.join(
  __dirname,
  '../data/teacherProgress.json'
)

const sampleStudents = [
  {
    id: 1,
    name: 'Arun Kumar',
    course: 'Introduction to Programming',
    completed: 80,
    score: 85,
    status: 'On Track',
  },
  {
    id: 2,
    name: 'Priya Sharma',
    course: 'Web Development Fundamentals',
    completed: 65,
    score: 72,
    status: 'On Track',
  },
  {
    id: 3,
    name: 'Rahul Kumar',
    course: 'Introduction to Programming',
    completed: 35,
    score: 45,
    status: 'Needs Attention',
  },
]

async function readProgressData() {
  try {
    const fileContent = await fs.readFile(dataFile, 'utf8')
    return JSON.parse(fileContent)
  } catch (error) {
    if (error.code === 'ENOENT') {
      return {}
    }

    throw error
  }
}

async function writeProgressData(data) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true })
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2))
}

const getMyProgress = async (req, res) => {
  try {
    const userId = req.user.userId
    const data = await readProgressData()

    if (!data[userId]) {
      data[userId] = sampleStudents
      await writeProgressData(data)
    }

    return res.status(200).json({
      message: 'Student progress fetched successfully.',
      students: data[userId],
    })
  } catch (error) {
    console.error('Get teacher progress error:', error)

    return res.status(500).json({
      message: 'Unable to fetch student progress.',
    })
  }
}

module.exports = {
  getMyProgress,
}
