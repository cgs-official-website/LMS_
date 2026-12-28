
const fs = require('fs/promises')
const path = require('path')

const DATA_DIRECTORY = path.join(__dirname, '..', 'data')
const DATA_FILE = path.join(DATA_DIRECTORY, 'teacherSubmissions.json')

const sampleSubmissions = [
  {
    id: 1,
    student: 'Arun Kumar',
    assignment: 'Programming Basics',
    course: 'Introduction to Programming',
    submittedOn: '2026-12-14',
    totalMarks: 100,
    obtainedMarks: null,
    feedback: '',
    status: 'Submitted',
  },
  {
    id: 2,
    student: 'Priya Sharma',
    assignment: 'HTML and CSS Task',
    course: 'Web Development Fundamentals',
    submittedOn: '2026-12-15',
    totalMarks: 50,
    obtainedMarks: null,
    feedback: '',
    status: 'Submitted',
  },
  {
    id: 3,
    student: 'Rahul Kumar',
    assignment: 'Programming Basics',
    course: 'Introduction to Programming',
    submittedOn: '2026-12-16',
    totalMarks: 100,
    obtainedMarks: null,
    feedback: '',
    status: 'Late',
  },
]

async function readDatabase() {
  await fs.mkdir(DATA_DIRECTORY, { recursive: true })

  try {
    const content = await fs.readFile(DATA_FILE, 'utf8')
    const database = JSON.parse(content)

    if (!database || typeof database !== 'object' || Array.isArray(database)) {
      throw new Error('Invalid submissions database format')
    }

    return database
  } catch (error) {
    if (error.code !== 'ENOENT') throw error

    await writeDatabase({})
    return {}
  }
}

async function writeDatabase(database) {
  await fs.mkdir(DATA_DIRECTORY, { recursive: true })
  await fs.writeFile(DATA_FILE, JSON.stringify(database, null, 2), 'utf8')
}

const getMySubmissions = async (req, res) => {
  try {
    const userId = req.user.userId
    const database = await readDatabase()

    if (!Array.isArray(database[userId])) {
      database[userId] = sampleSubmissions
      await writeDatabase(database)
    }

    return res.status(200).json({
      message: 'Submissions retrieved successfully',
      submissions: database[userId],
    })
  } catch (error) {
    console.error('Get teacher submissions error:', error)
    return res.status(500).json({
      message: 'Unable to retrieve submissions',
    })
  }
}

const updateSubmissionEvaluation = async (req, res) => {
  try {
    const userId = req.user.userId
    const submissionId = Number(req.params.id)
    const { obtainedMarks, feedback } = req.body

    if (
      !Number.isFinite(obtainedMarks) ||
      typeof obtainedMarks !== 'number' ||
      typeof feedback !== 'string'
    ) {
      return res.status(400).json({
        message: 'Valid marks and feedback are required',
      })
    }

    const database = await readDatabase()
    const submissions = database[userId]

    if (!Array.isArray(submissions)) {
      return res.status(404).json({
        message: 'Submission not found',
      })
    }

    const index = submissions.findIndex(
      (item) => item.id === submissionId
    )

    if (index === -1) {
      return res.status(404).json({
        message: 'Submission not found',
      })
    }

    const submission = submissions[index]

    if (obtainedMarks < 0 || obtainedMarks > submission.totalMarks) {
      return res.status(400).json({
        message: `Marks must be between 0 and ${submission.totalMarks}`,
      })
    }

    submissions[index] = {
      ...submission,
      obtainedMarks,
      feedback: feedback.trim(),
      status: 'Reviewed',
    }

    await writeDatabase(database)

    return res.status(200).json({
      message: 'Submission evaluation saved successfully',
      submission: submissions[index],
    })
  } catch (error) {
    console.error('Update submission evaluation error:', error)
    return res.status(500).json({
      message: 'Unable to save submission evaluation',
    })
  }
}

module.exports = {
  getMySubmissions,
  updateSubmissionEvaluation,
}
