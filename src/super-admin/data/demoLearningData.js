
const COURSE_STORAGE_KEY = 'nexora_super_admin_demo_courses_v1'
const CONTENT_STORAGE_KEY = 'nexora_super_admin_demo_content_v1'

// ==============================
// COURSES DEMO DATA
// ==============================

const initialCourses = [
  {
    id: 'DEMO-COURSE-001',
    title: 'Full Stack Web Development with MERN',
    category: 'Web Development',
    instructor: { name: 'Arjun Sharma' },
    organisation: { name: 'Platform-wide' },
    durationWeeks: 12,
    _count: { purchases: 245 },
    status: 'SUBMITTED',
    createdAt: '2026-12-18T09:30:00.000Z',
    description: 'A practical programme covering MongoDB, Express, React and Node.js, including hands-on full-stack projects.',
  },
  {
    id: 'DEMO-COURSE-002',
    title: 'Artificial Intelligence and Machine Learning',
    category: 'Artificial Intelligence',
    instructor: { name: 'Priya Nair' },
    organisation: { name: 'Platform-wide' },
    durationWeeks: 16,
    _count: { purchases: 182 },
    status: 'APPROVED',
    createdAt: '2026-12-17T10:00:00.000Z',
    description: 'Explore machine learning fundamentals, model development, neural networks and practical AI applications.',
  },
  {
    id: 'DEMO-COURSE-003',
    title: 'Data Analytics with Python',
    category: 'Data Science',
    instructor: { name: 'Rahul Menon' },
    organisation: { name: 'Platform-wide' },
    durationWeeks: 8,
    _count: { purchases: 318 },
    status: 'PUBLISHED',
    createdAt: '2026-12-15T08:15:00.000Z',
    description: 'Learn Python, data cleaning, analysis, visualisation and practical reporting using real-world datasets.',
  },
  {
    id: 'DEMO-COURSE-004',
    title: 'UI/UX Design Fundamentals',
    category: 'Design',
    instructor: { name: 'Meera Krishnan' },
    organisation: { name: 'Platform-wide' },
    durationWeeks: 6,
    _count: { purchases: 96 },
    status: 'SUBMITTED',
    createdAt: '2026-12-14T11:45:00.000Z',
    description: 'Learn user research, wireframing, prototyping, usability principles and modern interface design.',
  },
  {
    id: 'DEMO-COURSE-005',
    title: 'Cloud Computing with AWS',
    category: 'Cloud Computing',
    instructor: { name: 'Karthik Iyer' },
    organisation: { name: 'Platform-wide' },
    durationWeeks: 10,
    _count: { purchases: 154 },
    status: 'REJECTED',
    createdAt: '2026-12-12T07:20:00.000Z',
    description: 'An introduction to cloud architecture, AWS services, deployment and cloud security practices.',
  },
  {
    id: 'DEMO-COURSE-006',
    title: 'Cybersecurity Essentials',
    category: 'Cybersecurity',
    instructor: { name: 'Divya Raman' },
    organisation: { name: 'Platform-wide' },
    durationWeeks: 8,
    _count: { purchases: 0 },
    status: 'DRAFT',
    createdAt: '2026-12-10T09:00:00.000Z',
    description: 'Understand security fundamentals, network protection, risk management and safe computing practices.',
  },
  {
    id: 'DEMO-COURSE-007',
    title: 'Digital Marketing Strategy',
    category: 'Marketing',
    instructor: { name: 'Vikram Das' },
    organisation: { name: 'Platform-wide' },
    durationWeeks: 5,
    _count: { purchases: 121 },
    status: 'ARCHIVED',
    createdAt: '2026-12-08T12:30:00.000Z',
    description: 'Study SEO, social media marketing, content strategy, campaign planning and performance analytics.',
  },
  {
    id: 'DEMO-COURSE-008',
    title: 'Business Communication Skills',
    category: 'Professional Skills',
    instructor: { name: 'Ananya Rao' },
    organisation: { name: 'Platform-wide' },
    durationWeeks: 4,
    _count: { purchases: 76 },
    status: 'PUBLISHED',
    createdAt: '2026-12-05T06:45:00.000Z',
    description: 'Develop workplace communication, presentation, collaboration and professional writing skills.',
  },
]

