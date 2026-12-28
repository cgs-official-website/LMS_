
import { useMemo, useState } from 'react'

const demoCourses = [
  {
    id: 1,
    title: 'Full Stack Web Development',
    category: 'Technology',
    instructor: 'Rahul Sharma',
    level: 'Intermediate',
    duration: '12 Weeks',
    lessons: 48,
    completed: 65,
    description: 'Learn frontend and backend development, databases and modern web technologies.',
    skills: ['HTML & CSS', 'JavaScript', 'React', 'Node.js'],
    enrolled: true,
    color: 'plum',
    icon: '💻',
  },
  {
    id: 2,
    title: 'Python Programming',
    category: 'Programming',
    instructor: 'Priya Menon',
    level: 'Beginner',
    duration: '8 Weeks',
    lessons: 32,
    completed: 30,
    description: 'Build a strong foundation in Python programming and problem solving.',
    skills: ['Python Basics', 'Functions', 'OOP', 'Projects'],
    enrolled: true,
    color: 'copper',
    icon: '🐍',
  },
  {
    id: 3,
    title: 'UI/UX Design Fundamentals',
    category: 'Design',
    instructor: 'Arjun Kumar',
    level: 'Beginner',
    duration: '6 Weeks',
    lessons: 24,
    completed: 0,
    description: 'Understand user experience, wireframes and modern interface design.',
    skills: ['Design Thinking', 'Wireframes', 'Figma', 'Prototyping'],
    enrolled: false,
    color: 'rose',
    icon: '🎨',
  },
  {
    id: 4,
    title: 'Data Analytics Essentials',
    category: 'Data Science',
    instructor: 'Meera Krishnan',
    level: 'Intermediate',
    duration: '10 Weeks',
    lessons: 40,
    completed: 0,
    description: 'Learn data analysis, visualisation and essential analytical techniques.',
    skills: ['Excel', 'SQL', 'Python', 'Visualisation'],
    enrolled: false,
    color: 'blue',
    icon: '📊',
  },
]

const demoMaterials = [
  {
    id: 1,
    title: 'HTML and CSS Complete Notes',
    course: 'Full Stack Web Development',
    type: 'PDF',
    date: '20 Dec 2026',
    icon: '📄',
    description: 'Study HTML elements, CSS selectors, layouts and responsive web design.',
    content: 'These notes introduce HTML and CSS fundamentals. Topics include HTML document structure, headings, paragraphs, links, images, CSS selectors, colours, spacing and responsive layouts.',
  },
  {
    id: 2,
    title: 'JavaScript Fundamentals',
    course: 'Full Stack Web Development',
    type: 'Notes',
    date: '21 Dec 2026',
    icon: '📝',
    description: 'Learn JavaScript variables, functions, arrays and basic programming concepts.',
    content: 'These study notes cover JavaScript variables, data types, operators, conditional statements, loops, functions and arrays. They provide a starting point for writing interactive web applications.',
  },
  {
    id: 3,
    title: 'Python Programming Introduction',
    course: 'Python Programming',
    type: 'PDF',
    date: '22 Dec 2026',
    icon: '📘',
    description: 'An introduction to Python syntax, variables and programming basics.',
    content: 'This resource introduces Python programming, including variables, data types, operators, input and output, conditional statements and loops.',
  },
  {
    id: 4,
    title: 'Python Functions and Examples',
    course: 'Python Programming',
    type: 'Notes',
    date: '23 Dec 2026',
    icon: '📝',
    description: 'Understand Python functions with simple examples.',
    content: 'Learn how to define and call functions, pass parameters, return values and organise reusable Python code.',
  },
]

