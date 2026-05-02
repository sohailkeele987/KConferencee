import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../../hooks/useAuth'
import type { AppRole } from '../../types/auth'

export const ProtectedRoute = ({
  children,
  allowedRoles,
}: {
  children: ReactNode
  allowedRoles?: AppRole[]
}) => {
  const { appUser, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="page-wrap">
        <div className="panel">Checking your access...</div>
      </div>
    )
  }

  if (!appUser) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />
  }

  if (allowedRoles && !allowedRoles.includes(appUser.role)) {
    return <Navigate to="/app/dashboard" replace />
  }

  return <>{children}</>
}
