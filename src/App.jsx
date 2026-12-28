import { useLayoutEffect } from 'react'
import {
  Route,
  Routes,
  useLocation,
  Outlet,
  Navigate,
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
import TeacherRegisterPage from './pages/TeacherRegisterPage.jsx'
import StudentRegisterPage from './pages/StudentRegisterPage.jsx'
import ActivateAccountPage from './pages/ActivateAccountPage.jsx'
// Organisation Admin Panel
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
import OrganisationAddDepartment from './organisation-admin/OrganisationAddDepartment.jsx'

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

import './App.css'

function PublicLayout() {
  return (
    <>
      <Navbar />
      <main>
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

function App() {
  return (
    <>
      <ScrollToRoute />

      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <div id="main-content">
        <Routes>
          {/* Public Website */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route
              path="/courses/:courseSlug"
              element={<CourseDetailPage />}
            />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/register/teacher" element={<TeacherRegisterPage />} />
            <Route path="/register/student" element={<StudentRegisterPage />} />
            <Route path="/activate-account" element={<ActivateAccountPage />} />
            <Route
              path="/verify-certificate"
              element={<CertificateVerification />}
            />
          </Route>
          {/* Organisation Admin Panel */}
<Route
  path="/organisation-admin/login"
  element={<OrganisationAdminLogin />}
/>

<Route element={<ProtectedOrganisationAdmin />}>
  <Route path="/organisation-admin" element={<OrganisationAdminLayout />}>
    <Route index element={<Navigate to="dashboard" replace />} />
    <Route path="dashboard" element={<OrganisationAdminDashboard />} />
    <Route path="users" element={<OrganisationUserManagement />} />
    
    <Route path="departments" element={<OrganisationDepartmentManagement />} />
    <Route path="batches" element={<OrganisationBatchManagement />} />
    <Route path="batches/add" element={<OrganisationAddBatch />} />
    <Route path="classes" element={<OrganisationClassManagement />} />
    <Route path="classes/add" element={<OrganisationAddClass />} />
    <Route path="courses" element={<OrganisationCourseManagement />} />
    <Route path="courses/add" element={<OrganisationAddCourse />} />
    <Route path="subscription" element={<OrganisationSubscription />} />
    <Route path="payments" element={<OrganisationPayments />} />
    <Route path="reports" element={<OrganisationReports />} />
    <Route path="notifications" element={<OrganisationNotifications />} />
    <Route path="invitations" element={<OrganisationInvitations />} />
    <Route path="help" element={<OrganisationHelpSupport />} />
    <Route path="activity" element={<OrganisationActivityLog />} />
    <Route path="settings" element={<OrganisationSettings />} />
   <Route path="academics" element={<OrganisationAcademicManagement />} />
<Route path="roles-permissions" element={<OrganisationRolesPermissions />} />
    <Route path="calendar" element={<OrganisationCalendar />} />
    <Route path="assessment" element={<AssessmentManagement />} />
    <Route path="teacher-allocation" element={<TeacherAllocation />} />
    <Route path="profile" element={<OrganisationAdminProfile />} />
    <Route path="departments/add" element={<OrganisationAddDepartment />} />
  </Route>
</Route>

          {/* Student Panel */}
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

          {/* Teacher Portal */}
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
              <Route
                path="notifications"
                element={<TeacherNotifications />}
              />
              <Route path="reports" element={<TeacherReports />} />
              <Route path="calendar" element={<TeacherCalendar />} />
              <Route path="my-learning" element={<TeacherMyLearning />} />
            </Route>
          </Route>

          {/* Instructor Preview */}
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
          </Route>

          {/* Invalid URLs */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </>
  )
}

export default App
