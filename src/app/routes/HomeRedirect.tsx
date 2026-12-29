import { Navigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { homePath } from '@/app/permissions'

/** Lleva a cada cuenta a su página de inicio. ProtectedRoute garantiza que tiene algún rol válido. */
export function HomeRedirect() {
  const { user } = useAuth()
  if (!user || user.roles.length === 0) return <Navigate to="/login" replace />
  return <Navigate to={homePath(user.roles)} replace />
}
