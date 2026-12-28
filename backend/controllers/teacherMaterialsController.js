
const fs = require('fs/promises')
const path = require('path')

const DATA_DIRECTORY = path.join(__dirname, '..', 'data')
const DATA_FILE = path.join(DATA_DIRECTORY, 'teacherMaterials.json')

const sampleMaterials = [
  {
    id: 1,
    title: 'Introduction to Programming Notes',
    course: 'Introduction to Programming',
    type: 'PDF',
    link: 'https://example.com/programming-notes',
  },
  {
    id: 2,
    title: 'HTML and CSS Reference',
    course: 'Web Development Fundamentals',
    type: 'Document',
    link: 'https://example.com/html-css',
  },
]

// Read the demo JSON database
async function readMaterialsDatabase() {
  await fs.mkdir(DATA_DIRECTORY, { recursive: true })

  try {
    const content = await fs.readFile(DATA_FILE, 'utf8')
    const database = JSON.parse(content)

    if (
      !database ||
      typeof database !== 'object' ||
      Array.isArray(database)
    ) {
      throw new Error('Invalid materials database format')
    }

    return database
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error
    }

    await writeMaterialsDatabase({})
    return {}
  }
}

// Save the demo JSON database
async function writeMaterialsDatabase(database) {
  await fs.mkdir(DATA_DIRECTORY, { recursive: true })

  await fs.writeFile(
    DATA_FILE,
    JSON.stringify(database, null, 2),
    'utf8'
  )
}

// Get logged-in Teacher's materials
const getMyMaterials = async (req, res) => {
  try {
    const userId = req.user.userId
    const database = await readMaterialsDatabase()

    if (!Array.isArray(database[userId])) {
      database[userId] = sampleMaterials
      await writeMaterialsDatabase(database)
    }

    return res.status(200).json({
      message: 'Learning materials retrieved successfully',
      materials: database[userId],
    })
  } catch (error) {
    console.error('Get teacher materials error:', error)

    return res.status(500).json({
      message: 'Unable to retrieve learning materials',
    })
  }
}

// Add a learning material
const createMaterial = async (req, res) => {
  try {
    const userId = req.user.userId
    const { title, course, type, link } = req.body

    const allowedTypes = ['PDF', 'Document', 'Video', 'Link']

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof course !== 'string' ||
      !course.trim() ||
      !allowedTypes.includes(type) ||
      typeof link !== 'string' ||
      !link.trim()
    ) {
      return res.status(400).json({
        message: 'Please provide valid material details',
      })
    }

    let parsedUrl

    try {
      parsedUrl = new URL(link.trim())
    } catch {
      return res.status(400).json({
        message: 'Please provide a valid resource URL',
      })
    }

    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return res.status(400).json({
        message: 'Only HTTP and HTTPS resource URLs are supported',
      })
    }

    const database = await readMaterialsDatabase()

    if (!Array.isArray(database[userId])) {
      database[userId] = sampleMaterials
    }

    const newMaterial = {
      id: Date.now(),
      title: title.trim(),
      course: course.trim(),
      type,
      link: parsedUrl.toString(),
    }

    database[userId].push(newMaterial)

    await writeMaterialsDatabase(database)

    return res.status(201).json({
      message: 'Learning material created successfully',
      material: newMaterial,
    })
  } catch (error) {
    console.error('Create teacher material error:', error)

    return res.status(500).json({
      message: 'Unable to create learning material',
    })
  }
}

// Delete a learning material
const deleteMaterial = async (req, res) => {
  try {
    const userId = req.user.userId
    const materialId = req.params.id

    const database = await readMaterialsDatabase()
    const materials = database[userId] || []

    const existingMaterial = materials.find(
      (item) => String(item.id) === materialId
    )

    if (!existingMaterial) {
      return res.status(404).json({
        message: 'Learning material not found',
      })
    }

    database[userId] = materials.filter(
      (item) => String(item.id) !== materialId
    )

    await writeMaterialsDatabase(database)

    return res.status(200).json({
      message: 'Learning material deleted successfully',
    })
  } catch (error) {
    console.error('Delete teacher material error:', error)

    return res.status(500).json({
      message: 'Unable to delete learning material',
    })
  }
}

module.exports = {
  getMyMaterials,
  createMaterial,
  deleteMaterial,
}