function readStoredCourses() {
  try {
    const stored = localStorage.getItem(COURSE_STORAGE_KEY)

    if (stored) {
      const parsed = JSON.parse(stored)
      if (Array.isArray(parsed)) return parsed
    }
  } catch (error) {
    console.error('Unable to read NEXORA demo courses:', error)
  }

  localStorage.setItem(COURSE_STORAGE_KEY, JSON.stringify(initialCourses))
  return initialCourses
}

export function getDemoCourses() {
  return readStoredCourses()
}

export function updateDemoCourseStatus(courseId, status, rejectionReason) {
  const courses = readStoredCourses()

  const updatedCourses = courses.map((course) =>
    course.id === courseId
      ? {
          ...course,
          status,
          rejectionReason: status === 'REJECTED'
            ? rejectionReason || 'Rejected by Super Admin'
            : undefined,
          updatedAt: new Date().toISOString(),
        }
      : course
  )

  localStorage.setItem(COURSE_STORAGE_KEY, JSON.stringify(updatedCourses))
  return updatedCourses
}

// ==============================
// CONTENT DEMO DATA
// ==============================

const initialContent = [
  {
    id: 'DEMO-CONTENT-001',
    title: 'MERN Stack Development - Complete Study Notes',
    instructor: 'Arjun Sharma',
    course: 'Full Stack Web Development with MERN',
    type: 'PDF',
    createdAt: '2026-12-19T09:30:00.000Z',
    status: 'UNDER_REVIEW',
    fileName: 'mern-stack-study-notes.pdf',
    description: 'Comprehensive study notes covering MongoDB, Express, React, Node.js and full-stack development.',
  },
  {
    id: 'DEMO-CONTENT-002',
    title: 'Introduction to Machine Learning',
    instructor: 'Priya Nair',
    course: 'Artificial Intelligence and Machine Learning',
    type: 'VIDEO',
    createdAt: '2026-12-18T11:15:00.000Z',
    status: 'APPROVED',
    fileName: 'introduction-to-machine-learning.mp4',
    description: 'An introductory video explaining machine learning concepts, model training and real-world applications.',
  },
  {
    id: 'DEMO-CONTENT-003',
    title: 'Python Data Analysis Presentation',
    instructor: 'Rahul Menon',
    course: 'Data Analytics with Python',
    type: 'PRESENTATION',
    createdAt: '2026-12-17T08:45:00.000Z',
    status: 'PUBLISHED',
    fileName: 'python-data-analysis.pptx',
    description: 'Presentation covering data cleaning, analysis, visualisation and reporting with Python.',
  },
  {
    id: 'DEMO-CONTENT-004',
    title: 'UI/UX Design Principles and Guidelines',
    instructor: 'Meera Krishnan',
    course: 'UI/UX Design Fundamentals',
    type: 'PDF',
    createdAt: '2026-12-16T10:20:00.000Z',
    status: 'UNDER_REVIEW',
    fileName: 'ui-ux-design-guidelines.pdf',
    description: 'Learning material covering user research, interface design, wireframes and usability principles.',
  },
  {
    id: 'DEMO-CONTENT-005',
    title: 'AWS Cloud Architecture Overview',
    instructor: 'Karthik Iyer',
    course: 'Cloud Computing with AWS',
    type: 'DOCUMENT',
    createdAt: '2026-12-15T07:30:00.000Z',
    status: 'REJECTED',
    fileName: 'aws-cloud-architecture.docx',
    description: 'Document introducing AWS architecture, cloud infrastructure and deployment concepts.',
  },
  {
    id: 'DEMO-CONTENT-006',
    title: 'Cybersecurity Fundamentals - Learning Guide',
    instructor: 'Divya Raman',
    course: 'Cybersecurity Essentials',
    type: 'PDF',
    createdAt: '2026-12-14T09:00:00.000Z',
    status: 'DRAFT',
    fileName: 'cybersecurity-learning-guide.pdf',
    description: 'A learning guide covering security fundamentals, threats, risk management and safe computing.',
  },
  {
    id: 'DEMO-CONTENT-007',
    title: 'Digital Marketing Campaign Workshop',
    instructor: 'Vikram Das',
    course: 'Digital Marketing Strategy',
    type: 'VIDEO',
    createdAt: '2026-12-13T12:00:00.000Z',
    status: 'PUBLISHED',
    fileName: 'digital-marketing-workshop.mp4',
    description: 'A practical workshop on campaign planning, SEO, social media and marketing analytics.',
  },
  {
    id: 'DEMO-CONTENT-008',
    title: 'Professional Communication Workbook',
    instructor: 'Ananya Rao',
    course: 'Business Communication Skills',
    type: 'DOCUMENT',
    createdAt: '2026-12-12T06:45:00.000Z',
    status: 'APPROVED',
    fileName: 'professional-communication-workbook.docx',
    description: 'Workbook covering workplace communication, presentation skills and professional writing.',
  },
]

