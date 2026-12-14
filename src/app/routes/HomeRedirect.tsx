import { Navigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { homePath } from '@/app/permissions'

/** Lleva a cada rol a su página de inicio. ProtectedRoute garantiza que hay un rol válido. */
export function HomeRedirect() {
  const { user } = useAuth()
  if (!user?.rol) return <Navigate to="/login" replace />
  return <Navigate to={homePath(user.rol)} replace />
}
