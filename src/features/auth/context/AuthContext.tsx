import { createContext } from 'react'
import type { Role } from '@/types/role'
import type { MotivoCierre } from '@/lib/sesion'
import type { LoginResponse } from '../types'

/**
 * Usuario de la sesión, con uno o varios roles (RF-07, D-17) en el orden de ROLES. La lista está vacía cuando ni la
 * respuesta del servidor ni el token traen un rol válido: ProtectedRoute muestra entonces un mensaje en lugar del menú.
 * Compruébelo con `roles.length`: una lista vacía cuenta como verdadera, y `!roles` nunca lo detecta.
 */
export type AuthUser = {
  username: string
  nombreCompleto: string | null
  roles: readonly Role[]
}

export type AuthContextValue = {
  user: AuthUser | null
  isAuthenticated: boolean
  /** En esta pestaña ya hubo una sesión desde que se abrió la dirección. Lo usa ProtectedRoute (ver retorno-login). */
  huboSesion: boolean
  /** Usuario de la última sesión de esta pestaña; `null` si no se sabe o si la cerró a mano. Mismo uso que `huboSesion`. */
  ultimaCuenta: string | null
  /** Minutos de inactividad antes del cierre (D-06), según el servidor. */
  inactividadMinutos: number
  /** Abre la sesión y devuelve quién entró. */
  setSession: (response: LoginResponse) => AuthUser | null
  /**
   * Cierra la sesión: avisa al servidor (mejor esfuerzo), borra el token y la caché de consultas y
   * guarda el motivo para la página de inicio de sesión (CA-05).
   */
  logout: (motivo?: MotivoCierre) => void
  /**
   * Pide un token nuevo (POST /auth/renovar). Solo para actividad del usuario; devuelve si se renovó.
   */
  renovarSesion: () => Promise<boolean>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
