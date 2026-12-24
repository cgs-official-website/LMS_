
import { Navigate, Outlet } from 'react-router-dom'

function ProtectedRoute({ allowedRoles }) {
  const token = localStorage.getItem('nexora_token')
  const storedUser = localStorage.getItem('nexora_user')

  if (!token || !storedUser) {
    return <Navigate to="/login" replace />
  }

  let user

  try {
    user = JSON.parse(storedUser)
  } catch {
    localStorage.removeItem('nexora_token')
    localStorage.removeItem('nexora_user')
    return <Navigate to="/login" replace />
  }

  const userRoles = Array.isArray(user.roles) ? user.roles : []

  const hasPermission = allowedRoles.some((role) =>
    userRoles.includes(role)
  )

  if (!hasPermission) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export default ProtectedRoute
