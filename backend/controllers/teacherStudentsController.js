
const fs = require('fs/promises')
const path = require('path')

const DATA_DIRECTORY = path.join(__dirname, '..', 'data')
const DATA_FILE = path.join(DATA_DIRECTORY, 'teacherStudents.json')

const sampleStudents = [
  {
    id: 1,
    name: 'Arun Kumar',
    email: 'arun@example.com',
    course: 'Introduction to Programming',
    status: 'Active',
  },
  {
    id: 2,
    name: 'Priya Sharma',
    email: 'priya@example.com',
    course: 'Web Development Fundamentals',
    status: 'Active',
  },
  {
    id: 3,
    name: 'Rahul Kumar',
    email: 'rahul@example.com',
    course: 'Introduction to Programming',
    status: 'Active',
  },
]

async function readStudentsDatabase() {
  await fs.mkdir(DATA_DIRECTORY, { recursive: true })

  try {
    const content = await fs.readFile(DATA_FILE, 'utf8')
    const database = JSON.parse(content)

    if (
      !database ||
      typeof database !== 'object' ||
      Array.isArray(database)
    ) {
      throw new Error('Invalid students database format')
    }

    return database
  } catch (error) {
    if (error.code !== 'ENOENT') throw error

    await writeStudentsDatabase({})
    return {}
  }
}

async function writeStudentsDatabase(database) {
  await fs.mkdir(DATA_DIRECTORY, { recursive: true })

  await fs.writeFile(
    DATA_FILE,
    JSON.stringify(database, null, 2),
    'utf8'
  )
}

const getMyStudents = async (req, res) => {
  try {
    const userId = req.user.userId
    const database = await readStudentsDatabase()

    if (!Array.isArray(database[userId])) {
      database[userId] = sampleStudents
      await writeStudentsDatabase(database)
    }

    return res.status(200).json({
      message: 'Students retrieved successfully',
      students: database[userId],
    })
  } catch (error) {
    console.error('Get teacher students error:', error)

    return res.status(500).json({
      message: 'Unable to retrieve students',
    })
  }
}

module.exports = {
  getMyStudents,
}
