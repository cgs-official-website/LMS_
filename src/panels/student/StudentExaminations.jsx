
import { useEffect, useMemo, useState } from 'react'
import api from '../../services/api'
import './StudentExaminations.css'

function StudentExaminations() {
  const [examinations, setExaminations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  useEffect(() => {
    const fetchExaminations = async () => {
      try {
        setLoading(true)
        const response = await api.get('/student/examinations')
        setExaminations(response.data.examinations || [])
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load examinations.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchExaminations()
  }, [])

  const filteredExaminations = useMemo(() => {
    return examinations.filter((exam) => {
      const searchMatch =
        exam.title.toLowerCase().includes(search.toLowerCase()) ||
        (exam.subject?.name || '').toLowerCase().includes(search.toLowerCase())

      const statusMatch =
        statusFilter === 'ALL' || exam.studentStatus === statusFilter

      return searchMatch && statusMatch
    })
  }, [examinations, search, statusFilter])

  const formatDate = (date) => {
    if (!date) return 'Not scheduled'

    return new Date(date).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  const formatFee = (fee) => {
    const amount = Number(fee || 0)
    return amount === 0 ? 'Free' : `₹${amount.toFixed(2)}`
  }

  const getStatusClass = (status) => {
    return status.toLowerCase().replaceAll('_', '-')
  }

  const counts = {
    total: examinations.length,
    registered: examinations.filter(
      (exam) => exam.studentStatus === 'REGISTERED'
    ).length,
    pending: examinations.filter(
      (exam) => exam.studentStatus === 'NOT_REGISTERED'
    ).length,
    completed: examinations.filter(
      (exam) =>
        exam.studentStatus === 'SUBMITTED' ||
        exam.studentStatus === 'RESULT_PUBLISHED'
    ).length,
  }

  if (loading) {
    return <div className="student-exam-loading">Loading examinations...</div>
  }

  return (
    <div className="student-examinations">
      <div className="student-exam-header">
        <div>
          <h1>Examinations</h1>
          <p>View your upcoming and completed examinations.</p>
        </div>
      </div>

      {error && <div className="student-exam-error">{error}</div>}

      <div className="student-exam-stats">
        <div className="student-exam-stat">
          <span>Total Examinations</span>
          <strong>{counts.total}</strong>
        </div>
        <div className="student-exam-stat">
          <span>Registered</span>
          <strong>{counts.registered}</strong>
        </div>
        <div className="student-exam-stat">
          <span>Registration Pending</span>
          <strong>{counts.pending}</strong>
        </div>
        <div className="student-exam-stat">
          <span>Completed</span>
          <strong>{counts.completed}</strong>
        </div>
      </div>

      <div className="student-exam-toolbar">
        <input
          type="text"
          placeholder="Search by exam or subject..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Examinations</option>
          <option value="NOT_REGISTERED">Not Registered</option>
          <option value="REGISTERED">Registered</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="RESULT_PUBLISHED">Result Published</option>
        </select>
      </div>

      {filteredExaminations.length === 0 ? (
        <div className="student-exam-empty">
          <div className="student-exam-empty-icon">📝</div>
          <h3>No examinations available</h3>
          <p>
            {examinations.length === 0
              ? 'Your institution has not published any examinations yet.'
              : 'No examinations match your search or selected filter.'}
          </p>
        </div>
      ) : (
        <div className="student-exam-grid">
          {filteredExaminations.map((exam) => (
            <div className="student-exam-card" key={exam.id}>
              <div className="student-exam-card-top">
                <span className="student-exam-subject">
                  {exam.subject?.name || 'General Examination'}
                </span>

                <span
                  className={`student-exam-status ${getStatusClass(
                    exam.studentStatus
                  )}`}
                >
                  {exam.studentStatus.replaceAll('_', ' ')}
                </span>
              </div>

              <h3>{exam.title}</h3>
              <p className="student-exam-description">
                {exam.description || 'No description provided.'}
              </p>

              <div className="student-exam-details">
                <div>
                  <span>Duration</span>
                  <strong>{exam.duration} minutes</strong>
                </div>
                <div>
                  <span>Total Marks</span>
                  <strong>{exam.totalMarks}</strong>
                </div>
                <div>
                  <span>Passing Marks</span>
                  <strong>{exam.passingMarks}</strong>
                </div>
                <div>
                  <span>Exam Fee</span>
                  <strong>{formatFee(exam.examFee)}</strong>
                </div>
              </div>

              <div className="student-exam-schedule">
                <div>
                  <span>Start</span>
                  <strong>{formatDate(exam.startTime)}</strong>
                </div>
                <div>
                  <span>End</span>
                  <strong>{formatDate(exam.endTime)}</strong>
                </div>
              </div>

              {exam.registration && (
                <p className="student-exam-registration">
                  Registration: {exam.registration.status.replaceAll('_', ' ')}
                  {' · '}
                  Payment: {exam.registration.paymentStatus.replaceAll('_', ' ')}
                </p>
              )}

              {exam.latestAttempt && (
                <p className="student-exam-attempt">
                  Attempts: {exam.latestAttempt.attemptNumber}
                </p>
              )}

              {exam.result && (
                <div className="student-exam-result">
                  <strong>
                    {Number(exam.result.obtainedMarks)} / {Number(exam.result.totalMarks)}
                  </strong>
                  <span>{Number(exam.result.percentage).toFixed(2)}%</span>
                  <span>{exam.result.isPassed ? 'Passed' : 'Not Passed'}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default StudentExaminations
