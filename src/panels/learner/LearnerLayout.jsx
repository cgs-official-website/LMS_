
import { Outlet } from 'react-router-dom'
import LearnerSidebar from './LearnerSidebar'
import './LearnerLayout.css'

function LearnerLayout() {
  return (
    <div className="learner-layout">
      <LearnerSidebar />

      <main className="learner-layout-content">
        <Outlet />
      </main>
    </div>
  )
}

export default LearnerLayout
