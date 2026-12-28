import { useLayoutEffect } from 'react'
import OrganisationAddDepartment from './organisation-admin/OrganisationAddDepartment.jsx'
import { Route, Routes, useLocation, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import HomePage from './pages/HomePage.jsx'
import CoursesPage from './pages/CoursesPage.jsx'
import CourseDetailPage from './pages/CourseDetailPage.jsx'
import ContactPage from './pages/ContactPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import TeacherRegisterPage from './pages/TeacherRegisterPage.jsx'
import StudentRegisterPage from './pages/StudentRegisterPage.jsx'
import ActivateAccountPage from './pages/ActivateAccountPage.jsx'
import './App.css'
import OrganisationAdminLogin from './organisation-admin/OrganisationAdminLogin.jsx'
import OrganisationAdminDashboard from './organisation-admin/OrganisationAdminDashboard.jsx'
import OrganisationAdminLayout from './layouts/OrganisationAdminLayout.jsx'
import ProtectedOrganisationAdmin from './components/ProtectedOrganisationAdmin.jsx'
import OrganisationAdminProfile from './organisation-admin/OrganisationAdminProfile.jsx'
import OrganisationUserManagement from './organisation-admin/OrganisationUserManagement.jsx'
import OrganisationAcademicManagement from './organisation-admin/OrganisationAcademicManagement.jsx'
import OrganisationDepartmentManagement from './organisation-admin/OrganisationDepartmentManagement.jsx'
import OrganisationBatchManagement from './organisation-admin/OrganisationBatchManagement.jsx'
import OrganisationAddBatch from './organisation-admin/OrganisationAddBatch.jsx'
import OrganisationClassManagement from './organisation-admin/OrganisationClassManagement.jsx'
import OrganisationAddClass from './organisation-admin/OrganisationAddClass.jsx'
import OrganisationCourseManagement from './organisation-admin/OrganisationCourseManagement.jsx'
import OrganisationAddCourse from './organisation-admin/OrganisationAddCourse.jsx'
import OrganisationSubscription from './organisation-admin/OrganisationSubscription.jsx'
import OrganisationPayments from './organisation-admin/OrganisationPayments.jsx'
import OrganisationReports from './organisation-admin/OrganisationReports.jsx'
import OrganisationNotifications from './organisation-admin/OrganisationNotifications.jsx'
import OrganisationInvitations from './organisation-admin/OrganisationInvitations.jsx'
import OrganisationHelpSupport from './organisation-admin/OrganisationHelpSupport.jsx'
import OrganisationActivityLog from './organisation-admin/OrganisationActivityLog.jsx'
import OrganisationSettings from './organisation-admin/OrganisationSettings.jsx'
import OrganisationRolesPermissions from './organisation-admin/OrganisationRolesPermissions.jsx'
import OrganisationCalendar from './organisation-admin/OrganisationCalendar.jsx'
import AssessmentManagement from './organisation-admin/AssessmentManagement.jsx'
import TeacherAllocation from './organisation-admin/TeacherAllocation.jsx'

function ScrollToRoute() {
  const { pathname, hash } = useLocation()

  useLayoutEffect(() => {
    if (hash) {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])

  return null
}


function App() {
  const location = useLocation()
  const isOrgAdminRoute = location.pathname.startsWith('/organisation-admin')

  return (
    <>
      <ScrollToRoute />

      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      {!isOrgAdminRoute && <Navbar />}

      <main id="main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:courseSlug" element={<CourseDetailPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
  path="/register/teacher"
  element={<TeacherRegisterPage />}
/>

<Route
  path="/register/student"
  element={<StudentRegisterPage />}
/>

<Route
  path="/activate-account"
  element={<ActivateAccountPage />}
/>

          <Route
            path="/organisation-admin/login"
            element={<OrganisationAdminLogin />}
          />
          <Route
  path="/organisation-admin"
  element={<ProtectedOrganisationAdmin />}
>
  <Route
    index
    element={<Navigate to="dashboard" replace />}
  />


  <Route element={<OrganisationAdminLayout />}>
    <Route path="dashboard" element={<OrganisationAdminDashboard />} />
    <Route path="users" element={<OrganisationUserManagement />} />
    <Route
  path="calendar"
  element={<OrganisationCalendar />}
/>
<Route path="assessment" element={<AssessmentManagement />} />
    <Route
  path="roles-permissions"
  element={<OrganisationRolesPermissions />}
/>
    <Route path="academics" element={<OrganisationAcademicManagement />} />
    <Route path="departments" element={<OrganisationDepartmentManagement />} />
    <Route path="batches" element={<OrganisationBatchManagement />} />
    <Route
  path="batches/add"
  element={<OrganisationAddBatch />}
/>
    <Route path="classes" element={<OrganisationClassManagement />} />
    <Route
  path="teacher-allocation"
  element={<TeacherAllocation />}
/>
    <Route
  path="classes/add"
  element={<OrganisationAddClass />}
/>
    <Route path="courses" element={<OrganisationCourseManagement />} />
    <Route
  path="courses/add"
  element={<OrganisationAddCourse />}
/>
    <Route
  path="departments/add"
  element={<OrganisationAddDepartment />}
/>
    <Route path="subscription" element={<OrganisationSubscription />} />
    <Route path="payments" element={<OrganisationPayments />} />
    <Route path="reports" element={<OrganisationReports />} />
    <Route path="notifications" element={<OrganisationNotifications />} />
    <Route path="invitations" element={<OrganisationInvitations />} />
    <Route path="activity" element={<OrganisationActivityLog />} />
    <Route path="help" element={<OrganisationHelpSupport />} />
    <Route path="settings" element={<OrganisationSettings />} />
    <Route path="profile" element={<OrganisationAdminProfile />} />
  </Route>
</Route>

          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>

      {!isOrgAdminRoute && <Footer />}
    </>
  )
}

export default App
