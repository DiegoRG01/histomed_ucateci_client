import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/hooks/useAuth'
import type { ReactNode } from 'react'
import { SinRolValido } from './SinRolValido'
import { rutaDeRetorno } from '@/lib/retorno-login'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, user, huboSesion } = useAuth()
  const location = useLocation()
  if (!isAuthenticated || !user) {
    const desde = rutaDeRetorno(location.pathname)
    return <Navigate to="/login" replace state={desde ? { desde, deOtraSesion: huboSesion } : undefined} />
  }
  if (!user.rol) return <SinRolValido />
  return <>{children}</>
}
