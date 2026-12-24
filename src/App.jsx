
import { useLayoutEffect } from 'react'
import { Route, Routes, useLocation, Link } from 'react-router-dom'

import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'

import HomePage from './pages/HomePage.jsx'
import CoursesPage from './pages/CoursesPage.jsx'
import CourseDetailPage from './pages/CourseDetailPage.jsx'
import ContactPage from './pages/ContactPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import InstructorApplicationPage from './pages/InstructorApplicationPage.jsx'
import InstructorActivationPage from './pages/InstructorActivationPage.jsx'
import OrganisationApplicationPage from './pages/OrganisationApplicationPage.jsx'
import OrganisationAdminActivationPage from './pages/OrganisationAdminActivationPage.jsx'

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

function LearnerPanelPending() {
  return (
    <section className="section">
      <div className="container empty-results">
        <h1>Your learning journey starts here.</h1>
        <p>
          The Learner Panel is being connected. Please check back soon.
        </p>
        <Link className="button" to="/courses">
          Explore courses
        </Link>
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

      {!isSuperAdmin && <Navbar />}

      <main id="main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:courseSlug" element={<CourseDetailPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Learner Panel integration point */}
          <Route path="/learner" element={<LearnerPanelPending />} />

          {/* Super Admin */}
          <Route path="/super-admin" element={<SuperAdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="organisations" element={<OrganisationsPage />} />
            <Route path="organisation-applications" element={<OrganisationApplicationsPage />} />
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

          <Route
            path="/become-an-instructor"
            element={<InstructorApplicationPage />}
          />
          <Route
            path="/activate-instructor"
            element={<InstructorActivationPage />}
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
        </Routes>
      </main>

      {!isSuperAdmin && <Footer />}
    </>
  )
}

export default App
