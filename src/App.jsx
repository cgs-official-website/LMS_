
import { useLayoutEffect } from 'react'
import {
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'

import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'

import HomePage from './pages/HomePage.jsx'
import CoursesPage from './pages/CoursesPage.jsx'
import CourseDetailPage from './pages/CourseDetailPage.jsx'
import ContactPage from './pages/ContactPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import CertificateVerification from './pages/CertificateVerification.jsx'
import NotFound from './pages/NotFound.jsx'

// Student Panel
import StudentDashboard from './panels/student/StudentDashboard.jsx'
import StudentLayout from './panels/student/StudentLayout.jsx'
import StudentProfile from './panels/student/StudentProfile.jsx'
import StudentSubjects from './panels/student/StudentSubjects.jsx'
import StudentTimetable from './panels/student/StudentTimetable.jsx'
import StudentStudyMaterials from './panels/student/StudentStudyMaterials.jsx'
import StudentAssignments from './panels/student/StudentAssignments.jsx'
import StudentExaminations from './panels/student/StudentExaminations.jsx'
import StudentAssessment from './panels/student/StudentAssessment.jsx'
import StudentResults from './panels/student/StudentResults.jsx'
import StudentNotifications from './panels/student/StudentNotifications.jsx'
import StudentAnnouncements from './panels/student/StudentAnnouncements.jsx'
import StudentCalendar from './panels/student/StudentCalendar.jsx'
import StudentAnalytics from './panels/student/StudentAnalytics.jsx'
import StudentFacultyCommunication from './panels/student/StudentFacultyCommunication.jsx'
import StudentFeedback from './panels/student/StudentFeedback.jsx'

// Learner Panel
import LearnerLayout from './panels/learner/LearnerLayout.jsx'
import LearnerDashboard from './panels/learner/LearnerDashboard.jsx'
import LearnerProfile from './panels/learner/LearnerProfile.jsx'
import ExploreCourses from './panels/learner/ExploreCourses.jsx'
import CourseDetails from './panels/learner/CourseDetails.jsx'
import MyLearning from './panels/learner/MyLearning.jsx'
import LearningInterface from './panels/learner/LearningInterface.jsx'
import LearnerAssignments from './panels/learner/LearnerAssignments.jsx'
import LearnerExaminations from './panels/learner/LearnerExaminations.jsx'
import LearnerResults from './panels/learner/LearnerResults.jsx'
import LearnerCertificates from './panels/learner/LearnerCertificates.jsx'
import LearnerProgress from './panels/learner/LearnerProgress.jsx'
import LearnerNotifications from './panels/learner/LearnerNotifications.jsx'
import LearnerPackages from './panels/learner/LearnerPackages.jsx'
import LearnerPurchaseHistory from './panels/learner/LearnerPurchaseHistory.jsx'
import LearnerWishlist from './panels/learner/LearnerWishlist.jsx'
import LearnerStudyPlanner from './panels/learner/LearnerStudyPlanner.jsx'
import LearnerFeedback from './panels/learner/LearnerFeedback.jsx'
import LearnerSkills from './panels/learner/LearnerSkills.jsx'
import LearnerGoals from './panels/learner/LearnerGoals.jsx'
import LearnerSettings from './panels/learner/LearnerSettings.jsx'
import LearnerContinueLearning from './panels/learner/LearnerContinueLearning.jsx'
import LearnerSupport from './panels/learner/LearnerSupport.jsx'
import LearnerPaymentHistory from './panels/learner/LearnerPaymentHistory.jsx'

import './App.css'

function ScrollToRoute() {
  const { pathname, hash } = useLocation()

  useLayoutEffect(() => {
    if (hash) {
      document
        .getElementById(decodeURIComponent(hash.slice(1)))
        ?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])

  return null
}

function App() {
  const { pathname } = useLocation()

  const isLearnerPage = pathname.startsWith('/learner')
  const isStudentPage = pathname.startsWith('/student')
  const isPanelPage = isLearnerPage || isStudentPage

  return (
    <>
      <ScrollToRoute />

      {!isPanelPage && (
        <>
          <a className="skip-link" href="#main-content">
            Skip to content
          </a>
          <Navbar />
        </>
      )}

      <main id="main-content">
        <Routes>
          {/* Public Website */}
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CoursesPage />} />

          <Route
            path="/courses/:courseSlug"
            element={<CourseDetailPage />}
          />

          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/verify-certificate"
            element={<CertificateVerification />}
          />

          {/* Student Panel - STUDENT role required */}
          <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
            <Route path="/student" element={<StudentLayout />}>
              <Route index element={<StudentDashboard />} />

              <Route path="dashboard" element={<StudentDashboard />} />
              <Route path="profile" element={<StudentProfile />} />
              <Route path="subjects" element={<StudentSubjects />} />
              <Route path="timetable" element={<StudentTimetable />} />

              <Route
                path="study-materials"
                element={<StudentStudyMaterials />}
              />

              <Route path="assessments" element={<StudentAssessment />} />
              <Route path="assignments" element={<StudentAssignments />} />
              <Route path="examinations" element={<StudentExaminations />} />
              <Route path="results" element={<StudentResults />} />
              <Route path="announcements" element={<StudentAnnouncements />} />
              <Route path="calendar" element={<StudentCalendar />} />
              <Route path="analytics" element={<StudentAnalytics />} />
              <Route path="notifications" element={<StudentNotifications />} />

              <Route
                path="faculty-communication"
                element={<StudentFacultyCommunication />}
              />

              <Route path="feedback" element={<StudentFeedback />} />
            </Route>
          </Route>

          {/* Learner Panel - LEARNER role required */}
          <Route element={<ProtectedRoute allowedRoles={['LEARNER']} />}>
            <Route path="/learner" element={<LearnerLayout />}>
              <Route index element={<LearnerDashboard />} />

              <Route path="dashboard" element={<LearnerDashboard />} />
              <Route path="profile" element={<LearnerProfile />} />
              <Route path="courses" element={<ExploreCourses />} />

              <Route
                path="courses/:courseId"
                element={<CourseDetails />}
              />

              <Route path="my-learning" element={<MyLearning />} />

              <Route
                path="learn/:courseId"
                element={<LearningInterface />}
              />

              <Route path="wishlist" element={<LearnerWishlist />} />
              <Route
                path="continue-learning"
                element={<LearnerContinueLearning />}
              />

              <Route path="assignments" element={<LearnerAssignments />} />
              <Route path="examinations" element={<LearnerExaminations />} />
              <Route path="results" element={<LearnerResults />} />
              <Route path="progress" element={<LearnerProgress />} />
              <Route path="certificates" element={<LearnerCertificates />} />
              <Route path="study-planner" element={<LearnerStudyPlanner />} />
              <Route path="skills" element={<LearnerSkills />} />
              <Route path="goals" element={<LearnerGoals />} />
              <Route path="packages" element={<LearnerPackages />} />

              <Route
                path="purchase-history"
                element={<LearnerPurchaseHistory />}
              />

              <Route path="payments" element={<LearnerPaymentHistory />} />
              <Route path="notifications" element={<LearnerNotifications />} />
              <Route path="feedback" element={<LearnerFeedback />} />
              <Route path="support" element={<LearnerSupport />} />
              <Route path="settings" element={<LearnerSettings />} />
            </Route>
          </Route>

          {/* Invalid URLs */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      {!isPanelPage && <Footer />}
    </>
  )
}

export default App
