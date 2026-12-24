import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { apiRequest } from '../services/api.js'

function Contact() {
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [ticketNumber, setTicketNumber] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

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

  return (
    <section className="section section--contact" id="contact">
      <div className="container contact-layout">
        <div className="contact__copy">
          <SectionHeading eyebrow="We’re listening" title={<>A good next step<br />starts with <em>hello.</em></>} description="Tell us what you’re hoping to learn or build. Our team will help you find the right place to begin." />
          <div className="contact__details">
            <a href="mailto:hello@nexora.example"><span><Icon name="mail" size={19} /></span><div><small>Email us</small><strong>hello@nexora.example</strong></div></a>
            <div><span><Icon name="pin" size={19} /></span><div><small>Find us</small><strong>Here for learners everywhere</strong></div></div>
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
    </section>
  )
}

export default Contact
