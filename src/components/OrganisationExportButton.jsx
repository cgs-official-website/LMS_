
import { exportCSV } from '../utils/exportCSV'

function OrganisationExportButton({ data = [], fileName = 'organisation-data' }) {
  const hasData = Array.isArray(data) && data.length > 0

  return (
    <button
      className="org-export-button"
      onClick={() => exportCSV(data, fileName)}
      disabled={!hasData}
      title={!hasData ? 'No records available to export yet' : 'Export CSV'}
    >
      📥 Export to Excel
    </button>
  )
}

export default OrganisationExportButton
