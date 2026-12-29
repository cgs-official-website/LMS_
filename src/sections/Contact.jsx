import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { apiRequest } from '../services/api.js'

const CONTACT_EMAIL = '25pcs145@gmail.com'
const WHATSAPP_NUMBER = '918012105871'
const WHATSAPP_BASE = `https://wa.me/${WHATSAPP_NUMBER}`

const ENQUIRIES = [
  {
    key: 'courses',
    icon: 'book',
    label: 'Explore Courses',
    description: 'I want to learn new skills and explore courses on NEXORA.',
    whatsappMessage: 'Hello NEXORA Team! I am interested in exploring courses on NEXORA. I would like to know more about the available courses, learning opportunities and registration process.',
    emailSubject: 'NEXORA – Course Enquiry',
    emailBody: 'Hello NEXORA Team,\n\nI am interested in exploring courses on NEXORA. I would like to know more about the available courses, learning opportunities and registration process.\n\nThank you.',
  },
  {
    key: 'instructor',
    icon: 'graduation',
    label: 'Become an Instructor',
    description: 'I want to teach, share my expertise and publish courses on NEXORA.',
    whatsappMessage: 'Hello NEXORA Team! I am interested in becoming an instructor on NEXORA. I would like to know more about the instructor application process, course publishing requirements and onboarding.',
    emailSubject: 'NEXORA – Instructor Application Enquiry',
    emailBody: 'Hello NEXORA Team,\n\nI am interested in becoming an instructor on NEXORA. I would like to know more about the instructor application process, course publishing requirements and onboarding.\n\nThank you.',
  },
  {
    key: 'organisation',
    icon: 'building',
    label: 'Organisation / Institution',
    description: 'I represent an educational institution and want to explore NEXORA for our organisation.',
    whatsappMessage: "Hello NEXORA Team! I represent an educational institution and am interested in NEXORA's institutional LMS solutions. I would like to know more about organisation registration, subscription plans, features and onboarding.",
    emailSubject: 'NEXORA – Institutional Enquiry',
    emailBody: "Hello NEXORA Team,\n\nI represent an educational institution and am interested in NEXORA's institutional LMS solutions. I would like to know more about organisation registration, subscription plans, features and onboarding.\n\nThank you.",
  },
]

function buildMailto(enquiry) {
  const params = new URLSearchParams({ subject: enquiry.emailSubject, body: enquiry.emailBody })
  return `mailto:${CONTACT_EMAIL}?${params.toString()}`
}

function ContactChannelModal({ channel, enquiry, onSelect, onClose, onContinue }) {
  if (!channel) return null
  const selected = ENQUIRIES.find((item) => item.key === enquiry)
  return (
    <div className="contact-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="contact-modal" role="dialog" aria-modal="true" aria-labelledby="contact-modal-title">
        <button type="button" className="contact-modal__close" aria-label="Close" onClick={onClose}><Icon name="close" size={18} /></button>
        <span className="eyebrow">{channel === 'whatsapp' ? 'WhatsApp' : 'Email'}</span>
        <h3 id="contact-modal-title">How can we help you?</h3>
        <p className="contact-modal__intro">Please select what you are interested in so our team can assist you better.</p>
        <div className="contact-modal__options" role="radiogroup" aria-label="What are you interested in?">
          {ENQUIRIES.map((item) => (
            <button
              type="button"
              key={item.key}
              role="radio"
              aria-checked={enquiry === item.key}
              className={`contact-modal__option${enquiry === item.key ? ' contact-modal__option--selected' : ''}`}
              onClick={() => onSelect(item.key)}
            >
              <span className="contact-modal__option-icon"><Icon name={item.icon} size={20} /></span>
              <span className="contact-modal__option-text">
                <strong>{item.label}</strong>
                <small>{item.description}</small>
              </span>
              {enquiry === item.key && <Icon name="check" size={17} className="contact-modal__option-check" />}
            </button>
          ))}
        </div>
        <div className="contact-modal__actions">
          <button type="button" className="button contact-modal__continue" disabled={!selected} onClick={() => onContinue(selected)}>
            Continue <Icon name="arrow" size={16} />
          </button>
          <button type="button" className="text-link" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  )
}