function readStoredContent() {
  try {
    const stored = localStorage.getItem(CONTENT_STORAGE_KEY)

    if (stored) {
      const parsed = JSON.parse(stored)
      if (Array.isArray(parsed)) return parsed
    }
  } catch (error) {
    console.error('Unable to read NEXORA demo content:', error)
  }

  localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(initialContent))
  return initialContent
}

export function getDemoContent() {
  return readStoredContent()
}

export function updateDemoContentStatus(contentId, status) {
  const content = readStoredContent()

  const updatedContent = content.map((item) =>
    item.id === contentId
      ? {
          ...item,
          status,
          updatedAt: new Date().toISOString(),
        }
      : item
  )

  localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(updatedContent))
  return updatedContent
}


// ==============================
// ASSESSMENTS DEMO DATA
// ==============================

const ASSESSMENT_STORAGE_KEY = 'nexora_super_admin_demo_assessments_v1'
const ATTEMPT_STORAGE_KEY = 'nexora_super_admin_demo_attempts_v1'

const initialAssessments = [
  {
    id: 'DEMO-ASSESSMENT-001',
    title: 'MERN Stack Fundamentals Assessment',
    course: { title: 'Full Stack Web Development with MERN' },
    questions: Array.from({ length: 25 }, (_, index) => ({ id: index + 1 })),
    status: 'PUBLISHED',
    createdAt: '2026-12-18T10:00:00.000Z',
  },
  {
    id: 'DEMO-ASSESSMENT-002',
    title: 'Machine Learning Knowledge Test',
    course: { title: 'Artificial Intelligence and Machine Learning' },
    questions: Array.from({ length: 30 }, (_, index) => ({ id: index + 1 })),
    status: 'PUBLISHED',
    createdAt: '2026-12-17T09:30:00.000Z',
  },
  {
    id: 'DEMO-ASSESSMENT-003',
    title: 'Python Data Analysis Quiz',
    course: { title: 'Data Analytics with Python' },
    questions: Array.from({ length: 20 }, (_, index) => ({ id: index + 1 })),
    status: 'PUBLISHED',
    createdAt: '2026-12-16T08:45:00.000Z',
  },
  {
    id: 'DEMO-ASSESSMENT-004',
    title: 'UI/UX Design Principles Test',
    course: { title: 'UI/UX Design Fundamentals' },
    questions: Array.from({ length: 15 }, (_, index) => ({ id: index + 1 })),
    status: 'UNDER_REVIEW',
    createdAt: '2026-12-15T11:00:00.000Z',
  },
  {
    id: 'DEMO-ASSESSMENT-005',
    title: 'Cloud Computing and AWS Assessment',
    course: { title: 'Cloud Computing with AWS' },
    questions: Array.from({ length: 25 }, (_, index) => ({ id: index + 1 })),
    status: 'PUBLISHED',
    createdAt: '2026-12-14T07:30:00.000Z',
  },
  {
    id: 'DEMO-ASSESSMENT-006',
    title: 'Professional Communication Test',
    course: { title: 'Business Communication Skills' },
    questions: Array.from({ length: 20 }, (_, index) => ({ id: index + 1 })),
    status: 'DRAFT',
    createdAt: '2026-12-13T06:30:00.000Z',
  },
]

