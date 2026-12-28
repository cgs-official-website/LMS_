
import OrganisationExportButton from '../components/OrganisationExportButton'

function OrganisationAcademicManagement() {
  return (
    <div className="org-dashboard">
      <div className="org-dashboard-heading org-reports-heading">
        <div>
          <p className="org-login-label">ACADEMIC</p>
          <h1>Academic Management</h1>
          <p>Overview of your organisation's academic activities.</p>
        </div>

        <OrganisationExportButton
          data={[]}
          fileName="academic-management"
        />
      </div>

      <div className="org-department-statistics">
        <h2>📊 Academic Overview</h2>
        <p>Monitor your organisation's academic structure.</p>

        <div className="org-department-grid">
          {[
            ['🏢', 'Total Departments'],
            ['👥', 'Total Batches'],
            ['🏫', 'Total Classes'],
            ['📚', 'Total Courses'],
          ].map(([icon, title]) => (
            <div className="org-department-card" key={title}>
              <span>{icon}</span>
              <h3>{title}</h3>
              <p>Academic overview information</p>
            </div>
          ))}
        </div>
      </div>

      <div className="org-academic-calendar">
        <h2>📅 Academic Calendar</h2>
        <p>Keep track of important academic events and schedules.</p>

        <div className="org-calendar-grid">
          <div className="org-calendar-item">
            <span>📝</span>
            <h3>Examinations</h3>
            <p>Manage examination schedules.</p>
          </div>

          <div className="org-calendar-item">
            <span>📚</span>
            <h3>Course Deadlines</h3>
            <p>Track course completion deadlines.</p>
          </div>

          <div className="org-calendar-item">
            <span>🎓</span>
            <h3>Academic Events</h3>
            <p>Organise academic activities and events.</p>
          </div>
        </div>

        <p className="org-calendar-note">
          Calendar events will appear when academic data is connected.
        </p>
      </div>

      <div className="org-course-progress">
        <h2>📈 Course Progress Overview</h2>
        <p>Monitor learning progress across your organisation.</p>

        <div className="org-progress-grid">
          <div className="org-progress-card">
            <h3>Not Started</h3>
            <p>Course statistics will appear here.</p>
          </div>

          <div className="org-progress-card">
            <h3>In Progress</h3>
            <p>Course statistics will appear here.</p>
          </div>

          <div className="org-progress-card">
            <h3>Completed</h3>
            <p>Course statistics will appear here.</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrganisationAcademicManagement
