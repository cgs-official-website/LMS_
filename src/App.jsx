
import { useLayoutEffect } from 'react'
import {
  Route,
  Routes,
  useLocation,
  Link,
  Outlet,
  Navigate,
} from 'react-router-dom'

import AiAssistant from './components/AiAssistant.jsx'
import OrganisationMonitoringPage from './super-admin/pages/OrganisationMonitoringPage.jsx'
import OrganisationMonitoringDetailPage from './super-admin/pages/OrganisationMonitoringDetailPage.jsx'
import OrganisationMonitoringDemoPage from './super-admin/pages/OrganisationMonitoringDemoPage.jsx'
import OrganisationMonitoringDemoDetailPage from './super-admin/pages/OrganisationMonitoringDemoDetailPage.jsx'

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

import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx'
import ResetPasswordPage from './pages/ResetPasswordPage.jsx'
import PricingPage from './pages/PricingPage.jsx'
import InstructorApplicationPage from './pages/InstructorApplicationPage.jsx'
import InstructorActivationPage from './pages/InstructorActivationPage.jsx'
import InstructorOnboardingPage from './pages/InstructorOnboardingPage.jsx'
import OrganisationApplicationPage from './pages/OrganisationApplicationPage.jsx'
import OrganisationAdminActivationPage from './pages/OrganisationAdminActivationPage.jsx'
import MessagesPage from './pages/MessagesPage.jsx'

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

// Instructor Panel
import InstructorLayout from './layouts/InstructorLayout.jsx'
import InstructorDashboard from './dashboards/InstructorDashboard.jsx'
import InstructorCourses from './dashboards/InstructorCourses.jsx'
import InstructorMaterials from './dashboards/InstructorMaterials.jsx'
import InstructorLessons from './dashboards/InstructorLessons.jsx'
import InstructorAssignments from './dashboards/InstructorAssignments.jsx'
import InstructorAssessments from './dashboards/InstructorAssessments.jsx'
import InstructorLearners from './dashboards/InstructorLearners.jsx'
import InstructorSubmissions from './dashboards/InstructorSubmissions.jsx'
import InstructorGrades from './dashboards/InstructorGrades.jsx'
import InstructorDiscussions from './dashboards/InstructorDiscussions.jsx'
import InstructorNotifications from './dashboards/InstructorNotifications.jsx'
import InstructorReports from './dashboards/InstructorReports.jsx'
import InstructorCalendar from './dashboards/InstructorCalendar.jsx'
import InstructorProfile from './dashboards/InstructorProfile.jsx'

// Teacher Panel
import TeacherLayout from './layouts/TeacherLayout.jsx'
import TeacherDashboard from './dashboards/TeacherDashboard.jsx'
import TeacherCourses from './dashboards/TeacherCourses.jsx'
import TeacherMaterials from './dashboards/TeacherMaterials.jsx'
import TeacherAssignments from './dashboards/TeacherAssignments.jsx'
import TeacherAssessments from './dashboards/TeacherAssessments.jsx'
import TeacherProgress from './dashboards/TeacherProgress.jsx'
import TeacherProfile from './dashboards/TeacherProfile.jsx'
import TeacherStudents from './dashboards/TeacherStudents.jsx'
import TeacherSubmissions from './dashboards/TeacherSubmissions.jsx'
import TeacherGrades from './dashboards/TeacherGrades.jsx'
import TeacherDiscussions from './dashboards/TeacherDiscussions.jsx'
import TeacherNotifications from './dashboards/TeacherNotifications.jsx'
import TeacherReports from './dashboards/TeacherReports.jsx'
import TeacherCalendar from './dashboards/TeacherCalendar.jsx'
import TeacherMyLearning from './dashboards/TeacherMyLearning.jsx'

// Super Admin Panel
import SuperAdminLayout from './super-admin/layouts/SuperAdminLayout.jsx'
import DashboardPage from './super-admin/pages/DashboardPage.jsx'
import OrganisationsPage from './super-admin/pages/OrganisationsPage.jsx'
import UsersPage from './super-admin/layouts/UsersPage.jsx'
import InstructorManagementPage from './super-admin/pages/InstructorManagementPage.jsx'
import ProfilePage from './super-admin/pages/ProfilePage.jsx'
import NotificationsPage from './super-admin/pages/NotificationsPage.jsx'

import OrganisationApplicationsPage from './super-admin/pages/OrganisationApplicationsPage.jsx'

import {
  CoursesPage as SuperAdminCoursesPage,
  PlansPage,
  SubscriptionsPage,
  PaymentsPage,
  ContentPage,
  AssessmentsPage,
  AnalyticsPage,
  SupportPage,
  SettingsPage,
  EmailTemplatesPage,
} from './super-admin/pages/ModulePages.jsx'

