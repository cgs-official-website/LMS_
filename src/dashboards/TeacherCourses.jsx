
import { useEffect, useMemo, useState } from 'react'

const sampleAvailableCourses = [
  {
    id: 1,
    title: 'Introduction to Programming',
    category: 'Computer Science',
    level: 'Beginner',
    description: 'Learn programming fundamentals and problem-solving.',
  },
  {
    id: 2,
    title: 'Web Development Fundamentals',
    category: 'Web Development',
    level: 'Beginner',
    description: 'Understand HTML, CSS and JavaScript fundamentals.',
  },
  {
    id: 3,
    title: 'Database Management',
    category: 'Computer Science',
    level: 'Intermediate',
    description: 'Learn database concepts and SQL basics.',
  },
]

const classOptions = [
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
]

const emptyForm = {
  title: '',
  category: '',
  level: 'Beginner',
  description: '',
}

const emptyAssignmentForm = {
  className: '',
  section: '',
  academicYear: '',
  subject: '',
  startDate: '',
  endDate: '',
  instructions: '',
}

function getTeacherDetails() {
  try {
    return JSON.parse(localStorage.getItem('nexora_user') || '{}')
  } catch {
    return {}
  }
}

function getTeacherStorageSuffix() {
  const user = getTeacherDetails()
  return user.id || user.email || 'default'
}

function getOrganisationCourseKey() {
  const user = getTeacherDetails()

  const organisationId =
    user.organizationId ||
    user.organisationId ||
    user.orgId ||
    user.organization?.id ||
    user.organisation?.id ||
    'default'

  return `nexora_org_available_courses_${organisationId}`
}

function getTeacherCreatedKey() {
  return `nexora_teacher_created_courses_${getTeacherStorageSuffix()}`
}

function getTeacherAssignmentsKey() {
  return `nexora_teacher_course_assignments_${getTeacherStorageSuffix()}`
}

function loadOrganisationCourses() {
  try {
    const saved = localStorage.getItem(getOrganisationCourseKey())

    if (saved !== null) {
      const parsed = JSON.parse(saved)
      return Array.isArray(parsed) ? parsed : []
    }

    const oldCourses = localStorage.getItem(
      `nexora_teacher_demo_courses_${getTeacherStorageSuffix()}`
    )

    if (oldCourses !== null) {
      const parsed = JSON.parse(oldCourses)
      return Array.isArray(parsed) ? parsed : []
    }
  } catch (error) {
    console.error('Unable to load organisation courses:', error)
  }

  return sampleAvailableCourses
}

