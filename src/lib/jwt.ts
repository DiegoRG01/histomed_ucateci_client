import { jwtDecode } from 'jwt-decode'

export type JwtClaims = {
  sub: string
  /**
   * Formato actual del backend: authorities separadas por coma ("ROLE_ENFERMERIA").
   * Se tolera también un arreglo por si el backend cambia el formato.
   */
  roles?: string | string[]
  /** Rol único, si el backend lo emite como claim propio. */
  rol?: string
  iat: number
  exp: number
}

export function decodeJwt(token: string): JwtClaims | null {
  try {
    return jwtDecode<JwtClaims>(token)
  } catch {
    return null
  }
}

export function isExpired(claims: Pick<JwtClaims, 'exp'>): boolean {
  return Date.now() >= claims.exp * 1000
}