function EmailFallback({ enquiry, onClose }) {
  const [copied, setCopied] = useState('')

  async function copy(value, key) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(key)
      setTimeout(() => setCopied(''), 2000)
    } catch {
      setCopied('')
    }
  }

  if (!enquiry) return null
  return (
    <div className="contact-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="contact-modal contact-modal--fallback" role="dialog" aria-modal="true" aria-labelledby="contact-fallback-title">
        <button type="button" className="contact-modal__close" aria-label="Close" onClick={onClose}><Icon name="close" size={18} /></button>
        <span className="eyebrow">Email</span>
        <h3 id="contact-fallback-title">Send us your enquiry by email</h3>
        <p className="contact-modal__intro">
          If your email app did not open automatically, compose a message manually:
        </p>
        <dl className="contact-fallback__details">
          <div><dt>To</dt><dd>{CONTACT_EMAIL}</dd></div>
          <div><dt>Subject</dt><dd>{enquiry.emailSubject}</dd></div>
          <div><dt>Message</dt><dd className="contact-fallback__body">{enquiry.emailBody}</dd></div>
        </dl>
        <p className="contact-fallback__note">A mailto link only opens a draft — please send the message from your email app.</p>
        <div className="contact-modal__actions">
          <button type="button" className="button button--small" onClick={() => copy(CONTACT_EMAIL, 'email')}>
            {copied === 'email' ? 'Copied!' : 'Copy Email Address'}
          </button>
          <button type="button" className="button button--small button--outline" onClick={() => copy(`${enquiry.emailSubject}\n\n${enquiry.emailBody}`, 'message')}>
            {copied === 'message' ? 'Copied!' : 'Copy Enquiry Message'}
          </button>
          <button type="button" className="text-link" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

function Contact() {
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [ticketNumber, setTicketNumber] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [channel, setChannel] = useState(null) // 'whatsapp' | 'email' | null
  const [enquiry, setEnquiry] = useState(null)
  const [emailDraft, setEmailDraft] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)

    setStatus('sending')
    setErrorMessage('')

    try {
      const result = await apiRequest('/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: data.get('name'),
          email: data.get('email'),
          interest: data.get('interest'),
          message: data.get('message'),
        }),
      })
      setTicketNumber(result.enquiry?.ticketNumber || '')
      setStatus('sent')
      form.reset()
    } catch (error) {
      setErrorMessage(error.message || 'Unable to send your enquiry right now.')
      setStatus('error')
    }
  }

  function openChannel(nextChannel) {
    setChannel(nextChannel)
    setEnquiry(null)
  }

  function closeModal() {
    setChannel(null)
    setEnquiry(null)
  }

  function continueEnquiry(selected) {
    if (!selected || !channel) return
    if (channel === 'whatsapp') {
      window.open(`${WHATSAPP_BASE}?text=${encodeURIComponent(selected.whatsappMessage)}`, '_blank', 'noopener,noreferrer')
      closeModal()
      return
    }
    // Email: open the mail client draft, then show the manual fallback panel so
    // visitors without a configured mail app still get the full enquiry.
    setEmailDraft(selected)
    window.location.href = buildMailto(selected)
  }

  return (
    <section className="section section--contact" id="contact">
      <div className="container contact-layout">
        <div className="contact__copy">
          <SectionHeading eyebrow="We’re listening" title={<>A good next step<br />starts with <em>hello.</em></>} description="Tell us what you’re hoping to learn or build. Our team will help you find the right place to begin." />
          <div className="contact__details">
            <a href={`mailto:${CONTACT_EMAIL}`}><span><Icon name="mail" size={19} /></span><div><small>Email us</small><strong>{CONTACT_EMAIL}</strong></div></a>
            <div><span><Icon name="pin" size={19} /></span><div><small>Find us</small><strong>Here for learners everywhere</strong></div></div>
          </div>
          <div className="contact-channels">
            <button type="button" className="contact-channel contact-channel--whatsapp" onClick={() => openChannel('whatsapp')}>
              <span className="contact-channel__icon"><Icon name="whatsapp" size={22} /></span>
              <span className="contact-channel__text">
                <small>Chat with us</small>
                <strong>WhatsApp</strong>
                <em>+91 80121 05871</em>
              </span>
              <Icon name="arrow" size={16} />
            </button>
            <button type="button" className="contact-channel contact-channel--email" onClick={() => openChannel('email')}>
              <span className="contact-channel__icon"><Icon name="mail" size={22} /></span>
              <span className="contact-channel__text">
                <small>Reach the team</small>
                <strong>Email us</strong>
                <em>{CONTACT_EMAIL}</em>
              </span>
              <Icon name="arrow" size={16} />
            </button>
          </div>
          <span className="contact__note">A real person will be happy to help.</span>
        </div>
        <form className="contact-form" onSubmit={handleSubmit}>
          <div className="contact-form__heading"><span>01 — YOUR NOTE</span><span>Usually takes 2 minutes</span></div>
          {status === 'sent' ? (
            <div className="form-success" role="status">
              <span><Icon name="check" size={25} /></span>
              <h3>Thanks for reaching out.</h3>
              <p>
                Your enquiry has been received
                {ticketNumber ? <> — reference <strong>{ticketNumber}</strong></> : null}.
                Our team will get back to you soon.
              </p>
              <button className="text-link" type="button" onClick={() => setStatus('idle')}>Send another message <Icon name="arrow" size={17} /></button>
            </div>
          ) : (
            <>
              <label htmlFor="contact-name">Your name</label>
              <input id="contact-name" name="name" type="text" placeholder="How should we address you?" autoComplete="name" required />
              <label htmlFor="contact-email">Email address</label>
              <input id="contact-email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
              <label htmlFor="contact-interest">I’m interested in</label>
              <select id="contact-interest" name="interest" defaultValue="" required>
                <option value="" disabled>Choose what brings you here</option>
                <option>Personal learning</option>
                <option>Institution or school</option>
                <option>Business or team learning</option>
                <option>Training institute</option>
                <option>Something else</option>
              </select>
              <label htmlFor="contact-message">A little more about it <span>(optional)</span></label>
              <textarea id="contact-message" name="message" rows="3" placeholder="What are you hoping to explore?" required />
              {status === 'error' && (
                <p className="sa-form-error" role="alert" style={{ color: '#b42318', fontSize: '13px' }}>{errorMessage}</p>
              )}
              <button className="button contact-form__submit" type="submit" disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending...' : 'Send your enquiry'} <Icon name="arrow" size={18} />
              </button>
              <p className="contact-form__privacy">By sending this note, you agree to be contacted about your enquiry.</p>
            </>
          )}
        </form>
      </div>
      <ContactChannelModal
        channel={channel}
        enquiry={enquiry}
        onSelect={setEnquiry}
        onClose={closeModal}
        onContinue={continueEnquiry}
      />
      {emailDraft && (
        <EmailFallback
          enquiry={emailDraft}
          onClose={() => { setEmailDraft(null); setChannel(null); setEnquiry(null) }}
        />
      )}
    </section>
  )
}

export default Contact
