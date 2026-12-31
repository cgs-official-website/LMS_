
import { useLayoutEffect } from 'react'
import { Route, Routes, useLocation, Link, Outlet, Navigate } from 'react-router-dom'

import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'

import HomePage from './pages/HomePage.jsx'
import CoursesPage from './pages/CoursesPage.jsx'
import CourseDetailPage from './pages/CourseDetailPage.jsx'
import ContactPage from './pages/ContactPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx'
import ResetPasswordPage from './pages/ResetPasswordPage.jsx'
import PricingPage from './pages/PricingPage.jsx'
import InstructorApplicationPage from './pages/InstructorApplicationPage.jsx'
import InstructorActivationPage from './pages/InstructorActivationPage.jsx'
import InstructorOnboardingPage from './pages/InstructorOnboardingPage.jsx'
import OrganisationApplicationPage from './pages/OrganisationApplicationPage.jsx'
import OrganisationAdminActivationPage from './pages/OrganisationAdminActivationPage.jsx'
import MessagesPage from './pages/MessagesPage.jsx'

import SuperAdminLayout from './super-admin/layouts/SuperAdminLayout.jsx'
import DashboardPage from './super-admin/pages/DashboardPage.jsx'
import OrganisationsPage from './super-admin/pages/OrganisationsPage.jsx'
import UsersPage from './super-admin/layouts/UsersPage.jsx'
import InstructorManagementPage from './super-admin/pages/InstructorManagementPage.jsx'
import ProfilePage from './super-admin/pages/ProfilePage.jsx'
import NotificationsPage from './super-admin/pages/NotificationsPage.jsx'
import RolesPermissionsPage from './super-admin/pages/RolesPermissionsPage.jsx'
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

// Instructor portal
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

// Teacher portal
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

import './App.css'

function PublicLayout() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <Outlet />
      </main>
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
    const stored = localStorage.getItem('nexora_user')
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
  ['LEARNER', '/learner'],
]

function RoleHome() {
  const user = getStoredUser()
  const roles = Array.isArray(user?.roles) ? user.roles : []
  const dashboard = ROLE_DASHBOARDS.find(([role]) => roles.includes(role))
  return dashboard ? <Navigate to={dashboard[1]} replace /> : <HomePage />
}

function LearnerPanelPending() {
  return (
    <section className="section">
      <div className="container empty-results">
        <h1>Your learning journey starts here.</h1>
        <p>
          The Learner Panel is being connected. Please check back soon.
        </p>
        <p>
          <Link className="button" to="/messages">
            Open Messages
          </Link>{' '}
          <Link className="button button--ghost" to="/courses">
            Explore courses
          </Link>
        </p>
      </div>
    </section>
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
          <Route path="/pricing" element={<PricingPage />} />
          <Route
            path="/courses/:courseSlug"
            element={<CourseDetailPage />}
          />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route path="/learner" element={<LearnerPanelPending />} />
          <Route path="/organisation-admin" element={<LearnerPanelPending />} />
          <Route
            element={
              <ProtectedRoute allowedRoles={['LEARNER', 'INSTRUCTOR', 'ORGANISATION_ADMIN', 'TEACHER', 'STUDENT']} />
            }
          >
            <Route path="/messages" element={<MessagesPage />} />
          </Route>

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

          <Route path="*" element={<HomePage />} />
        </Route>

        {/* Super Admin portal */}
        <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']} />}>
        <Route path="/super-admin" element={<SuperAdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="organisations" element={<OrganisationsPage />} />
          <Route
            path="organisation-applications"
            element={<OrganisationApplicationsPage />}
          />
          <Route path="users" element={<UsersPage />} />
          <Route path="courses" element={<SuperAdminCoursesPage />} />
          <Route path="plans" element={<PlansPage />} />
          <Route path="subscriptions" element={<SubscriptionsPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="instructors" element={<InstructorManagementPage />} />
          <Route path="content" element={<ContentPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="assessments" element={<AssessmentsPage />} />
          <Route path="roles-permissions" element={<RolesPermissionsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="support" element={<SupportPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="email-templates" element={<EmailTemplatesPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
        </Route>

        {/* Protected Teacher portal */}
        <Route element={<ProtectedRoute allowedRoles={['TEACHER']} />}>
          <Route path="/teacher-dashboard" element={<TeacherLayout />}>
            <Route index element={<TeacherDashboard />} />
            <Route path="courses" element={<TeacherCourses />} />
            <Route path="materials" element={<TeacherMaterials />} />
            <Route path="assignments" element={<TeacherAssignments />} />
            <Route path="assessments" element={<TeacherAssessments />} />
            <Route path="progress" element={<TeacherProgress />} />
            <Route path="profile" element={<TeacherProfile />} />
            <Route path="students" element={<TeacherStudents />} />
            <Route path="submissions" element={<TeacherSubmissions />} />
            <Route path="grades" element={<TeacherGrades />} />
            <Route path="discussions" element={<TeacherDiscussions />} />
            <Route path="notifications" element={<TeacherNotifications />} />
            <Route path="reports" element={<TeacherReports />} />
            <Route path="calendar" element={<TeacherCalendar />} />
            <Route path="my-learning" element={<TeacherMyLearning />} />
          </Route>
        </Route>

        {/* Protected Instructor portal */}
        <Route element={<ProtectedRoute allowedRoles={['INSTRUCTOR']} />}>
          <Route path="/instructor-preview" element={<InstructorLayout />}>
            <Route index element={<InstructorDashboard />} />
            <Route path="courses" element={<InstructorCourses />} />
            <Route path="materials" element={<InstructorMaterials />} />
            <Route path="lessons" element={<InstructorLessons />} />
            <Route path="assignments" element={<InstructorAssignments />} />
            <Route path="assessments" element={<InstructorAssessments />} />
            <Route path="learners" element={<InstructorLearners />} />
            <Route path="submissions" element={<InstructorSubmissions />} />
            <Route path="grades" element={<InstructorGrades />} />
            <Route path="discussions" element={<InstructorDiscussions />} />
            <Route path="notifications" element={<InstructorNotifications />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="reports" element={<InstructorReports />} />
            <Route path="calendar" element={<InstructorCalendar />} />
            <Route path="profile" element={<InstructorProfile />} />
          </Route>
        </Route>
      </Routes>
    </>
  )
}

export default App
