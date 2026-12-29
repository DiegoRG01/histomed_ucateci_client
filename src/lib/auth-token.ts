import Cookies from 'js-cookie'
import { decodeJwt, isExpired } from './jwt'

const COOKIE_NAME = 'histomed_token'
const PERFIL_COOKIE_NAME = 'histomed_perfil'

/**
 * Cookies de sesión (CA-03, B6): sin `expires`, así que el navegador las borra al cerrarse. El `exp` del token sigue siendo
 * el límite duro (getToken lo comprueba). El `path` explícito garantiza que el cierre de sesión borre la misma cookie.
 *
 * `secure` depende de cómo se abrió la página, no de la compilación: en la evaluación se sirve por http en la red local
 * (D-14) y el navegador descarta una cookie `Secure` que llega por http. Por http, el token y las contraseñas viajan sin
 * cifrar: solo es aceptable en esa red, con datos sintéticos y cuentas de evaluación. Con datos reales hace falta https.
 *
 * El token sigue siendo legible desde JavaScript; pasar a una cookie HttpOnly requiere cambios en el backend.
 */
export function opcionesCookie(protocolo: string = window.location.protocol): Cookies.CookieAttributes {
  return { path: '/', sameSite: 'strict', secure: protocolo === 'https:' }
}

/**
 * Datos de presentación que devuelve el login (o /auth/me) y que no viajan en el token. No es
 * control de acceso: el backend vuelve a comprobar los roles en cada petición.
 */
export type PerfilSesion = {
  nombreCompleto: string | null
  /** null: no se sabe, por ejemplo con la cookie de una versión anterior. Mandan entonces los del token. */
  roles: string[] | null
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

/** Usuario del token de la cookie, también si ya venció; `null` sin sesión. */
export function cuentaActual(): string | null {
  const token = peekToken()
  return (token && decodeJwt(token)?.sub) || null
}

/**
 * Para una respuesta que puede llegar tarde: devuelve una función que dice si sigue abierta la sesión de la misma cuenta.
 * Si no, su resultado no se muestra ni se descarga: lo recibiría otra persona. Se compara el usuario y no el token, que
 * cambia al renovarse.
 */
export function recordarCuenta(): () => boolean {
  const cuenta = cuentaActual()
  return () => cuentaActual() === cuenta
}

export function setToken(token: string, perfil?: PerfilSesion): void {
  Cookies.set(COOKIE_NAME, token, opcionesCookie())
  if (perfil) {
    setPerfil(perfil)
  } else {
    Cookies.remove(PERFIL_COOKIE_NAME, { path: '/' })
  }
}

export function setPerfil(perfil: PerfilSesion): void {
  Cookies.set(PERFIL_COOKIE_NAME, JSON.stringify(perfil), opcionesCookie())
}

export function getPerfil(): PerfilSesion | null {
  const raw = Cookies.get(PERFIL_COOKIE_NAME)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<PerfilSesion>
    const minutos = parsed.inactividadMinutos
    return {
      nombreCompleto: typeof parsed.nombreCompleto === 'string' ? parsed.nombreCompleto : null,
      roles: Array.isArray(parsed.roles) ? parsed.roles.filter((r) => typeof r === 'string') : null,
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
