import Contact from '../sections/Contact.jsx'

function ContactPage() {
  return (
    <div className="page-shell contact-page">
      <div className="page-intro container">
        <span className="eyebrow">Talk with Learnova</span>
        <h1>Let’s find your<br /><em>next step.</em></h1>
        <p>Questions about learning, courses, or bringing Learnova to your organisation? We’re here to help.</p>
      </div>
      <Contact />
    </div>
  )
}

export default ContactPage
