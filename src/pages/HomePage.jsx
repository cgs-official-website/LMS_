import Hero from '../sections/Hero.jsx'
import About from '../sections/About.jsx'
import JoinOptions from '../sections/JoinOptions.jsx'
import Features from '../sections/Features.jsx'
import LearningProcess from '../sections/LearningProcess.jsx'
import Solutions from '../sections/Solutions.jsx'
import Pricing from '../sections/Pricing.jsx'
import PlanCalculator from '../components/PlanCalculator.jsx'

function HomePage() {
  return (
    <>
      <Hero />
      <About />
      <JoinOptions />
      <Features />
      <LearningProcess />
      <Solutions />
      <Pricing />
      <PlanCalculator />
    </>
  )
}

export default HomePage
