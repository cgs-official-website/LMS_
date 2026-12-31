
import { Navigate, Outlet, useLocation } from 'react-router-dom'

function ProtectedRoute({ allowedRoles = [] }) {
  const location = useLocation()

  // Support both Student/Learner and Teacher/Instructor storage keys
  const token =
    localStorage.getItem('nexoraToken') ||
    localStorage.getItem('nexora_token')

  const savedUser =
    localStorage.getItem('nexoraUser') ||
    localStorage.getItem('nexora_user')

  if (!token || !savedUser) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    )
  }

  let user

  try {
    user = JSON.parse(savedUser)
  } catch {
    localStorage.removeItem('nexoraToken')
    localStorage.removeItem('nexoraUser')
    localStorage.removeItem('nexora_token')
    localStorage.removeItem('nexora_user')

    return <Navigate to="/login" replace />
  }

  const userRoles = Array.isArray(user?.roles)
    ? user.roles
    : []

  const hasAccess = allowedRoles.some((role) =>
    userRoles.includes(role)
  )

  if (!hasAccess) {
    if (userRoles.includes('LEARNER')) {
      return <Navigate to="/learner/dashboard" replace />
    }

    if (userRoles.includes('STUDENT')) {
      return <Navigate to="/student/dashboard" replace />
    }

    if (userRoles.includes('TEACHER')) {
      return <Navigate to="/teacher-dashboard" replace />
    }

    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export default ProtectedRoute
