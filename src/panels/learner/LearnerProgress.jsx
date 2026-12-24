
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerProgress.css'

function LearnerProgress() {
  const [progressList, setProgressList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const token = localStorage.getItem('token')

        const config = {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }

        const enrolmentResponse = await api.get(
          '/learner-enrolments',
          config
        )

        const enrolments = enrolmentResponse.data.enrolments || []

        const progressData = await Promise.all(
          enrolments.map(async (enrolment) => {
            try {
              const response = await api.get(
                `/learner-learning/${enrolment.course.id}`,
                config
              )

              return {
                courseId: enrolment.course.id,
                courseTitle: enrolment.course.title,
                ...response.data.progress
              }
            } catch {
              return {
                courseId: enrolment.course.id,
                courseTitle: enrolment.course.title,
                totalLessons: 0,
                completedLessons: 0,
                completionPercentage: 0,
                unavailable: true
              }
            }
          })
        )

        setProgressList(progressData)
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load learning progress.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchProgress()
  }, [])

  const totalCourses = progressList.length

  const completedCourses = progressList.filter(
    item =>
      !item.unavailable &&
      item.totalLessons > 0 &&
      item.completedLessons === item.totalLessons
  ).length

  const overallProgress = totalCourses > 0
    ? Math.round(
        progressList.reduce(
          (total, item) => total + (item.completionPercentage || 0),
          0
        ) / totalCourses
      )
    : 0

  if (loading) {
    return <div className="progress-loading">Loading your progress...</div>
  }

  return (
    <div className="learner-progress">

      <div className="progress-header">
        <div>
          <h2>My Learning Progress</h2>
          <p>Track your learning journey and course completion.</p>
        </div>
      </div>

      {error && (
        <div className="progress-error">{error}</div>
      )}

      {!error && (
        <>
          <div className="progress-summary">

            <div className="progress-summary-card">
              <span>Total Courses</span>
              <h2>{totalCourses}</h2>
            </div>

            <div className="progress-summary-card">
              <span>Completed Courses</span>
              <h2>{completedCourses}</h2>
            </div>

            <div className="progress-summary-card">
              <span>Overall Progress</span>
              <h2>{overallProgress}%</h2>
            </div>

          </div>

          {progressList.length === 0 ? (
            <div className="progress-empty">
              <h3>No Learning Progress Yet</h3>
              <p>
                Enrol in a course to start tracking your learning progress.
              </p>
            </div>
          ) : (
            <div className="progress-course-list">
              <h3>Course-wise Progress</h3>

              {progressList.map(item => (
                <div className="progress-course-card" key={item.courseId}>

                  <div className="progress-course-info">
                    <h4>{item.courseTitle}</h4>

                    {item.unavailable ? (
                      <p>Progress information is currently unavailable.</p>
                    ) : (
                      <p>
                        {item.completedLessons} of {item.totalLessons} lessons completed
                      </p>
                    )}
                  </div>

                  <div className="progress-percentage">
                    {item.unavailable
                      ? '--'
                      : `${item.completionPercentage || 0}%`}
                  </div>

                  <div className="progress-bar">
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: item.unavailable
                          ? '0%'
                          : `${Math.min(
                              100,
                              Math.max(0, Number(item.completionPercentage) || 0)
                            )}%`
                      }}
                    />
                  </div>

                </div>
              ))}
            </div>
          )}
        </>
      )}

    </div>
  )
}

export default LearnerProgress
