
import { Navigate, Outlet, useLocation } from 'react-router-dom'

function ProtectedRoute({ allowedRoles = [] }) {
  const location = useLocation()

  const token = localStorage.getItem('nexoraToken')
  const savedUser = localStorage.getItem('nexoraUser')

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

    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export default ProtectedRoute