import './App.css'

function PublicLayout() {
  return (
    <>
      <Navbar />
     <main id="main-content">
  <Outlet />
</main>
<AiAssistant />
      <Footer />
    </>
  )
}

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


function getStoredUser() {
  try {
    // A valid stored user is considered only when an auth token exists.
    const token = localStorage.getItem('nexora_token')

    if (!token) return null

    const stored =
      localStorage.getItem('nexoraUser') ||
      localStorage.getItem('nexora_user')

    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}


const ROLE_DASHBOARDS = [
  ['SUPER_ADMIN', '/super-admin'],
  ['INSTRUCTOR', '/instructor-preview'],
  ['TEACHER', '/teacher-dashboard'],
  ['ORGANISATION_ADMIN', '/organisation-admin'],
  ['STUDENT', '/student/dashboard'],
  ['LEARNER', '/learner/dashboard'],
]

function RoleHome() {
  const user = getStoredUser()
  const roles = Array.isArray(user?.roles) ? user.roles : []

  const dashboard = ROLE_DASHBOARDS.find(([role]) =>
    roles.includes(role)
  )

  return dashboard ? (
    <Navigate to={dashboard[1]} replace />
  ) : (
    <HomePage />
  )
}

function App() {
  const location = useLocation()
  const isSuperAdmin = location.pathname.startsWith('/super-admin')

  return (
    <>
      <ScrollToRoute />

      {!isSuperAdmin && (
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
      )}

      <Routes>
        {/* Public website and application pages */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<RoleHome />} />

          <Route path="/courses" element={<CoursesPage />} />
          <Route
            path="/courses/:courseSlug"
            element={<CourseDetailPage />}
          />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/contact" element={<ContactPage />} />



          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/forgot-password"
            element={<ForgotPasswordPage />}
          />
          <Route
            path="/reset-password"
            element={<ResetPasswordPage />}
          />

          <Route
            path="/verify-certificate"
            element={<CertificateVerification />}
          />

          <Route
            path="/become-an-instructor"
            element={<InstructorApplicationPage />}
          />
          <Route
            path="/activate-instructor"
            element={<InstructorActivationPage />}
          />
          <Route
            path="/instructor-onboarding"
            element={<InstructorOnboardingPage />}
          />
          <Route
            path="/organisation-application"
            element={<OrganisationApplicationPage />}
          />
          <Route
            path="/activate-organisation-admin"
            element={<OrganisationAdminActivationPage />}
          />

          {/* Organisation Admin placeholder */}
          <Route
            path="/organisation-admin"
            element={
              <section className="section">
                <div className="container empty-results">
                  <h1>Organisation Admin</h1>
                  <p>
                    The Organisation Admin panel is being connected.
                    Please check back soon.
                  </p>
                </div>
              </section>
            }
          />
        </Route>

        {/* Shared messages page */}
        <Route
          element={
            <ProtectedRoute
              allowedRoles={[
                'LEARNER',
                'INSTRUCTOR',
                'ORGANISATION_ADMIN',
                'TEACHER',
                'STUDENT',
              ]}
            />
          }
        >
          <Route
            path="/messages"
            element={<MessagesPage />}
          />
        </Route>

        {/* Super Admin portal */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['SUPER_ADMIN']} />
          }
        >
          <Route
            path="/super-admin"
            element={<SuperAdminLayout />}
          >
            <Route index element={<DashboardPage />} />
            <Route
              path="organisations"
              element={<OrganisationsPage />}
            />
            <Route
              path="organisation-applications"
              element={<OrganisationApplicationsPage />}
            />
            <Route
  path="organisations/monitoring"
  element={<OrganisationMonitoringPage />}
/>

<Route
  path="organisations/monitoring/:orgId"
  element={<OrganisationMonitoringDetailPage />}
/>

<Route
  path="organisations/monitoring-demo"
  element={<OrganisationMonitoringDemoPage />}
/>

<Route
  path="organisations/monitoring-demo/:orgId"
  element={<OrganisationMonitoringDemoDetailPage />}
/>
            <Route path="users" element={<UsersPage />} />
            <Route
              path="courses"
              element={<SuperAdminCoursesPage />}
            />
            <Route path="plans" element={<PlansPage />} />
            <Route
              path="subscriptions"
              element={<SubscriptionsPage />}
            />
            <Route path="payments" element={<PaymentsPage />} />
            <Route
              path="instructors"
              element={<InstructorManagementPage />}
            />
            <Route path="content" element={<ContentPage />} />
            <Route
              path="notifications"
              element={<NotificationsPage />}
            />
            <Route
              path="assessments"
              element={<AssessmentsPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="support" element={<SupportPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route
              path="email-templates"
              element={<EmailTemplatesPage />}
            />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* Student Panel */}
        <Route
          element={<ProtectedRoute allowedRoles={['STUDENT']} />}
        >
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
            <Route
              path="assessments"
              element={<StudentAssessment />}
            />
            <Route
              path="assignments"
              element={<StudentAssignments />}
            />
            <Route
              path="examinations"
              element={<StudentExaminations />}
            />
            <Route path="results" element={<StudentResults />} />
            <Route
              path="announcements"
              element={<StudentAnnouncements />}
            />
            <Route path="calendar" element={<StudentCalendar />} />
            <Route path="analytics" element={<StudentAnalytics />} />
            <Route
              path="notifications"
              element={<StudentNotifications />}
            />
            <Route
              path="faculty-communication"
              element={<StudentFacultyCommunication />}
            />
            <Route path="feedback" element={<StudentFeedback />} />
          </Route>
        </Route>

        {/* Learner Panel */}
        <Route
          element={<ProtectedRoute allowedRoles={['LEARNER']} />}
        >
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
            <Route
              path="assignments"
              element={<LearnerAssignments />}
            />
            <Route
              path="examinations"
              element={<LearnerExaminations />}
            />
            <Route path="results" element={<LearnerResults />} />
            <Route path="progress" element={<LearnerProgress />} />
            <Route
              path="certificates"
              element={<LearnerCertificates />}
            />
            <Route
              path="study-planner"
              element={<LearnerStudyPlanner />}
            />
            <Route path="skills" element={<LearnerSkills />} />
            <Route path="goals" element={<LearnerGoals />} />
            <Route path="packages" element={<LearnerPackages />} />
            <Route
              path="purchase-history"
              element={<LearnerPurchaseHistory />}
            />
            <Route
              path="payments"
              element={<LearnerPaymentHistory />}
            />
            <Route
              path="notifications"
              element={<LearnerNotifications />}
            />
            <Route path="feedback" element={<LearnerFeedback />} />
            <Route path="support" element={<LearnerSupport />} />
            <Route path="settings" element={<LearnerSettings />} />
          </Route>
        </Route>

        {/* Teacher portal */}
        <Route
          element={<ProtectedRoute allowedRoles={['TEACHER']} />}
        >
          <Route
            path="/teacher-dashboard"
            element={<TeacherLayout />}
          >
            <Route index element={<TeacherDashboard />} />
            <Route path="courses" element={<TeacherCourses />} />
            <Route path="materials" element={<TeacherMaterials />} />
            <Route
              path="assignments"
              element={<TeacherAssignments />}
            />
            <Route
              path="assessments"
              element={<TeacherAssessments />}
            />
            <Route path="progress" element={<TeacherProgress />} />
            <Route path="profile" element={<TeacherProfile />} />
            <Route path="students" element={<TeacherStudents />} />
            <Route
              path="submissions"
              element={<TeacherSubmissions />}
            />
            <Route path="grades" element={<TeacherGrades />} />
            <Route
              path="discussions"
              element={<TeacherDiscussions />}
            />
            <Route
              path="notifications"
              element={<TeacherNotifications />}
            />
            <Route path="reports" element={<TeacherReports />} />
            <Route path="calendar" element={<TeacherCalendar />} />
            <Route
              path="my-learning"
              element={<TeacherMyLearning />}
            />
          </Route>
        </Route>

        {/* Instructor portal */}
        <Route
          element={<ProtectedRoute allowedRoles={['INSTRUCTOR']} />}
        >
          <Route
            path="/instructor-preview"
            element={<InstructorLayout />}
          >
            <Route index element={<InstructorDashboard />} />
            <Route path="courses" element={<InstructorCourses />} />
            <Route path="materials" element={<InstructorMaterials />} />
            <Route path="lessons" element={<InstructorLessons />} />
            <Route
              path="assignments"
              element={<InstructorAssignments />}
            />
            <Route
              path="assessments"
              element={<InstructorAssessments />}
            />
            <Route path="learners" element={<InstructorLearners />} />
            <Route
              path="submissions"
              element={<InstructorSubmissions />}
            />
            <Route path="grades" element={<InstructorGrades />} />
            <Route
              path="discussions"
              element={<InstructorDiscussions />}
            />
            <Route
              path="notifications"
              element={<InstructorNotifications />}
            />
            <Route path="reports" element={<InstructorReports />} />
            <Route path="calendar" element={<InstructorCalendar />} />
            <Route path="profile" element={<InstructorProfile />} />
            <Route path="messages" element={<MessagesPage />} />
          </Route>
        </Route>

        {/* Invalid URLs */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  )
}

export default App
