
import './assessment-management.css'

function AssessmentManagement() {
  return (
    <div className="assessment-management">
      <div className="assessment-page-header">
        <div>
          <span className="assessment-eyebrow">ACADEMIC MONITORING</span>
          <h1>Assessment Management</h1>
          <p>
            Monitor assessments, student performance and teacher activity
            across your organisation.
          </p>
        </div>
      </div>

      <div className="assessment-overview-grid">
        <div className="assessment-overview-card">
          <span>Total Assessments</span>
          <h2>--</h2>
          <p>Across your organisation</p>
        </div>

        <div className="assessment-overview-card">
          <span>Upcoming Assessments</span>
          <h2>--</h2>
          <p>Scheduled assessments</p>
        </div>

        <div className="assessment-overview-card">
          <span>Completed Assessments</span>
          <h2>--</h2>
          <p>Assessments completed</p>
        </div>

        <div className="assessment-overview-card">
          <span>Pending Evaluations</span>
          <h2>--</h2>
          <p>Awaiting evaluation</p>
        </div>
      </div>

      <div className="assessment-content-card">
  <div className="assessment-section-header">
    <div>
      <h2>All Assessments</h2>
      <p>Monitor assessments across your organisation.</p>
    </div>
    <span className="assessment-count">0 Assessments</span>
  </div>
  <div className="assessment-toolbar">
  <input
    type="text"
    placeholder="Search assessment, course or teacher..."
    className="assessment-search"
  />

  <select className="assessment-filter">
    <option value="all">All Types</option>
    <option value="Assignment">Assignment</option>
    <option value="Quiz">Quiz</option>
    <option value="Examination">Examination</option>
    <option value="Practical">Practical</option>
  </select>

  <select className="assessment-filter">
    <option value="all">All Status</option>
    <option value="Upcoming">Upcoming</option>
    <option value="Completed">Completed</option>
    <option value="Pending">Pending</option>
  </select>
</div>

  <div className="assessment-table-wrapper">
    <table className="assessment-table">
      <thead>
        <tr>
          <th>Assessment</th>
          <th>Course</th>
          <th>Teacher</th>
          <th>Type</th>
          <th>Due Date</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td colSpan="6" className="assessment-empty">
            No assessment records available yet.
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
<div className="assessment-content-card assessment-performance-section">
  <div className="assessment-section-header">
    <div>
      <h2>Student Performance</h2>
      <p>Monitor student assessment results and progress.</p>
    </div>
  </div>

  <div className="assessment-table-wrapper">
    <table className="assessment-table">
      <thead>
        <tr>
          <th>Student Name</th>
          <th>Course</th>
          <th>Assessments</th>
          <th>Average Score</th>
          <th>Performance</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td colSpan="5" className="assessment-empty">
            Student performance records will appear here after integration.
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
<div className="assessment-content-card assessment-performance-section">
  <div className="assessment-section-header">
    <div>
      <h2>Teacher Activity</h2>
      <p>Monitor assessment activity across your teaching staff.</p>
    </div>
  </div>

  <div className="assessment-table-wrapper">
    <table className="assessment-table">
      <thead>
        <tr>
          <th>Teacher Name</th>
          <th>Department</th>
          <th>Assessments Created</th>
          <th>Completed</th>
          <th>Pending Evaluation</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td colSpan="5" className="assessment-empty">
            Teacher activity records will appear here after integration.
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
<div className="assessment-content-card">
  <div className="assessment-section-header">
    <div>
      <h2>Results & Reports</h2>
      <p>Organisation-wide assessment performance insights.</p>
    </div>
    <span className="assessment-count">Analytics</span>
  </div>

  <div className="assessment-report-grid">
    <div className="assessment-report-card">
      <span>Overall Performance</span>
      <h3>--</h3>
      <p>Average student score</p>
    </div>

    <div className="assessment-report-card">
      <span>Completion Rate</span>
      <h3>--</h3>
      <p>Assessment completion</p>
    </div>

    <div className="assessment-report-card">
      <span>Class Performance</span>
      <h3>--</h3>
      <p>Class-wise comparison</p>
    </div>
  </div>

  <p className="assessment-report-note">
    Performance analytics will be available after backend integration.
  </p>
</div>
    </div>
  )
}

export default AssessmentManagement
