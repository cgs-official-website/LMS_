
import { Navigate, Outlet } from 'react-router-dom'

function ProtectedOrganisationAdmin() {
  const token = localStorage.getItem('nexoraToken')
  const user = JSON.parse(localStorage.getItem('nexoraUser') || 'null')

  // TEMPORARY UI PREVIEW ONLY
  const previewMode = false

  if (previewMode) {
    return <Outlet />
  }

  if (!token || !user) {
    return <Navigate to="/organisation-admin/login" replace />
  }

  if (!user.roles?.includes('ORGANISATION_ADMIN')) {
    return <Navigate to="/organisation-admin/login" replace />
  }

  return <Outlet />
}

export default ProtectedOrganisationAdmin