function loadTeacherCreatedCourses() {
  try {
    const saved = localStorage.getItem(getTeacherCreatedKey())
    const parsed = saved ? JSON.parse(saved) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function loadCourseAssignments() {
  try {
    const saved = localStorage.getItem(getTeacherAssignmentsKey())
    const parsed = saved ? JSON.parse(saved) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function TeacherCourses() {
  const [organisationCourses] = useState(loadOrganisationCourses)

  const [teacherCourses, setTeacherCourses] = useState(
    loadTeacherCreatedCourses
  )

  const [assignments, setAssignments] = useState(
    loadCourseAssignments
  )

  const [activeTab, setActiveTab] = useState('available')
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('All')

  const [selectedCourse, setSelectedCourse] = useState(null)
  const [assignmentCourse, setAssignmentCourse] = useState(null)

  const [assignmentForm, setAssignmentForm] = useState(
    emptyAssignmentForm
  )

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [formData, setFormData] = useState(emptyForm)

  const availableCourses = useMemo(
    () => [...organisationCourses, ...teacherCourses],
    [organisationCourses, teacherCourses]
  )

  const myCourses = useMemo(() => {
    return assignments
      .map((assignment) => {
        const course = availableCourses.find(
          (item) => String(item.id) === String(assignment.courseId)
        )

        return course
          ? {
              ...course,
              ...assignment,
              assignedClass: assignment.className,
            }
          : null
      })
      .filter(Boolean)
  }, [assignments, availableCourses])

  useEffect(() => {
    try {
      localStorage.setItem(
        getTeacherCreatedKey(),
        JSON.stringify(teacherCourses)
      )
    } catch (error) {
      console.error('Unable to save teacher courses:', error)
    }
  }, [teacherCourses])

  useEffect(() => {
    try {
      localStorage.setItem(
        getTeacherAssignmentsKey(),
        JSON.stringify(assignments)
      )
    } catch (error) {
      console.error('Unable to save course assignments:', error)
    }
  }, [assignments])

  const displayedCourses = (
    activeTab === 'available' ? availableCourses : myCourses
  ).filter((course) => {
    const matchesSearch =
      `${course.title} ${course.category} ${course.description || ''} ${course.level || ''}`
        .toLowerCase()
        .includes(search.toLowerCase())

    const matchesClass =
      activeTab === 'available' ||
      classFilter === 'All' ||
      course.assignedClass === classFilter

    return matchesSearch && matchesClass
  })

  const openAssignmentPage = (course) => {
    setAssignmentCourse(course)
    setAssignmentForm(emptyAssignmentForm)
  }

  const handleAssignmentChange = (event) => {
    const { name, value } = event.target

    setAssignmentForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const submitAssignment = (event) => {
    event.preventDefault()

    if (
      !assignmentCourse ||
      !assignmentForm.className ||
      !assignmentForm.section.trim() ||
      !assignmentForm.academicYear.trim() ||
      !assignmentForm.subject.trim() ||
      !assignmentForm.startDate ||
      !assignmentForm.endDate
    ) {
      alert('Please complete all required assignment details.')
      return
    }

    if (assignmentForm.endDate < assignmentForm.startDate) {
      alert('End Date cannot be earlier than Start Date.')
      return
    }

    const duplicate = assignments.some(
      (item) =>
        String(item.courseId) === String(assignmentCourse.id) &&
        item.className === assignmentForm.className &&
        item.section.toLowerCase() ===
          assignmentForm.section.trim().toLowerCase() &&
        item.academicYear === assignmentForm.academicYear
    )

    if (duplicate) {
      alert('This course is already assigned to this class, section and academic year.')
      return
    }

    const newAssignment = {
      id: `assignment-${Date.now()}`,
      courseId: assignmentCourse.id,
      className: assignmentForm.className,
      section: assignmentForm.section.trim(),
      academicYear: assignmentForm.academicYear.trim(),
      subject: assignmentForm.subject.trim(),
      startDate: assignmentForm.startDate,
      endDate: assignmentForm.endDate,
      instructions: assignmentForm.instructions.trim(),
      assignedAt: new Date().toISOString(),
    }

    setAssignments((previous) => [...previous, newAssignment])

    setAssignmentCourse(null)
    setAssignmentForm(emptyAssignmentForm)
    setActiveTab('selected')
    setClassFilter('All')
    setSearch('')
  }

  const removeAssignment = (assignmentId) => {
    if (!window.confirm('Are you sure you want to remove this assignment?')) {
      return
    }

    setAssignments((previous) =>
      previous.filter((item) => item.id !== assignmentId)
    )
  }

  const createCourse = (event) => {
    event.preventDefault()

    if (!formData.title.trim() || !formData.category.trim()) {
      alert('Please enter the course title and category.')
      return
    }

    const newCourse = {
      id: `teacher-${Date.now()}`,
      title: formData.title.trim(),
      category: formData.category.trim(),
      level: formData.level,
      description: formData.description.trim(),
      createdBy: 'TEACHER',
    }

    setTeacherCourses((previous) => [...previous, newCourse])
    setFormData(emptyForm)
    setShowCreateForm(false)
    setActiveTab('available')
    setSearch('')
  }

  // Separate course assignment details page
  if (assignmentCourse) {
    return (
      <div className="teacher-dashboard teacher-courses-page">
        <button
          type="button"
          className="teacher-course-view-btn"
          onClick={() => setAssignmentCourse(null)}
        >
          Back to Available Courses
        </button>

        <header className="dashboard-header">
          <h1>Assign Course to Class</h1>
          <p>Complete the details below to assign this course.</p>
        </header>

        <section className="dashboard-card">
          <h3>Selected Course</h3>
          <h2>{assignmentCourse.title}</h2>
          <p>{assignmentCourse.category}</p>
          <p>{assignmentCourse.description}</p>
        </section>

        <form
          className="dashboard-card"
          onSubmit={submitAssignment}
          style={{ marginTop: '20px' }}
        >
          <h2>Class Assignment Details</h2>

          <div className="teacher-form-grid">
            <div>
              <label>Class *</label>
              <select
                name="className"
                value={assignmentForm.className}
                onChange={handleAssignmentChange}
                required
              >
                <option value="">Select Class</option>
                {classOptions.map((className) => (
                  <option key={className} value={className}>
                    {className}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Section *</label>
              <input
                type="text"
                name="section"
                value={assignmentForm.section}
                onChange={handleAssignmentChange}
                placeholder="Example: A"
                required
              />
            </div>

            <div>
              <label>Academic Year *</label>
              <input
                type="text"
                name="academicYear"
                value={assignmentForm.academicYear}
                onChange={handleAssignmentChange}
                placeholder="Example: 2026-2027"
                required
              />
            </div>

            <div>
              <label>Subject *</label>
              <input
                type="text"
                name="subject"
                value={assignmentForm.subject}
                onChange={handleAssignmentChange}
                placeholder="Enter subject"
                required
              />
            </div>

            <div>
              <label>Start Date *</label>
              <input
                type="date"
                name="startDate"
                value={assignmentForm.startDate}
                onChange={handleAssignmentChange}
                required
              />
            </div>

            <div>
              <label>End Date *</label>
              <input
                type="date"
                name="endDate"
                value={assignmentForm.endDate}
                onChange={handleAssignmentChange}
                min={assignmentForm.startDate || undefined}
                required
              />
            </div>

            <div>
              <label>Additional Instructions</label>
              <textarea
                name="instructions"
                value={assignmentForm.instructions}
                onChange={handleAssignmentChange}
                placeholder="Enter any additional instructions"
                rows="4"
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              gap: '12px',
              flexWrap: 'wrap',
              marginTop: '20px',
            }}
          >
            <button
              type="submit"
              className="teacher-course-select-btn"
            >
              Submit Assignment
            </button>

            <button
              type="button"
              className="teacher-course-view-btn"
              onClick={() => setAssignmentCourse(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    )
  }

  // Course details page
  if (selectedCourse) {
    const courseAssignments = assignments.filter(
      (item) => String(item.courseId) === String(selectedCourse.id)
    )

    return (
      <div className="teacher-dashboard teacher-courses-page">
        <button
          type="button"
          className="teacher-course-view-btn"
          onClick={() => setSelectedCourse(null)}
        >
          Back
        </button>

        <header className="dashboard-header">
          <h1>{selectedCourse.title}</h1>
          <p>{selectedCourse.category}</p>
        </header>

        <section className="dashboard-card">
          <h3>Course Details</h3>
          <p>{selectedCourse.description}</p>
          <p>Course Level: {selectedCourse.level}</p>

          <h3>Assigned Classes</h3>

          {courseAssignments.length > 0 ? (
            courseAssignments.map((assignment) => (
              <p key={assignment.id}>
                {assignment.className} - Section {assignment.section}
                {' '}({assignment.academicYear})
              </p>
            ))
          ) : (
            <p>This course has not been assigned to any class yet.</p>
          )}
        </section>
      </div>
    )
  }

  return (
    <div className="teacher-dashboard teacher-courses-page">
      <header className="dashboard-header">
        <h1>My Courses</h1>
        <p>
          Explore available courses, assign them to your classes,
          and create your own courses.
        </p>
      </header>

      <section className="dashboard-overview">
        <div className="dashboard-card">
          <h3>{availableCourses.length}</h3>
          <p>Available Courses</p>
        </div>

        <div className="dashboard-card">
          <h3>{myCourses.length}</h3>
          <p>Class Assignments</p>
        </div>

        <div className="dashboard-card">
          <h3>{teacherCourses.length}</h3>
          <p>Teacher Created Courses</p>
        </div>
      </section>

      <section className="teacher-courses-section">
        <div
          className="teacher-courses-toolbar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <h2>
            {activeTab === 'available'
              ? 'Available Courses'
              : 'My Selected Courses'}
          </h2>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <input
              type="search"
              placeholder="Search courses..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <button
              type="button"
              className="teacher-course-select-btn"
              onClick={() => {
                setShowCreateForm((previous) => !previous)
                setFormData(emptyForm)
              }}
            >
              {showCreateForm ? 'Cancel' : '+ Create Course'}
            </button>
          </div>
        </div>

        {showCreateForm && (
          <form
            className="dashboard-card"
            onSubmit={createCourse}
            style={{ marginBottom: '20px' }}
          >
            <h3>Create New Course</h3>

            <div className="teacher-form-grid">
              <div>
                <label>Course Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      title: event.target.value,
                    })
                  }
                  placeholder="Enter course title"
                  required
                />
              </div>

              <div>
                <label>Category *</label>
                <input
                  type="text"
                  value={formData.category}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      category: event.target.value,
                    })
                  }
                  placeholder="Enter category"
                  required
                />
              </div>

              <div>
                <label>Course Level</label>
                <select
                  value={formData.level}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      level: event.target.value,
                    })
                  }
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label>Description</label>
                <textarea
                  value={formData.description}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      description: event.target.value,
                    })
                  }
                  placeholder="Enter course description"
                  rows="3"
                />
              </div>
            </div>

            <button
              type="submit"
              className="teacher-course-select-btn"
            >
              Save Course
            </button>
          </form>
        )}

        <div className="teacher-course-tabs">
          <button
            type="button"
            className={`teacher-course-tab-btn ${
              activeTab === 'available' ? 'active' : ''
            }`}
            onClick={() => {
              setActiveTab('available')
              setSearch('')
              setClassFilter('All')
            }}
          >
            Available Courses
            <span>{availableCourses.length}</span>
          </button>

          <button
            type="button"
            className={`teacher-course-tab-btn ${
              activeTab === 'selected' ? 'active' : ''
            }`}
            onClick={() => {
              setActiveTab('selected')
              setSearch('')
              setClassFilter('All')
            }}
          >
            My Selected Courses
            <span>{myCourses.length}</span>
          </button>
        </div>

        {activeTab === 'selected' && (
          <div style={{ margin: '15px 0' }}>
            <label htmlFor="course-class-filter">
              Filter by Class
            </label>

            <select
              id="course-class-filter"
              value={classFilter}
              onChange={(event) => setClassFilter(event.target.value)}
            >
              <option value="All">All Classes</option>
              {classOptions.map((className) => (
                <option key={className} value={className}>
                  {className}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="teacher-course-list">
          {displayedCourses.length > 0 ? (
            displayedCourses.map((course) => {
              const isAssigned = activeTab === 'selected'

              return (
                <article
                  className="teacher-course-card"
                  key={isAssigned ? course.id : course.id}
                >
                  <div>
                    <span className="teacher-course-category">
                      {course.category || 'General'}
                    </span>

                    <h3>{course.title}</h3>

                    <p>
                      {course.description ||
                        'Course description will be available soon.'}
                    </p>

                    {course.level && <p>Level: {course.level}</p>}

                    {course.createdBy === 'TEACHER' && (
                      <p>Created by: Teacher</p>
                    )}

                    {isAssigned && (
                      <>
                        <p>
                          <strong>Assigned Class:</strong>{' '}
                          {course.assignedClass}
                        </p>
                        <p>
                          <strong>Section:</strong> {course.section}
                        </p>
                        <p>
                          <strong>Academic Year:</strong>{' '}
                          {course.academicYear}
                        </p>
                        <p>
                          <strong>Subject:</strong> {course.subject}
                        </p>
                        <p>
                          <strong>Duration:</strong>{' '}
                          {course.startDate} to {course.endDate}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="teacher-course-card-actions">
                    <button
                      type="button"
                      className="teacher-course-view-btn"
                      onClick={() => setSelectedCourse(course)}
                    >
                      View Course
                    </button>

                    {isAssigned ? (
                      <button
                        type="button"
                        className="teacher-course-remove-btn"
                        onClick={() => removeAssignment(course.id)}
                      >
                        Remove Assignment
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="teacher-course-select-btn"
                        onClick={() => openAssignmentPage(course)}
                      >
                        Assign to Class
                      </button>
                    )}
                  </div>
                </article>
              )
            })
          ) : (
            <div className="dashboard-card teacher-course-empty">
              <h3>
                {search
                  ? 'No matching courses found.'
                  : activeTab === 'selected'
                    ? 'No courses assigned yet.'
                    : 'No available courses.'}
              </h3>

              <p>
                {activeTab === 'selected'
                  ? 'Assign a course to a class from Available Courses.'
                  : 'Check your organisation course access or create a new course.'}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default TeacherCourses
