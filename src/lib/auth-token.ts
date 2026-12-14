import Cookies from 'js-cookie'
import { decodeJwt, isExpired } from './jwt'

const COOKIE_NAME = 'histomed_token'
const PERFIL_COOKIE_NAME = 'histomed_perfil'

/**
 * Cookies de sesión (CA-03, B6): sin `expires`, así que el navegador las borra al cerrarse. El `exp`
 * del token sigue siendo el límite duro (getToken lo comprueba). `sameSite: 'strict'` y, en
 * producción, `secure`. El `path` explícito garantiza que el cierre de sesión borre la misma cookie.
 *
 * El token sigue siendo legible desde JavaScript; pasar a una cookie HttpOnly requiere cambios en el
 * backend y queda diferido (plan, «Diferido a la fase de construcción»).
 */
const COOKIE_OPTIONS: Cookies.CookieAttributes = {
  path: '/',
  sameSite: 'strict',
  secure: import.meta.env.PROD,
}

/**
 * Datos de presentación que devuelve el login (o /auth/me) y que no viajan en el token. No es
 * control de acceso: el backend vuelve a comprobar el rol en cada petición.
 */
export type PerfilSesion = {
  nombreCompleto: string | null
  rol: string | null
  /** Minutos de inactividad que fija el servidor (D-06). */
  inactividadMinutos: number | null
}

export function getToken(): string | null {
  const token = Cookies.get(COOKIE_NAME)
  if (!token) return null
  const claims = decodeJwt(token)
  if (!claims || isExpired(claims)) {
    clearToken()
    return null
  }
  return token
}

/**
 * Token tal como está en la cookie, sin comprobar el vencimiento ni borrarlo. Solo para leer `iat` y
 * `exp` desde el temporizador de inactividad; las peticiones usan getToken.
 */
export function peekToken(): string | null {
  return Cookies.get(COOKIE_NAME) ?? null
}

export function setToken(token: string, perfil?: PerfilSesion): void {
  Cookies.set(COOKIE_NAME, token, COOKIE_OPTIONS)
  if (perfil) {
    setPerfil(perfil)
  } else {
    Cookies.remove(PERFIL_COOKIE_NAME, { path: '/' })
  }
}

export function setPerfil(perfil: PerfilSesion): void {
  Cookies.set(PERFIL_COOKIE_NAME, JSON.stringify(perfil), COOKIE_OPTIONS)
}

export function getPerfil(): PerfilSesion | null {
  const raw = Cookies.get(PERFIL_COOKIE_NAME)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<PerfilSesion>
    const minutos = parsed.inactividadMinutos
    return {
      nombreCompleto: typeof parsed.nombreCompleto === 'string' ? parsed.nombreCompleto : null,
      rol: typeof parsed.rol === 'string' ? parsed.rol : null,
      inactividadMinutos:
        typeof minutos === 'number' && Number.isFinite(minutos) && minutos > 0 ? minutos : null,
    }
  } catch {
    return null
  }
}

export function clearToken(): void {
  Cookies.remove(COOKIE_NAME, { path: '/' })
  Cookies.remove(PERFIL_COOKIE_NAME, { path: '/' })
}