function getCourseLessons(course) {
  return [
    {
      title: 'Introduction to the Course',
      description: `Welcome to ${course.title}. In this lesson, you will understand what this course covers and how the learning journey is organised.`,
      points: [
        'Understand the course objectives.',
        'Explore the topics covered in this course.',
        'Learn how to use the learning materials.',
      ],
    },
    {
      title: `Getting Started with ${course.skills[0]}`,
      description: `This lesson introduces the basics of ${course.skills[0]} and explains the important concepts you should understand before moving forward.`,
      points: [
        `Understand the fundamentals of ${course.skills[0]}.`,
        'Learn important terms and concepts.',
        'Review simple examples.',
      ],
    },
    {
      title: `Understanding ${course.skills[1]}`,
      description: `Explore the core concepts of ${course.skills[1]} and understand how they are used in practical situations.`,
      points: [
        `Learn the basics of ${course.skills[1]}.`,
        'Understand common use cases.',
        'Review practical examples.',
      ],
    },
    {
      title: `Working with ${course.skills[2]}`,
      description: `Learn about ${course.skills[2]} and how it connects with the other topics in this course.`,
      points: [
        `Explore the important features of ${course.skills[2]}.`,
        'Understand how the concepts work together.',
        'Review a practical example.',
      ],
    },
    {
      title: 'Practice and Course Review',
      description: 'Review the concepts covered in this course and prepare to apply your new knowledge.',
      points: [
        'Revise the main topics.',
        'Review the important concepts.',
        'Think about how to apply what you learned.',
      ],
    },
  ]
}

