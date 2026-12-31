
import { useEffect, useState } from 'react'
import api from '../../services/api'
import './LearnerExaminations.css'

function LearnerExaminations() {
  const [examinations, setExaminations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [selectedExam, setSelectedExam] = useState(null)
  const [selectedResult, setSelectedResult] = useState(null)

  const [registeringId, setRegisteringId] = useState(null)
  const [startingId, setStartingId] = useState(null)

  const [activeExam, setActiveExam] = useState(null)
  const [attemptId, setAttemptId] = useState(null)
  const [answers, setAnswers] = useState({})
  const [savingQuestion, setSavingQuestion] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [remainingSeconds, setRemainingSeconds] = useState(0)

  const token =
    localStorage.getItem('nexoraToken') ||
    localStorage.getItem('token')

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }

  useEffect(() => {
    fetchExaminations()
  }, [])

  useEffect(() => {
    if (!activeExam?.deadline) return

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.floor(
          (new Date(activeExam.deadline).getTime() - Date.now()) / 1000
        )
      )

      setRemainingSeconds(remaining)
    }

    updateTimer()

    const interval = setInterval(updateTimer, 1000)

    return () => clearInterval(interval)
  }, [activeExam])

  const fetchExaminations = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true)

      const response = await api.get(
        '/learner-examinations',
        authConfig
      )

      setExaminations(response.data.examinations || [])
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load examinations.'
      )
    } finally {
      if (showLoader) setLoading(false)
    }
  }

  const getRegistration = (exam) => {
    return exam.registrations?.[0] || null
  }

  const getLatestAttempt = (exam) => {
    return exam.attempts?.[0] || null
  }

  const getExamResult = (exam) => {
    return getLatestAttempt(exam)?.result || null
  }

  const isCompleted = (exam) => {
    const attempt = getLatestAttempt(exam)

    return Boolean(
      attempt?.result ||
      attempt?.status === 'EVALUATED'
    )
  }

  const isAttemptEnded = (exam) => {
    const attempt = getLatestAttempt(exam)

    return Boolean(
      attempt && attempt.status !== 'IN_PROGRESS'
    )
  }

  const getExamStatus = (exam) => {
    if (isCompleted(exam)) return 'Completed'

    if (isAttemptEnded(exam)) return 'Attempt Ended'

    const registration = getRegistration(exam)

    if (registration) {
      return registration.status || 'Registered'
    }

    return exam.status || 'Available'
  }

  const isExamWindowOpen = (exam) => {
    const now = Date.now()

    const start = exam.startTime
      ? new Date(exam.startTime).getTime()
      : null

    const end = exam.endTime
      ? new Date(exam.endTime).getTime()
      : null

    return (
      (start === null || now >= start) &&
      (end === null || now < end)
    )
  }

  const registerForExam = async (exam) => {
    setError('')
    setMessage('')

    if (Number(exam.examFee || 0) > 0) {
      setError(
        'Payment is required for this examination. Paid registration is not available yet.'
      )
      return
    }

    if (exam.status !== 'PUBLISHED') {
      setError('This examination is not available.')
      return
    }

    if (getRegistration(exam)) {
      setMessage('You are already registered.')
      return
    }

    try {
      setRegisteringId(exam.id)

      const response = await api.post(
        `/learner-examinations/${exam.id}/register`,
        {},
        authConfig
      )

      const registration = response.data.registration

      setExaminations(previous =>
        previous.map(item =>
          item.id === exam.id
            ? { ...item, registrations: [registration] }
            : item
        )
      )

      setSelectedExam(previous =>
        previous?.id === exam.id
          ? { ...previous, registrations: [registration] }
          : previous
      )

      setMessage(
        response.data.message ||
        'Examination registration successful!'
      )
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to register for this examination.'
      )
    } finally {
      setRegisteringId(null)
    }
  }

  const startExam = async (exam) => {
    setError('')
    setMessage('')

    if (isCompleted(exam) || isAttemptEnded(exam)) {
      setError('This examination attempt has already ended.')
      return
    }

    if (!getRegistration(exam)) {
      setError('Please register for this examination first.')
      return
    }

    if (!isExamWindowOpen(exam)) {
      setError('This examination is not currently available.')
      return
    }

    try {
      setStartingId(exam.id)

      const response = await api.post(
        `/learner-examinations/${exam.id}/start`,
        {},
        authConfig
      )

      setAttemptId(response.data.attempt.id)

      setActiveExam({
        ...response.data.examination,
        deadline: response.data.deadline
      })

      setAnswers({})
      setSelectedExam(null)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to start examination.'
      )

      await fetchExaminations(false)
    } finally {
      setStartingId(null)
    }
  }

  const saveAnswer = async (question, value, isText = false) => {
    if (!attemptId) return

    setAnswers(previous => ({
      ...previous,
      [question.id]: value
    }))

    setSavingQuestion(question.id)

    try {
      await api.post(
        `/learner-examinations/attempts/${attemptId}/answers`,
        {
          questionId: question.id,
          selectedOption: isText ? undefined : value,
          answerText: isText ? value : undefined
        },
        authConfig
      )
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to save your answer.'
      )
    } finally {
      setSavingQuestion(null)
    }
  }

  const submitExam = async () => {
    if (!attemptId || submitting) return

    const confirmed = window.confirm(
      'Are you sure you want to submit your examination?'
    )

    if (!confirmed) return

    try {
      setSubmitting(true)
      setError('')

      const response = await api.post(
        `/learner-examinations/attempts/${attemptId}/submit`,
        {},
        authConfig
      )

      setSelectedResult({
        title: activeExam.title,
        result: response.data.result,
        certificate: response.data.certificate || null
      })

      setMessage('Examination submitted and evaluated successfully!')

      setActiveExam(null)
      setAttemptId(null)
      setAnswers({})

      await fetchExaminations(false)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to submit examination.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const openResult = (exam) => {
    const attempt = getLatestAttempt(exam)

    if (!attempt?.result) {
      setError('Result is not available yet.')
      return
    }

    setSelectedResult({
      title: exam.title,
      result: attempt.result,
      certificate: attempt.result.certificate || null
    })
  }

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60)
    const remaining = seconds % 60

    return `${String(minutes).padStart(2, '0')}:${String(
      remaining
    ).padStart(2, '0')}`
  }

  const getOptionValue = (option) => {
    if (typeof option === 'object' && option !== null) {
      return String(option.value ?? option.label ?? '')
    }

    return String(option)
  }

  const getOptionLabel = (option) => {
    if (typeof option === 'object' && option !== null) {
      return option.label ?? option.value ?? ''
    }

    return option
  }

  if (loading) {
    return <div className="exams-loading">Loading examinations...</div>
  }

  return (
    <div className="learner-examinations">

      <div className="exams-header">
        <div>
          <h2>My Examinations</h2>
          <p>View and manage your course examinations.</p>
        </div>

        <span className="exams-count">
          {examinations.length} Examinations
        </span>
      </div>

      {error && <div className="exams-error">{error}</div>}
      {message && <div className="exams-success">{message}</div>}

      {examinations.length === 0 ? (
        <div className="exams-empty">
          <h3>No Examinations Available</h3>
          <p>
            Examinations for your enrolled courses will appear here.
          </p>
        </div>
      ) : (
        <div className="exams-grid">
          {examinations.map(exam => {
            const registration = getRegistration(exam)
            const isPaid = Number(exam.examFee || 0) > 0
            const registered = !!registration
            const windowOpen = isExamWindowOpen(exam)
            const completed = isCompleted(exam)
            const ended = isAttemptEnded(exam)

            return (
              <div className="exam-card" key={exam.id}>

                <div className="exam-card-top">
                  <span className="exam-course">
                    {exam.course?.title || 'Course'}
                  </span>

                  <span className="exam-status">
                    {getExamStatus(exam)}
                  </span>
                </div>

                <h3>{exam.title}</h3>

                <p className="exam-description">
                  {exam.description || 'No description available.'}
                </p>

                <div className="exam-details">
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
                    <strong>
                      {isPaid ? `₹${exam.examFee}` : 'Free'}
                    </strong>
                  </div>
                </div>

                <div className="exam-schedule">
                  <p>
                    <strong>Starts:</strong>{' '}
                    {exam.startTime
                      ? new Date(exam.startTime).toLocaleString()
                      : 'Not scheduled'}
                  </p>

                  <p>
                    <strong>Ends:</strong>{' '}
                    {exam.endTime
                      ? new Date(exam.endTime).toLocaleString()
                      : 'Not scheduled'}
                  </p>
                </div>

                <div className="exam-actions">
                  <button
                    className="exam-view-btn"
                    onClick={() => setSelectedExam(exam)}
                  >
                    View Details
                  </button>

                  {completed ? (
                    <button
                      className="exam-register-btn"
                      onClick={() => openResult(exam)}
                    >
                      View Result
                    </button>
                  ) : ended ? (
                    <button
                      className="exam-register-btn"
                      disabled
                    >
                      Attempt Ended
                    </button>
                  ) : !registered ? (
                    <button
                      className="exam-register-btn"
                      disabled={
                        registeringId === exam.id ||
                        isPaid ||
                        exam.status !== 'PUBLISHED'
                      }
                      onClick={() => registerForExam(exam)}
                    >
                      {registeringId === exam.id
                        ? 'Registering...'
                        : isPaid
                          ? 'Payment Required'
                          : 'Register Now'}
                    </button>
                  ) : (
                    <button
                      className="exam-register-btn"
                      disabled={
                        startingId === exam.id ||
                        !windowOpen
                      }
                      onClick={() => startExam(exam)}
                    >
                      {startingId === exam.id
                        ? 'Starting...'
                        : windowOpen
                          ? 'Start Exam'
                          : exam.startTime &&
                            Date.now() < new Date(exam.startTime).getTime()
                            ? 'Starts Later'
                            : 'Exam Ended'}
                    </button>
                  )}
                </div>

              </div>
            )
          })}
        </div>
      )}

      {selectedExam && (
        <div className="exam-modal-overlay">
          <div className="exam-modal">

            <button
              className="exam-modal-close"
              onClick={() => setSelectedExam(null)}
            >
              ×
            </button>

            <span className="exam-course">
              {selectedExam.course?.title || 'Course'}
            </span>

            <h2>{selectedExam.title}</h2>

            <p>
              {selectedExam.description || 'No description available.'}
            </p>

            <div className="exam-modal-details">
              <p>Duration: {selectedExam.duration} minutes</p>
              <p>Total Marks: {selectedExam.totalMarks}</p>
              <p>Passing Marks: {selectedExam.passingMarks}</p>
              <p>Exam Fee: ₹{selectedExam.examFee || 0}</p>
              <p>Status: {getExamStatus(selectedExam)}</p>
            </div>

            {isCompleted(selectedExam) ? (
              <button
                className="exam-register-btn"
                onClick={() => {
                  openResult(selectedExam)
                  setSelectedExam(null)
                }}
              >
                View Result
              </button>
            ) : isAttemptEnded(selectedExam) ? (
              <button className="exam-register-btn" disabled>
                Attempt Ended
              </button>
            ) : !getRegistration(selectedExam) ? (
              <button
                className="exam-register-btn"
                disabled={
                  registeringId === selectedExam.id ||
                  Number(selectedExam.examFee || 0) > 0 ||
                  selectedExam.status !== 'PUBLISHED'
                }
                onClick={() => registerForExam(selectedExam)}
              >
                {registeringId === selectedExam.id
                  ? 'Registering...'
                  : Number(selectedExam.examFee || 0) > 0
                    ? 'Payment Required'
                    : 'Register Now'}
              </button>
            ) : (
              <button
                className="exam-register-btn"
                disabled={
                  startingId === selectedExam.id ||
                  !isExamWindowOpen(selectedExam)
                }
                onClick={() => startExam(selectedExam)}
              >
                {startingId === selectedExam.id
                  ? 'Starting...'
                  : isExamWindowOpen(selectedExam)
                    ? 'Start Exam'
                    : 'Exam Not Open'}
              </button>
            )}

          </div>
        </div>
      )}

      {selectedResult && (
        <div className="exam-modal-overlay">
          <div className="exam-modal">

            <button
              className="exam-modal-close"
              onClick={() => setSelectedResult(null)}
            >
              ×
            </button>

            <h2>Examination Result</h2>
            <h3>{selectedResult.title}</h3>

            <div
              style={{
                padding: '20px',
                marginTop: '16px',
                background: '#F7F1EC',
                borderRadius: '12px',
                textAlign: 'center'
              }}
            >
              <h1 style={{ color: '#493347', margin: '8px 0' }}>
                {Number(selectedResult.result.obtainedMarks)} / {Number(selectedResult.result.totalMarks)}
              </h1>

              <p>Your Score</p>

              <h2
                style={{
                  color: selectedResult.result.isPassed
                    ? '#218838'
                    : '#c0392b'
                }}
              >
                {selectedResult.result.isPassed ? 'PASS' : 'FAIL'}
              </h2>

              <h3>
                {Number(selectedResult.result.percentage).toFixed(2)}%
              </h3>
            </div>

            <div className="exam-modal-details">
              <p>
                <strong>Total Marks:</strong>{' '}
                {Number(selectedResult.result.totalMarks)}
              </p>

              <p>
                <strong>Obtained Marks:</strong>{' '}
                {Number(selectedResult.result.obtainedMarks)}
              </p>

              <p>
                <strong>Passing Marks:</strong>{' '}
                {selectedResult.result.passingMarks ?? '—'}
              </p>

              <p>
                <strong>Correct Answers:</strong>{' '}
                {selectedResult.result.correctAnswers ?? '—'}
              </p>

              <p>
                <strong>Wrong Answers:</strong>{' '}
                {selectedResult.result.wrongAnswers ?? '—'}
              </p>

              <p>
                <strong>Unanswered:</strong>{' '}
                {selectedResult.result.unanswered ?? '—'}
              </p>
            </div>

            {selectedResult.certificate ? (
              <div className="exams-success">
                Certificate generated successfully!
                <p>
                  Certificate No: {selectedResult.certificate.certificateNumber}
                </p>
              </div>
            ) : selectedResult.result.isPassed ? (
              <p>Certificate information is not available.</p>
            ) : (
              <p>Certificate will be available after passing the examination.</p>
            )}

            <button
              className="exam-register-btn"
              onClick={() => setSelectedResult(null)}
            >
              Close Result
            </button>

          </div>
        </div>
      )}

      {activeExam && (
        <div className="exam-modal-overlay">
          <div
            className="exam-modal"
            style={{
              width: 'min(750px, 95%)',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <div className="exam-card-top">
              <h2>{activeExam.title}</h2>

              <strong
                style={{
                  color: remainingSeconds < 60 ? '#c0392b' : '#493347',
                  fontSize: '20px'
                }}
              >
                {formatTime(remainingSeconds)}
              </strong>
            </div>

            <p>
              Answer all questions and submit before the timer ends.
            </p>

            {activeExam.questions?.map((question, index) => (
              <div
                key={question.id}
                style={{
                  padding: '18px',
                  margin: '18px 0',
                  border: '1px solid #D9C8BD',
                  borderRadius: '10px'
                }}
              >
                <h3>
                  {index + 1}. {question.question}
                </h3>

                <p>Marks: {question.marks}</p>

                {['MCQ', 'TRUE_FALSE'].includes(question.questionType) ? (
                  <div>
                    {(Array.isArray(question.options)
                      ? question.options
                      : question.questionType === 'TRUE_FALSE'
                        ? ['True', 'False']
                        : []
                    ).map((option, optionIndex) => {
                      const value = getOptionValue(option)

                      return (
                        <label
                          key={optionIndex}
                          style={{
                            display: 'block',
                            padding: '10px',
                            margin: '8px 0',
                            border: '1px solid #D9C8BD',
                            borderRadius: '7px',
                            cursor: 'pointer'
                          }}
                        >
                          <input
                            type="radio"
                            name={question.id}
                            value={value}
                            checked={answers[question.id] === value}
                            disabled={remainingSeconds <= 0}
                            onChange={() =>
                              saveAnswer(question, value)
                            }
                          />{' '}
                          {getOptionLabel(option)}
                        </label>
                      )
                    })}
                  </div>
                ) : (
                  <textarea
                    rows="4"
                    style={{ width: '100%', padding: '10px' }}
                    value={answers[question.id] || ''}
                    disabled={remainingSeconds <= 0}
                    placeholder="Enter your answer"
                    onChange={event =>
                      setAnswers(previous => ({
                        ...previous,
                        [question.id]: event.target.value
                      }))
                    }
                    onBlur={event =>
                      saveAnswer(question, event.target.value, true)
                    }
                  />
                )}

                {savingQuestion === question.id && (
                  <small>Saving answer...</small>
                )}
              </div>
            ))}

            {remainingSeconds <= 0 && (
              <p className="exams-error">
                Your examination time has expired. Submission is no longer available.
              </p>
            )}

            <button
              className="exam-register-btn"
              disabled={
                submitting ||
                remainingSeconds <= 0 ||
                savingQuestion !== null
              }
              onClick={submitExam}
            >
              {submitting ? 'Submitting...' : 'Submit Examination'}
            </button>
          </div>
        </div>
      )}

    </div>
  )
}

export default LearnerExaminations
