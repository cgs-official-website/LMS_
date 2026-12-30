import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import { apiRequest } from '../services/api.js'

const SUGGESTED_QUESTIONS = [
  'What is NEXORA?',
  'How do I register as an individual learner?',
  'How do organisations subscribe to NEXORA?',
  'How do I become an instructor?',
  'What are the subscription plans and their limits?',
  'How do I contact the NEXORA team?',
]

const WELCOME_MESSAGE = {
  role: 'assistant',
  content:
    'Hello! I am NEXORA AI — your guide to the NEXORA learning ecosystem. Ask me about our programmes, subscriptions, instructor onboarding or how to get started. For anything I cannot answer, I will point you to our official contact channels.',
}

const CAREER_CTA = {
  title: 'Discover Your Career Path',
  description:
    'Not sure which career is right for you? Let me understand your interests, skills and goals and help you discover a suitable career direction.',
}

const ASSESSMENT_STEPS = [
  {
    key: 'careerGoal',
    prompt: 'Let\'s discover your career path together — question 1 of 8. What career would you like to pursue? (e.g. software developer, data analyst, UI/UX designer, educator)',
  },
  {
    key: 'goalExpectation',
    prompt: 'Question 2 of 8. What do you hope to achieve in this career? What does success look like for you?',
  },
  {
    key: 'educationLevel',
    prompt: 'Question 3 of 8. What is your current education level? (e.g. school, undergraduate, postgraduate, working professional)',
  },
  {
    key: 'fieldOfStudy',
    prompt: 'Question 4 of 8. What is your field of study or academic background? Share anything relevant you have studied.',
  },
  {
    key: 'skills',
    prompt: 'Question 5 of 8. What skills, subjects or experience do you already have? List them separated by commas, and mention your proficiency (beginner, intermediate or advanced).',
  },
  {
    key: 'interests',
    prompt: 'Question 6 of 8. Which subjects or areas interest you most? List them separated by commas (e.g. technology, healthcare, design, business).',
  },
  {
    key: 'learningStyles',
    prompt: 'Question 7 of 8. How do you prefer to learn? Mention any of: videos, reading, practical projects, guided lessons, self-paced.',
  },
  {
    key: 'timeline',
    prompt: 'Final question — 8 of 8. What timeline are you aiming for, and what are your short-term and long-term goals?',
  },
]

const ARRAY_FIELDS = new Set(['skills', 'interests', 'learningStyles'])
const PROFICIENCY_RE = /\b(beginner|intermediate|advanced)\b/i

function getStoredAuth() {
  try {
    return Boolean(localStorage.getItem('nexora_token') && localStorage.getItem('nexora_user'))
  } catch {
    return false
  }
}

function splitList(value) {
  return String(value || '')
    .split(/[,;]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 20)
}

function buildAssessmentPayload(answers) {
  const payload = {}
  for (const step of ASSESSMENT_STEPS) {
    const raw = answers[step.key]
    if (raw === undefined || raw === '') continue
    if (ARRAY_FIELDS.has(step.key)) {
      payload[step.key] = splitList(raw)
    } else {
      payload[step.key] = String(raw).slice(0, 1500)
    }
  }
  // The skills answer may embed a self-rated proficiency.
  const skillsText = String(answers.skills || '')
  const profMatch = skillsText.match(PROFICIENCY_RE)
  if (profMatch) payload.proficiency = profMatch[1].toLowerCase()
  // Timeline answer doubles as goal context for the analysis.
  if (payload.timeline) {
    payload.shortTermGoals = payload.timeline
    payload.longTermGoals = payload.timeline
  }
  return payload
}

