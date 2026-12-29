import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/hooks/useAuth'
import type { ReactNode } from 'react'
import { SinRolValido } from './SinRolValido'
import { rutaDeRetorno, type EstadoLogin } from '@/lib/retorno-login'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, user, huboSesion, ultimaCuenta } = useAuth()
  const location = useLocation()
  if (!isAuthenticated || !user) {
    const desde = rutaDeRetorno(location.pathname)
    const estado: EstadoLogin = desde ? { desde, deOtraSesion: huboSesion, cuenta: ultimaCuenta } : null
    return <Navigate to="/login" replace state={estado} />
  }
  if (user.roles.length === 0) return <SinRolValido />
  return <>{children}</>
}
