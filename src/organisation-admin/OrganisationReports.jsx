
import { useState } from 'react'
import OrganisationExportButton from '../components/OrganisationExportButton'
function OrganisationReports() {
  const [selectedReport, setSelectedReport] = useState('All Reports')
  const reportExportData = [
    {
      reportCategory: 'Student Reports',
      dataStatus: 'Awaiting backend integration',
    },
    {
      reportCategory: 'Teacher Reports',
      dataStatus: 'Awaiting backend integration',
    },
    {
      reportCategory: 'Course Reports',
      dataStatus: 'Awaiting backend integration',
    },
    {
      reportCategory: 'Attendance Reports',
      dataStatus: 'Awaiting backend integration',
    },
    {
      reportCategory: 'Performance Reports',
      dataStatus: 'Awaiting backend integration',
    },
  ]
    const reportCategories = [
      {
        title: 'Student Reports',
        icon: '🎓',
        description: 'View student enrolment and progress reports.',
      },
      {
        title: 'Teacher Reports',
        icon: '👩‍🏫',
        description: 'View teacher activity and performance reports.',
      },
      {
        title: 'Course Reports',
        icon: '📚',
        description: 'Review course enrolment and completion.',
      },
      {
        title: 'Attendance Reports',
        icon: '📅',
        description: 'View attendance information and summaries.',
      },
      {
        title: 'Performance Analytics',
        icon: '📊',
        description: 'Analyse learning progress and performance.',
      },
      {
        title: 'Export Reports',
        icon: '📁',
        description: 'Export available organisation reports.',
      },
    ]
    
  
    return (
      <div className="org-dashboard">
        <div className="org-dashboard-heading org-reports-heading">
  <div>
    <p className="org-login-label">ANALYTICS</p>
    <h1>Reports & Analytics</h1>
    <p>Monitor your organisation's learning performance.</p>
  </div>

  <OrganisationExportButton
  data={reportExportData}
  fileName="organisation-reports"
/>
</div>
  
        <div className="org-user-management-card">
          <h2>Reports Workspace</h2>
          <p>
            Access reports and analytics for your organisation.
          </p>
        </div>
        <div className="org-user-category-grid org-reports-category-grid">
        {reportCategories.map((report) => (
  <div
  className={`org-user-category ${
    selectedReport === report.title ? 'org-report-card-active' : ''
  }`}
  key={report.title}
  onClick={() => setSelectedReport(report.title)}
  role="button"
  tabIndex={0}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setSelectedReport(report.title)
    }
  }}
>
    <span>{report.icon}</span>
    <h3>{report.title}</h3>
    <p>{report.description}</p>

   
  </div>
))}
        </div>
        
