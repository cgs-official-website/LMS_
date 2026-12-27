import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import SectionHeading from '../components/SectionHeading.jsx'

function About() {
  return (
    <section className="section section--about" id="about">
      <div className="container about-layout">
        <div className="about__art" aria-hidden="true">
          <div className="about__art-orbit about__art-orbit--one" />
          <div className="about__art-orbit about__art-orbit--two" />
          <div className="about__book"><span /><span /><span /></div>
          <div className="about__spark"><Icon name="spark" size={32} /></div>
          <span className="about__art-label">Curiosity<br />changes everything.</span>
          <span className="about__art-number">01 / 04</span>
        </div>
        <div className="about__copy">
          <SectionHeading eyebrow="A little about us" title={<>Learning should feel like<br /><em>possibility.</em></>} />
          <p>We believe education is more than a destination. It’s the confidence to take on a new challenge, the joy of finally understanding something, and the momentum to keep going.</p>
          <p>nexora brings practical courses, thoughtful guidance, and your own learning insights together in one place—so growth feels personal, purposeful, and possible for everyone.</p>
          <a className="text-link" href="#process">Get to know our approach <Icon name="arrow" size={18} /></a>
          <Link className="button button--small" to="/pricing">Explore Plans <Icon name="arrow" size={16} /></Link>
        </div>
      </div>
    </section>
  )
}

export default About