function TeacherMyLearning() {
  const [courses, setCourses] = useState(demoCourses)
  const [activeTab, setActiveTab] = useState('Overview')
  const [search, setSearch] = useState('')
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [learningCourse, setLearningCourse] = useState(null)
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0)
  const [completedLessons, setCompletedLessons] = useState({})

  // Materials states
  const [materialSearch, setMaterialSearch] = useState('')
  const [materialCourseFilter, setMaterialCourseFilter] = useState('All Courses')
  const [selectedMaterial, setSelectedMaterial] = useState(null)

  const enrolledCourses = courses.filter((course) => course.enrolled)

  const completedCourses = enrolledCourses.filter(
    (course) => course.completed === 100
  )

  const inProgressCourses = enrolledCourses.filter(
    (course) => course.completed > 0 && course.completed < 100
  )

  const averageProgress = enrolledCourses.length
    ? Math.round(
        enrolledCourses.reduce((total, course) => total + course.completed, 0) /
          enrolledCourses.length
      )
    : 0

  const filteredCourses = useMemo(() => {
    return courses.filter((course) =>
      `${course.title} ${course.category} ${course.instructor}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  }, [courses, search])

  const availableMaterials = demoMaterials.filter((material) =>
    enrolledCourses.some((course) => course.title === material.course)
  )

  const filteredMaterials = availableMaterials.filter((material) => {
    const matchesSearch =
      `${material.title} ${material.course} ${material.type}`
        .toLowerCase()
        .includes(materialSearch.toLowerCase())

    const matchesCourse =
      materialCourseFilter === 'All Courses' ||
      material.course === materialCourseFilter

    return matchesSearch && matchesCourse
  })

  const handleEnroll = (courseId) => {
    setCourses((previous) =>
      previous.map((course) =>
        course.id === courseId
          ? { ...course, enrolled: true }
          : course
      )
    )
    setSelectedCourse(null)
    setActiveTab('My Courses')
  }

  const openLearning = (course) => {
    setLearningCourse(course)
    setCurrentLessonIndex(0)
    setSelectedCourse(null)
  }

  const handleCompleteLesson = () => {
    if (!learningCourse) return

    const lessons = getCourseLessons(learningCourse)
    const previousCompleted = completedLessons[learningCourse.id] || []

    if (previousCompleted[currentLessonIndex]) return

    const updatedCompleted = [...previousCompleted]
    updatedCompleted[currentLessonIndex] = true

    setCompletedLessons((previous) => ({
      ...previous,
      [learningCourse.id]: updatedCompleted,
    }))

    const progress = Math.round(
      (updatedCompleted.filter(Boolean).length / lessons.length) * 100
    )

    setCourses((previous) =>
      previous.map((course) =>
        course.id === learningCourse.id
          ? { ...course, completed: Math.max(course.completed, progress) }
          : course
      )
    )

    setLearningCourse((previous) =>
      previous
        ? { ...previous, completed: Math.max(previous.completed, progress) }
        : previous
    )
  }

  const tabs = ['Overview', 'Explore Courses', 'My Courses', 'Materials']

  // Material Details Page
  if (selectedMaterial) {
    return (
      <div className="teacher-dashboard teacher-my-learning-page">
        <header className="dashboard-header">
          <button
            className="teacher-learning-back"
            onClick={() => setSelectedMaterial(null)}
          >
            ← Back to Materials
          </button>

          <h1>{selectedMaterial.title}</h1>
          <p>Study your course learning resource.</p>
        </header>

        <section className="teacher-learning-detail">
          <div className="teacher-learning-detail-banner">
            <span>{selectedMaterial.icon}</span>
            <div>
              <span className="teacher-learning-category">
                {selectedMaterial.type}
              </span>
              <h2>{selectedMaterial.title}</h2>
              <p>{selectedMaterial.course}</p>
            </div>
          </div>

          <div className="teacher-learning-detail-stats">
            <div>
              <strong>{selectedMaterial.type}</strong>
              <span>Material Type</span>
            </div>
            <div>
              <strong>{selectedMaterial.date}</strong>
              <span>Date Added</span>
            </div>
          </div>

          <div className="teacher-learning-detail-section">
            <h3>About This Material</h3>
            <p>{selectedMaterial.description}</p>
          </div>

          <div className="teacher-learning-detail-section">
            <h3>Material Preview</h3>
            <div className="teacher-learning-material-preview">
              <div className="teacher-learning-material-icon">
                {selectedMaterial.icon}
              </div>
              <h3>{selectedMaterial.title}</h3>
              <p>{selectedMaterial.content}</p>
              <span className="teacher-learning-demo-note">
                This is sample preview content. Actual files will be connected later.
              </span>
            </div>
          </div>

          <button
            className="teacher-learning-primary-btn"
            onClick={() => setSelectedMaterial(null)}
          >
            Back to My Materials
          </button>
        </section>
      </div>
    )
  }

  // Course Learning Page
  if (learningCourse) {
    const lessons = getCourseLessons(learningCourse)
    const currentLesson = lessons[currentLessonIndex]
    const courseCompleted = completedLessons[learningCourse.id] || []
    const completedCount = courseCompleted.filter(Boolean).length
    const lessonProgress = Math.round(
      (completedCount / lessons.length) * 100
    )

    return (
      <div className="teacher-dashboard teacher-my-learning-page">
        <header className="dashboard-header">
          <button
            className="teacher-learning-back"
            onClick={() => {
              setLearningCourse(null)
              setActiveTab('My Courses')
            }}
          >
            ← Back to My Courses
          </button>

          <h1>{learningCourse.title}</h1>
          <p>Continue your learning journey and complete your lessons.</p>
        </header>

        <section className="teacher-learning-detail">
          <div className="teacher-learning-detail-banner">
            <span>{learningCourse.icon}</span>
            <div>
              <span className="teacher-learning-category">
                {learningCourse.category}
              </span>
              <h2>{learningCourse.title}</h2>
              <p>Instructor: {learningCourse.instructor}</p>
            </div>
          </div>

          <div className="teacher-learning-detail-section">
            <h3>Your Lesson Progress</h3>
            <div className="teacher-learning-progress-track">
              <div style={{ width: `${lessonProgress}%` }} />
            </div>
            <p>
              {completedCount} of {lessons.length} demo lessons completed
              ({lessonProgress}%)
            </p>
          </div>

          <div className="teacher-learning-detail-section">
            <h3>Course Lessons</h3>

            <div className="teacher-learning-lesson-list">
              {lessons.map((lesson, index) => (
                <button
                  key={lesson.title}
                  className={`teacher-learning-lesson ${currentLessonIndex === index ? 'active' : ''}`}
                  onClick={() => setCurrentLessonIndex(index)}
                >
                  <span>{courseCompleted[index] ? '✅' : '📘'}</span>
                  <div>
                    <strong>{lesson.title}</strong>
                    <small>
                      {courseCompleted[index] ? 'Completed' : 'Not completed'}
                    </small>
                  </div>
                  <span>{currentLessonIndex === index ? 'Viewing' : 'Open'}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="teacher-learning-detail-section">
            <span className="teacher-learning-category">
              LESSON {currentLessonIndex + 1} OF {lessons.length}
            </span>

            <h2>{currentLesson.title}</h2>
            <p>{currentLesson.description}</p>

            <h3>In This Lesson</h3>
            <div className="teacher-learning-skills">
              {currentLesson.points.map((point) => (
                <span key={point}>✓ {point}</span>
              ))}
            </div>

            <p className="teacher-learning-demo-note">
              This is sample lesson content for preview purposes. Actual
              course videos and learning materials will be connected later.
            </p>

            <button
              className="teacher-learning-primary-btn"
              onClick={handleCompleteLesson}
              disabled={courseCompleted[currentLessonIndex]}
            >
              {courseCompleted[currentLessonIndex]
                ? '✓ Lesson Completed'
                : 'Mark Lesson as Completed'}
            </button>

            <div className="teacher-learning-lesson-navigation">
              <button
                className="teacher-learning-back"
                disabled={currentLessonIndex === 0}
                onClick={() =>
                  setCurrentLessonIndex((previous) => previous - 1)
                }
              >
                ← Previous Lesson
              </button>

              <button
                className="teacher-learning-primary-btn"
                disabled={currentLessonIndex === lessons.length - 1}
                onClick={() =>
                  setCurrentLessonIndex((previous) => previous + 1)
                }
              >
                Next Lesson →
              </button>
            </div>
          </div>
        </section>
      </div>
    )
  }

  // Temporary Learner Course Explorer
  if (activeTab === 'Explore Courses') {
    return (
      <div className="teacher-dashboard teacher-my-learning-page">
        <header className="dashboard-header">
          <button
            className="teacher-learning-back"
            onClick={() => {
              setActiveTab('Overview')
              setSearch('')
            }}
          >
            ← Back to My Learning
          </button>

          <h1>Learner Course Explorer</h1>
          <p>Discover courses and explore learning opportunities.</p>
        </header>

        <section className="teacher-learning-welcome">
          <div>
            <span>LEARNER PREVIEW</span>
            <h2>Welcome to Your Learning Space</h2>
            <p>
              Explore available courses, discover new skills and
              start your learning journey.
            </p>
          </div>
          <div className="teacher-learning-welcome-icon">🎓</div>
        </section>

        <section className="teacher-learning-section">
          <div className="teacher-learning-section-heading">
            <div>
              <h2>Available Courses</h2>
              <p>Browse the current demo course catalogue.</p>
            </div>
          </div>

          <input
            className="teacher-learning-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search courses, categories or instructors..."
          />

          <div className="teacher-learning-course-grid">
            {filteredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                onSelect={setSelectedCourse}
                onContinue={openLearning}
              />
            ))}
          </div>

          {filteredCourses.length === 0 && <p>No courses found.</p>}
        </section>

        {selectedCourse && (
          <section className="teacher-learning-detail">
            <button
              className="teacher-learning-back"
              onClick={() => setSelectedCourse(null)}
            >
              ← Back to Courses
            </button>

            <div className="teacher-learning-detail-banner">
              <span>{selectedCourse.icon}</span>
              <div>
                <span className="teacher-learning-category">
                  {selectedCourse.category}
                </span>
                <h2>{selectedCourse.title}</h2>
                <p>Instructor: {selectedCourse.instructor}</p>
              </div>
            </div>

            <div className="teacher-learning-detail-stats">
              <div><strong>{selectedCourse.duration}</strong><span>Duration</span></div>
              <div><strong>{selectedCourse.lessons}</strong><span>Lessons</span></div>
              <div><strong>{selectedCourse.level}</strong><span>Level</span></div>
            </div>

            <div className="teacher-learning-detail-section">
              <h3>About This Course</h3>
              <p>{selectedCourse.description}</p>
            </div>

            <div className="teacher-learning-detail-section">
              <h3>Skills You Will Learn</h3>
              <div className="teacher-learning-skills">
                {selectedCourse.skills.map((skill) => (
                  <span key={skill}>✓ {skill}</span>
                ))}
              </div>
            </div>

            {!selectedCourse.enrolled ? (
              <button
                className="teacher-learning-primary-btn"
                onClick={() => handleEnroll(selectedCourse.id)}
              >
                Enrol in This Course
              </button>
            ) : (
              <button
                className="teacher-learning-primary-btn"
                onClick={() => openLearning(selectedCourse)}
              >
                Continue Learning
              </button>
            )}
          </section>
        )}

        <p className="teacher-learning-demo-note">
          This is a temporary preview using demo data. The existing
          Learner Panel and real course data will be connected after
          your teammate completes that module.
        </p>
      </div>
    )
  }

  // Course Details Page
  if (selectedCourse) {
    return (
      <div className="teacher-dashboard teacher-my-learning-page">
        <header className="dashboard-header">
          <button
            className="teacher-learning-back"
            onClick={() => setSelectedCourse(null)}
          >
            ← Back to My Learning
          </button>
          <h1>{selectedCourse.title}</h1>
          <p>{selectedCourse.description}</p>
        </header>

        <section className="teacher-learning-detail">
          <div className="teacher-learning-detail-banner">
            <span>{selectedCourse.icon}</span>
            <div>
              <span className="teacher-learning-category">
                {selectedCourse.category}
              </span>
              <h2>{selectedCourse.title}</h2>
              <p>Instructor: {selectedCourse.instructor}</p>
            </div>
          </div>

          <div className="teacher-learning-detail-stats">
            <div><strong>{selectedCourse.duration}</strong><span>Duration</span></div>
            <div><strong>{selectedCourse.lessons}</strong><span>Total Lessons</span></div>
            <div><strong>{selectedCourse.level}</strong><span>Level</span></div>
            <div><strong>{selectedCourse.completed}%</strong><span>Completed</span></div>
          </div>

          <div className="teacher-learning-detail-section">
            <h3>About This Course</h3>
            <p>{selectedCourse.description}</p>
          </div>

          <div className="teacher-learning-detail-section">
            <h3>What You Will Learn</h3>
            <div className="teacher-learning-skills">
              {selectedCourse.skills.map((skill) => (
                <span key={skill}>✓ {skill}</span>
              ))}
            </div>
          </div>

          {selectedCourse.enrolled ? (
            <>
              <div className="teacher-learning-detail-section">
                <h3>Your Learning Progress</h3>
                <div className="teacher-learning-progress-track">
                  <div style={{ width: `${selectedCourse.completed}%` }} />
                </div>
                <p>{selectedCourse.completed}% course completed</p>
              </div>

              <button
                className="teacher-learning-primary-btn"
                onClick={() => openLearning(selectedCourse)}
              >
                Continue Learning
              </button>
            </>
          ) : (
            <button
              className="teacher-learning-primary-btn"
              onClick={() => handleEnroll(selectedCourse.id)}
            >
              Enrol in This Course
            </button>
          )}
        </section>
      </div>
    )
  }

  // Main My Learning Page
  return (
    <div className="teacher-dashboard teacher-my-learning-page">
      <header className="dashboard-header">
        <h1>My Learning</h1>
        <p>
          Explore new skills, continue your courses and track your
          personal learning journey.
        </p>
      </header>

      <section className="teacher-learning-welcome">
        <div>
          <span>YOUR PERSONAL LEARNING SPACE</span>
          <h2>Keep Learning. Keep Growing.</h2>
          <p>
            Develop new skills and expand your knowledge alongside
            your teaching journey.
          </p>
        </div>
        <div className="teacher-learning-welcome-icon">🎓</div>
      </section>

      <section className="dashboard-overview teacher-learning-stats">
        <article className="overview-card">
          <div className="overview-icon">📚</div>
          <div><h3>{enrolledCourses.length}</h3><p>Enrolled Courses</p></div>
        </article>
        <article className="overview-card">
          <div className="overview-icon">⏳</div>
          <div><h3>{inProgressCourses.length}</h3><p>In Progress</p></div>
        </article>
        <article className="overview-card">
          <div className="overview-icon">🏆</div>
          <div><h3>{completedCourses.length}</h3><p>Completed Courses</p></div>
        </article>
        <article className="overview-card">
          <div className="overview-icon">📈</div>
          <div><h3>{averageProgress}%</h3><p>Average Progress</p></div>
        </article>
      </section>

      <nav className="teacher-learning-tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? 'active' : ''}
            onClick={() => {
              setActiveTab(tab)
              setSearch('')
              setSelectedCourse(null)
              setSelectedMaterial(null)
            }}
          >
            {tab}
          </button>
        ))}
      </nav>

      {activeTab === 'Overview' && (
        <>
          <section className="teacher-learning-section">
            <div className="teacher-learning-section-heading">
              <div>
                <h2>Continue Learning</h2>
                <p>Pick up where you left off.</p>
              </div>
              <button onClick={() => setActiveTab('My Courses')}>
                View All →
              </button>
            </div>

            <div className="teacher-learning-course-grid">
              {inProgressCourses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  onSelect={setSelectedCourse}
                  onContinue={openLearning}
                />
              ))}
            </div>
            {inProgressCourses.length === 0 && (
              <p>No courses in progress yet.</p>
            )}
          </section>

          <section className="teacher-learning-section">
            <div className="teacher-learning-section-heading">
              <div>
                <h2>Explore New Courses</h2>
                <p>Discover something new to learn.</p>
              </div>
              <button onClick={() => setActiveTab('Explore Courses')}>
                Explore All →
              </button>
            </div>

            <div className="teacher-learning-course-grid">
              {courses.filter((course) => !course.enrolled).slice(0, 2).map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  onSelect={setSelectedCourse}
                />
              ))}
            </div>
          </section>

          <section className="teacher-learning-section">
            <div className="teacher-learning-section-heading">
              <div>
                <h2>Recent Learning Materials</h2>
                <p>Resources from your enrolled courses.</p>
              </div>
              <button onClick={() => setActiveTab('Materials')}>
                View Materials →
              </button>
            </div>
            <MaterialList
              materials={availableMaterials.slice(0, 2)}
              onSelect={setSelectedMaterial}
            />
          </section>
        </>
      )}

      {activeTab === 'My Courses' && (
        <section className="teacher-learning-section">
          <div className="teacher-learning-section-heading">
            <div>
              <h2>My Enrolled Courses</h2>
              <p>All courses you have enrolled in.</p>
            </div>
          </div>

          <div className="teacher-learning-course-grid">
            {enrolledCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                onSelect={setSelectedCourse}
                onContinue={openLearning}
              />
            ))}
          </div>

          {enrolledCourses.length === 0 && (
            <p>You have not enrolled in any courses yet.</p>
          )}
        </section>
      )}

      {activeTab === 'Materials' && (
        <section className="teacher-learning-section">
          <div className="teacher-learning-section-heading">
            <div>
              <h2>My Learning Materials</h2>
              <p>Search and access resources from your enrolled courses.</p>
            </div>
          </div>

          <div className="teacher-learning-material-filters">
            <input
              className="teacher-learning-search"
              value={materialSearch}
              onChange={(event) => setMaterialSearch(event.target.value)}
              placeholder="Search materials by title or type..."
            />

            <select
              className="teacher-learning-search"
              value={materialCourseFilter}
              onChange={(event) => setMaterialCourseFilter(event.target.value)}
            >
              <option value="All Courses">All Courses</option>
              {enrolledCourses.map((course) => (
                <option key={course.id} value={course.title}>
                  {course.title}
                </option>
              ))}
            </select>
          </div>

          <p className="teacher-learning-demo-note">
            Showing {filteredMaterials.length} of {availableMaterials.length} materials.
          </p>

          <MaterialList
            materials={filteredMaterials}
            onSelect={setSelectedMaterial}
          />
        </section>
      )}
    </div>
  )
}

function CourseCard({ course, onSelect, onContinue }) {
  return (
    <article className="teacher-learning-course-card">
      <div className={`teacher-learning-course-banner ${course.color}`}>
        <span>{course.icon}</span>
        <small>{course.category}</small>
      </div>

      <div className="teacher-learning-course-body">
        <div className="teacher-learning-course-meta">
          <span>{course.level}</span>
          <span>{course.duration}</span>
        </div>

        <h3>{course.title}</h3>
        <p className="teacher-learning-instructor">
          👨‍🏫 {course.instructor}
        </p>
        <p>{course.description}</p>

        {course.enrolled && (
          <div className="teacher-learning-card-progress">
            <div>
              <span>Progress</span>
              <strong>{course.completed}%</strong>
            </div>
            <div className="teacher-learning-progress-track">
              <div style={{ width: `${course.completed}%` }} />
            </div>
          </div>
        )}

        <button
          className="teacher-learning-primary-btn"
          onClick={() => {
            if (course.enrolled && onContinue) {
              onContinue(course)
            } else {
              onSelect(course)
            }
          }}
        >
          {course.enrolled ? 'Continue Learning' : 'View Course'}
        </button>
      </div>
    </article>
  )
}

function MaterialList({ materials, onSelect }) {
  if (!materials.length) {
    return <p>No learning materials found.</p>
  }

  return (
    <div className="teacher-learning-material-list">
      {materials.map((material) => (
        <article
          className="teacher-learning-material-card"
          key={material.id}
        >
          <div className="teacher-learning-material-icon">
            {material.icon}
          </div>

          <div>
            <h3>{material.title}</h3>
            <p>{material.course}</p>
            <small>{material.type} · Added {material.date}</small>
          </div>

          <button
            className="teacher-learning-primary-btn"
            onClick={() => onSelect(material)}
          >
            View Material
          </button>
        </article>
      ))}
    </div>
  )
}

export default TeacherMyLearning
