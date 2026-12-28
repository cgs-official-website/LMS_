import Icon from '../components/Icon.jsx'
import { Link } from 'react-router-dom'
import JoinNexora from '../components/JoinNexora.jsx'

function Hero() {
  return (
    <section className="hero-section" id="home">
      <div className="container hero">
        <div className="hero__copy">
          <span className="eyebrow">
            <span className="eyebrow__dot" />
            A more thoughtful way to learn
          </span>

          <h1>
            Make room for<br />what’s <em>next.</em>
          </h1>

          <p className="hero__intro">
            A learning experience built around you. Discover your strengths,
            grow in-demand skills, and take your next step with confidence.
          </p>

          <div className="hero__actions">
            <JoinNexora className="button">
              Join NEXORA <Icon name="arrow" size={18} />
            </JoinNexora>

       <Link className="button" to="/courses">
              <span className="button__play">
                <Icon name="play" size={15} />
              </span>
              Explore courses
            </Link>
          </div>

          <div className="hero__proof">
            <div className="avatar-stack" aria-hidden="true">
              <span>J</span><span>M</span><span>A</span><span>K</span>
            </div>

            <p>
              <strong>A community that keeps growing</strong>
              <br />
              Learning, one bright idea at a time
            </p>
          </div>
        </div>

        <div
          className="hero__visual"
          aria-label="Learners sharing ideas around a table"
        >
          <div className="hero__photo" />
          <div className="hero__photo-wash" />

          <div className="hero-note hero-note--top">
            <span className="hero-note__icon">
              <Icon name="spark" size={19} />
            </span>
            <span>
              <strong>Your next skill</strong>
              <small>is closer than you think</small>
            </span>
          </div>

          <div className="hero-note hero-note--bottom">
            <div className="progress-ring">
              <span>78<small>%</small></span>
            </div>
            <span>
              <strong>Look at you go</strong>
              <small>Your learning plan is on track</small>
            </span>
          </div>

          <div className="hero__caption">
            <span>01</span> Learn with intention <i /> Grow at your pace
          </div>
        </div>

        <div className="hero__scroll">
          <span /> Scroll to explore
        </div>
      </div>
    </section>
  )
}

export default Hero