function matchCourses(courses, analysis, careerGoal) {
  if (!Array.isArray(courses) || !courses.length) return []
  const terms = [
    careerGoal,
    analysis?.careerDirection,
    ...(analysis?.skillsRequired || []),
    ...(analysis?.learningTopics || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  const words = terms.split(/[^a-z0-9+#]+/).filter((word) => word.length > 2)
  if (!words.length) return []
  return courses
    .map((course) => {
      const haystack = `${course.title} ${course.description || ''} ${course.category || ''}`.toLowerCase()
      const score = words.reduce((sum, word) => sum + (haystack.includes(word) ? 1 : 0), 0)
      return { course, score }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.course)
}

function AiAssistant() {
  const [open, setOpen] = useState(false)
  const [authenticated, setAuthenticated] = useState(getStoredAuth)
  const [messages, setMessages] = useState([WELCOME_MESSAGE])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [showCta, setShowCta] = useState(true)
  const [assessment, setAssessment] = useState({ active: false, step: 0, answers: {} })
  const scrollRef = useRef(null)

  const assessmentActive = assessment.active

  useEffect(() => {
    function updateAuth() {
      setAuthenticated(getStoredAuth())
    }
    window.addEventListener('nexora-auth-change', updateAuth)
    window.addEventListener('storage', updateAuth)
    return () => {
      window.removeEventListener('nexora-auth-change', updateAuth)
      window.removeEventListener('storage', updateAuth)
    }
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, sending, open, assessment.step])

  function pushAssistant(content, extra = {}) {
    setMessages((current) => [...current, { role: 'assistant', content, ...extra }])
  }

  function pushUser(content, extra = {}) {
    setMessages((current) => [...current, { role: 'user', content, ...extra }])
  }

  function startAssessment() {
    if (!authenticated) return
    setShowCta(false)
    setAssessment({ active: true, step: 0, answers: {} })
    pushAssistant(ASSESSMENT_STEPS[0].prompt, { assessment: true })
  }

  function cancelAssessment() {
    setAssessment({ active: false, step: 0, answers: {} })
    pushAssistant('No problem — I have cancelled the career assessment. You can ask me anything about NEXORA, or start the assessment again whenever you are ready.', { assessment: true })
  }

  function restartAssessment() {
    setAssessment({ active: true, step: 0, answers: {} })
    pushAssistant('Let\'s start fresh. ' + ASSESSMENT_STEPS[0].prompt, { assessment: true })
  }

  function goBack() {
    if (assessment.step <= 0) {
      pushAssistant('We are already at the first question.')
      return
    }
    const step = assessment.step - 1
    setAssessment((current) => ({ ...current, step }))
    pushAssistant(`Going back — ${ASSESSMENT_STEPS[step].prompt}`, { assessment: true })
  }

  async function finishAssessment(answers) {
    pushAssistant('Thank you — I am analysing your answers now...', { assessment: true })
    setSending(true)
    try {
      const data = await apiRequest('/ai/career-discovery/analyze', {
        method: 'POST',
        body: JSON.stringify({ answers: buildAssessmentPayload(answers) }),
      })
      let matchedCourses = []
      try {
        const courseData = await apiRequest('/courses')
        matchedCourses = matchCourses(
          Array.isArray(courseData.courses) ? courseData.courses : [],
          data.analysis,
          answers.careerGoal
        )
      } catch {
        matchedCourses = []
      }
      setMessages((current) => [
        ...current,
        { role: 'assistant', kind: 'careerResult', data: { analysis: data.analysis, courses: matchedCourses, careerGoal: answers.careerGoal } },
      ])
    } catch (error) {
      pushAssistant(`Sorry — the AI analysis could not be completed. ${error.message || 'Please try again in a moment, or contact the NEXORA team.'}`, { assessment: true })
    } finally {
      setSending(false)
      setAssessment({ active: false, step: 0, answers: {} })
    }
  }

  function answerAssessment(text) {
    const step = ASSESSMENT_STEPS[assessment.step]
    if (!step) return
    const answers = { ...assessment.answers, [step.key]: text }
    pushUser(text, { assessment: true })
    const nextStep = assessment.step + 1
    if (nextStep >= ASSESSMENT_STEPS.length) {
      setAssessment({ active: true, step: nextStep, answers })
      finishAssessment(answers)
      return
    }
    setAssessment({ active: true, step: nextStep, answers })
    pushAssistant(ASSESSMENT_STEPS[nextStep].prompt, { assessment: true })
  }

  async function sendMessage(text) {
    const content = (text ?? input).trim()
    if (!content || sending) return
    if (!authenticated) return

    if (assessmentActive) {
      const lower = content.toLowerCase()
      if (lower === 'cancel' || lower === 'stop' || lower === 'nevermind' || lower === 'never mind') {
        pushUser(content)
        cancelAssessment()
        return
      }
      if (lower === 'restart' || lower === 'start over') {
        pushUser(content)
        restartAssessment()
        return
      }
      if (lower === 'back' || lower === 'go back' || lower === 'previous') {
        pushUser(content)
        goBack()
        return
      }
      answerAssessment(content)
      return
    }

    pushUser(content)
    setInput('')
    setSending(true)

    try {
      const history = messages
        .filter((item) => !item.assessment && item.kind !== 'careerResult' && typeof item.content === 'string')
        .slice(-10)
        .map((item) => ({ role: item.role, content: item.content }))
      const data = await apiRequest('/ai/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({ message: content, history }),
      })
      pushAssistant(data.reply)
    } catch (error) {
      pushAssistant(`Sorry — I could not answer right now. ${error.message || 'Please try again in a moment.'}`)
    } finally {
      setSending(false)
    }
  }

  function askSuggested(question) {
    if (!authenticated) return
    sendMessage(question)
  }

  return (
    <div className={`ai-assistant${open ? ' ai-assistant--open' : ''}`}>
      {open && (
        <section
          className="ai-assistant__panel"
          role="dialog"
          aria-modal="false"
          aria-label="NEXORA AI assistant"
        >
          <header className="ai-assistant__header">
            <div className="ai-assistant__identity">
              <span className="ai-assistant__avatar" aria-hidden="true">
                <Icon name="spark" size={18} />
              </span>
              <div>
                <strong>NEXORA AI</strong>
                <span>Your learning guide</span>
              </div>
            </div>
            <button
              type="button"
              className="ai-assistant__close"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
            >
              <Icon name="close" size={18} />
            </button>
          </header>

          <div className="ai-assistant__messages" ref={scrollRef} aria-live="polite">
            {showCta && authenticated && !assessmentActive && (
              <div className="ai-assistant__career-cta">
                <div className="ai-assistant__career-cta-icon" aria-hidden="true">
                  <Icon name="compass" size={22} />
                </div>
                <div className="ai-assistant__career-cta-body">
                  <strong>{CAREER_CTA.title}</strong>
                  <p>{CAREER_CTA.description}</p>
                  <button type="button" className="ai-assistant__career-cta-button" onClick={startAssessment}>
                    Start Career Discovery <Icon name="arrow" size={15} />
                  </button>
                </div>
                <button
                  type="button"
                  className="ai-assistant__career-cta-dismiss"
                  onClick={() => setShowCta(false)}
                  aria-label="Dismiss career discovery suggestion"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}

            {messages.map((item, index) =>
              item.kind === 'careerResult' ? (
                <CareerResultCard key={index} data={item.data} />
              ) : (
                <div
                  key={index}
                  className={`ai-assistant__bubble ai-assistant__bubble--${item.role}${item.error ? ' ai-assistant__bubble--error' : ''}`}
                >
                  {item.content}
                </div>
              )
            )}
            {sending && (
              <div className="ai-assistant__bubble ai-assistant__bubble--assistant ai-assistant__bubble--typing" aria-label="NEXORA AI is typing">
                <span /><span /><span />
              </div>
            )}
          </div>

          {!authenticated ? (
            <div className="ai-assistant__auth">
              <p>
                <Icon name="spark" size={16} /> Sign in to chat with NEXORA AI.
                Your questions are answered using verified NEXORA information.
              </p>
              <div className="ai-assistant__auth-actions">
                <Link className="button button--small" to="/login" onClick={() => setOpen(false)}>
                  Log in <Icon name="arrow" size={15} />
                </Link>
                <Link className="button button--ghost button--small" to="/register" onClick={() => setOpen(false)}>
                  Create account
                </Link>
              </div>
            </div>
          ) : (
            <>
              {assessmentActive && (
                <div className="ai-assistant__career-bar">
                  <span className="ai-assistant__career-bar-label">
                    Career Discovery · Question {Math.min(assessment.step + 1, ASSESSMENT_STEPS.length)} of {ASSESSMENT_STEPS.length}
                  </span>
                  <span className="ai-assistant__career-bar-actions">
                    <button type="button" onClick={goBack} disabled={assessment.step === 0 || sending}>Back</button>
                    <button type="button" onClick={restartAssessment} disabled={sending}>Restart</button>
                    <button type="button" onClick={cancelAssessment} disabled={sending}>Cancel</button>
                  </span>
                </div>
              )}

              {!assessmentActive && messages.length <= 2 && (
                <div className="ai-assistant__suggestions">
                  {SUGGESTED_QUESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      className="ai-assistant__suggestion"
                      onClick={() => askSuggested(question)}
                      disabled={sending}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              )}

              <form
                className="ai-assistant__composer"
                onSubmit={(event) => {
                  event.preventDefault()
                  sendMessage()
                }}
              >
                <input
                  type="text"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={assessmentActive ? 'Type your answer...' : 'Ask about NEXORA...'}
                  maxLength={1000}
                  aria-label={assessmentActive ? 'Answer the career assessment question' : 'Message NEXORA AI'}
                  disabled={sending}
                />
                <button
                  type="submit"
                  className="ai-assistant__send"
                  disabled={sending || !input.trim()}
                  aria-label="Send message"
                >
                  <Icon name="arrow" size={17} />
                </button>
              </form>
              {assessmentActive && (
                <p className="ai-assistant__career-hint">
                  Tip: type "back" to revisit a question, "restart" to begin again, or "cancel" to exit.
                </p>
              )}
            </>
          )}
        </section>
      )}

      <button
        type="button"
        className="ai-assistant__launcher"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? 'Close NEXORA AI assistant' : 'Open NEXORA AI assistant'}
      >
        {open ? <Icon name="close" size={24} /> : <Icon name="spark" size={24} />}
        {!open && <span className="ai-assistant__pulse" aria-hidden="true" />}
      </button>
    </div>
  )
}

function CareerResultCard({ data }) {
  const { analysis, courses = [], careerGoal } = data || {}
  if (!analysis) return null
  const stages = Array.isArray(analysis.learningStages) ? analysis.learningStages : []

  return (
    <div className="ai-career-result">
      <div className="ai-career-result__head">
        <span className="ai-career-result__eyebrow"><Icon name="compass" size={14} /> NEXORA AI · YOUR ROADMAP</span>
        <h4>{analysis.careerDirection || 'Your personalised roadmap'}</h4>
        {careerGoal && <p className="ai-career-result__goal">Goal: {careerGoal}</p>}
      </div>

      {analysis.summary && <p className="ai-career-result__summary">{analysis.summary}</p>}
      {analysis.disclaimer && <p className="ai-career-result__disclaimer">{analysis.disclaimer}</p>}

      <div className="ai-career-result__grid">
        <ResultList title="Skills you will need" items={analysis.skillsRequired} />
        <ResultList title="Your strengths" items={analysis.strengths} />
        <ResultList title="Skill gaps to work on" items={analysis.skillGaps} />
        <ResultList title="Recommended projects" items={analysis.recommendedProjects} />
        <ResultList title="Topics to study" items={analysis.learningTopics} />
        <ResultList title="Suggested next steps" items={analysis.nextSteps} />
      </div>

      {stages.length > 0 && (
        <div className="ai-career-result__stages">
          {stages.map((stage, index) => (
            <div className="ai-career-stage" key={index}>
              <span className="ai-career-stage__badge">{stage.stage || `Stage ${index + 1}`}</span>
              {stage.focus && <strong>{stage.focus}</strong>}
              {Array.isArray(stage.topics) && stage.topics.length > 0 && (
                <ul>{stage.topics.map((topic, i) => <li key={i}>{topic}</li>)}</ul>
              )}
              {Array.isArray(stage.projects) && stage.projects.length > 0 && (
                <p className="ai-career-stage__projects">Projects: {stage.projects.join(' · ')}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="ai-career-result__courses">
        <strong>Matching NEXORA courses</strong>
        {courses.length > 0 ? (
          <div className="ai-career-result__course-list">
            {courses.map((course) => (
              <Link key={course.id} className="ai-career-course" to={`/courses/${course.id}`}>
                <span className="ai-career-course__title">{course.title}</span>
                <span className="ai-career-course__meta">
                  {course.instructor?.name ? `by ${course.instructor.name}` : 'NEXORA course'}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="ai-career-result__empty">
            No matching NEXORA courses are available yet. Your personalised learning roadmap is ready, and matching courses will appear here as our catalogue grows.
          </p>
        )}
        <p className="ai-career-result__note">Recommendations above are AI-generated learning guidance, not NEXORA courses.</p>
      </div>
    </div>
  )
}

function ResultList({ title, items }) {
  if (!Array.isArray(items) || !items.length) return null
  return (
    <div className="ai-career-result__block">
      <h5>{title}</h5>
      <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
    </div>
  )
}

export default AiAssistant