const initialAttempts = [
  {
    id: 'DEMO-ATTEMPT-001',
    assessmentId: 'DEMO-ASSESSMENT-001',
    user: { name: 'Aarav Kumar', email: 'aarav.kumar@example.com' },
    status: 'GRADED',
    score: 88,
    startedAt: '2026-12-20T09:15:00.000Z',
  },
  {
    id: 'DEMO-ATTEMPT-002',
    assessmentId: 'DEMO-ASSESSMENT-001',
    user: { name: 'Ishita Sharma', email: 'ishita.sharma@example.com' },
    status: 'SUBMITTED',
    score: null,
    startedAt: '2026-12-20T10:30:00.000Z',
  },
  {
    id: 'DEMO-ATTEMPT-003',
    assessmentId: 'DEMO-ASSESSMENT-001',
    user: { name: 'Rohan Patel', email: 'rohan.patel@example.com' },
    status: 'IN_PROGRESS',
    score: null,
    startedAt: '2026-12-21T08:45:00.000Z',
  },
  {
    id: 'DEMO-ATTEMPT-004',
    assessmentId: 'DEMO-ASSESSMENT-002',
    user: { name: 'Diya Menon', email: 'diya.menon@example.com' },
    status: 'GRADED',
    score: 92,
    startedAt: '2026-12-19T11:00:00.000Z',
  },
  {
    id: 'DEMO-ATTEMPT-005',
    assessmentId: 'DEMO-ASSESSMENT-002',
    user: { name: 'Kabir Nair', email: 'kabir.nair@example.com' },
    status: 'GRADED',
    score: 76,
    startedAt: '2026-12-20T07:30:00.000Z',
  },
  {
    id: 'DEMO-ATTEMPT-006',
    assessmentId: 'DEMO-ASSESSMENT-003',
    user: { name: 'Ananya Das', email: 'ananya.das@example.com' },
    status: 'SUBMITTED',
    score: null,
    startedAt: '2026-12-21T09:00:00.000Z',
  },
  {
    id: 'DEMO-ATTEMPT-007',
    assessmentId: 'DEMO-ASSESSMENT-003',
    user: { name: 'Vishal Rao', email: 'vishal.rao@example.com' },
    status: 'GRADED',
    score: 84,
    startedAt: '2026-12-19T08:20:00.000Z',
  },
  {
    id: 'DEMO-ATTEMPT-008',
    assessmentId: 'DEMO-ASSESSMENT-004',
    user: { name: 'Meera Iyer', email: 'meera.iyer@example.com' },
    status: 'SUBMITTED',
    score: null,
    startedAt: '2026-12-20T12:10:00.000Z',
  },
  {
    id: 'DEMO-ATTEMPT-009',
    assessmentId: 'DEMO-ASSESSMENT-005',
    user: { name: 'Aditya Krishnan', email: 'aditya.krishnan@example.com' },
    status: 'GRADED',
    score: 81,
    startedAt: '2026-12-18T10:45:00.000Z',
  },
  {
    id: 'DEMO-ATTEMPT-010',
    assessmentId: 'DEMO-ASSESSMENT-005',
    user: { name: 'Sanjana Roy', email: 'sanjana.roy@example.com' },
    status: 'IN_PROGRESS',
    score: null,
    startedAt: '2026-12-21T07:15:00.000Z',
  },
]

function readStoredAssessments() {
  try {
    const stored = localStorage.getItem(ASSESSMENT_STORAGE_KEY)

    if (stored) {
      const parsed = JSON.parse(stored)
      if (Array.isArray(parsed)) return parsed
    }
  } catch (error) {
    console.error('Unable to read NEXORA demo assessments:', error)
  }

  localStorage.setItem(
    ASSESSMENT_STORAGE_KEY,
    JSON.stringify(initialAssessments)
  )

  return initialAssessments
}

function readStoredAttempts() {
  try {
    const stored = localStorage.getItem(ATTEMPT_STORAGE_KEY)

    if (stored) {
      const parsed = JSON.parse(stored)
      if (Array.isArray(parsed)) return parsed
    }
  } catch (error) {
    console.error('Unable to read NEXORA demo attempts:', error)
  }

  localStorage.setItem(
    ATTEMPT_STORAGE_KEY,
    JSON.stringify(initialAttempts)
  )

  return initialAttempts
}

export function getDemoAssessments() {
  const assessments = readStoredAssessments()
  const attempts = readStoredAttempts()

  return assessments.map((assessment) => ({
    ...assessment,
    _count: {
      attempts: attempts.filter(
        (attempt) => attempt.assessmentId === assessment.id
      ).length,
    },
  }))
}

export function getDemoAssessmentAttempts(assessmentId) {
  return readStoredAttempts().filter(
    (attempt) => attempt.assessmentId === assessmentId
  )
}