{selectedReport !== 'All Reports' && (
  <div className="org-selected-report-result org-reports-detail-panel">
    <div className="org-selected-report-heading">
  <h2>{selectedReport}</h2>

  <div className="org-report-heading-actions">
    <span>REPORT DETAILS</span>

    <button
      type="button"
      onClick={() => setSelectedReport('All Reports')}
    >
      Clear Selection
    </button>
  </div>
</div>

    {selectedReport === 'Student Reports' ? (
  <div className="org-student-report-content">
    <div className="org-student-report-grid">

      <div className="org-student-report-card">
        <span>🎓</span>
        <h3>Total Students</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

      <div className="org-student-report-card">
        <span>📚</span>
        <h3>Enrolled Students</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

      <div className="org-student-report-card">
        <span>📈</span>
        <h3>Learning Progress</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

    </div>

    <div className="org-user-management-card">
      <h3>Student Enrolment Details</h3>
      <p>
        Student-wise enrolment and learning progress records
        will appear here after backend integration.
      </p>
    </div>
  </div>
) : selectedReport === 'Teacher Reports' ? (
  <div className="org-teacher-report-content">
    <div className="org-teacher-report-grid">

      <div className="org-teacher-report-card">
        <span>👩‍🏫</span>
        <h3>Total Teachers</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

      <div className="org-teacher-report-card">
        <span>📚</span>
        <h3>Assigned Courses</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

      <div className="org-teacher-report-card">
        <span>📊</span>
        <h3>Teaching Activity</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

    </div>

    <div className="org-user-management-card">
      <h3>Teacher Activity Details</h3>
      <p>
        Teacher-wise course assignments and activity records
        will appear here after backend integration.
      </p>
    </div>
  </div>
) : selectedReport === 'Course Reports' ? (
  <div className="org-course-report-content">
    <div className="org-course-report-grid">

      <div className="org-course-report-card">
        <span>📚</span>
        <h3>Total Courses</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

      <div className="org-course-report-card">
        <span>👥</span>
        <h3>Enrolled Learners</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

      <div className="org-course-report-card">
        <span>📈</span>
        <h3>Course Completion</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

    </div>

    <div className="org-user-management-card">
      <h3>Course Enrolment Details</h3>
      <p>
        Course-wise enrolment and completion records will appear
        here after backend integration.
      </p>
    </div>
  </div>
) : selectedReport === 'Attendance Reports' ? (
  <div className="org-attendance-report-content">
    <div className="org-attendance-report-grid">

      <div className="org-attendance-report-card">
        <span>📅</span>
        <h3>Total Attendance Records</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

      <div className="org-attendance-report-card">
        <span>✅</span>
        <h3>Present</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

      <div className="org-attendance-report-card">
        <span>❌</span>
        <h3>Absent</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

    </div>

    <div className="org-user-management-card">
      <h3>Attendance Summary</h3>
      <p>
        Attendance records and daily summaries will appear here
        after backend integration.
      </p>
    </div>
  </div>
) : selectedReport === 'Performance Analytics' ? (
  <div className="org-performance-report-content">
    <div className="org-performance-report-grid">

      <div className="org-performance-report-card">
        <span>📊</span>
        <h3>Overall Learning Performance</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

      <div className="org-performance-report-card">
        <span>📚</span>
        <h3>Course Completion Rate</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

      <div className="org-performance-report-card">
        <span>📝</span>
        <h3>Assessment Performance</h3>
        <strong>—</strong>
        <p>Awaiting verified data</p>
      </div>

    </div>

    <div className="org-user-management-card">
      <h3>Learning Performance Analysis</h3>
      <p>
        Learning progress, course completion and assessment
        performance analysis will appear here after backend integration.
      </p>
    </div>
  </div>
) : selectedReport === 'Export Reports' ? (
  <div className="org-export-report-content">
    <div className="org-user-management-card">
    <h3>📁 Organisation Report Export Centre</h3>
      <p>
        Export organisation reports for record keeping and analysis.
      </p>

      <div className="org-export-report-info">
        <div>
          <span>📊</span>
          <strong>Student Reports</strong>
          <p>Student enrolment and progress records</p>
        </div>

        <div>
          <span>👩‍🏫</span>
          <strong>Teacher Reports</strong>
          <p>Teacher activity and course assignments</p>
        </div>

        <div>
          <span>📚</span>
          <strong>Course Reports</strong>
          <p>Course enrolment and completion records</p>
        </div>

        <div>
          <span>📅</span>
          <strong>Attendance Reports</strong>
          <p>Attendance summaries and records</p>
        </div>
      </div>

      <div className="org-export-report-note">
  <span>ℹ️</span>
  <div>
    <strong>Report data integration pending</strong>
    <p>
      Actual student, teacher, course and attendance records
      will become exportable after backend integration.
    </p>
  </div>
</div>
    </div>
  </div>
) : (
  <div className="org-report-result-empty">
  <span>📊</span>
  <h3>{selectedReport} Not Yet Available</h3>
  <p>
    This report is currently awaiting verified organisation data.
    It will become available after the required backend integration.
  </p>
</div>
)}
  </div>
)}

<div className="org-report-date-filter">
  <h2>📅 Report Date Range</h2>

  <div className="org-report-date-fields">
    <label>
      From Date
      <input type="date" disabled />
    </label>

    <label>
      To Date
      <input type="date" disabled />
    </label>
  </div>

  <p>
    Date filtering will be enabled when actual report data is connected.
  </p>
</div>
<div className="org-report-analytics">
  <h2>📊 Learning Performance Analytics</h2>
  <p>Visualise learning performance across your organisation.</p>

  <div className="org-report-chart-empty">
    <span>📈</span>
    <h3>Analytics Chart</h3>
    <p>
      Charts will appear when verified student progress,
      course completion and performance data are connected.
    </p>
  </div>
</div>
<div className="org-report-comparison">
  <h2>📅 Report Comparison</h2>
  <p>Compare learning and performance trends across different periods.</p>

  <div className="org-report-comparison-empty">
    <span>📊</span>
    <h3>Comparison Unavailable</h3>
    <p>
      Period-wise comparisons will be available when verified
      organisation report data is connected.
    </p>
  </div>
</div>
      </div>
    )
  }
  
  export default OrganisationReports
  