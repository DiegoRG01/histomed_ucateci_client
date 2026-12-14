export type LoginRequest = {
  username: string
  password: string
}

/**
 * Respuesta de POST /auth/login y POST /auth/renovar (JwtAuthResponse, SEC-07). GET /auth/me usa el
 * mismo tipo con `token` nulo. Los campos nuevos se marcan opcionales para tolerar un backend que
 * todavía no los envíe.
 */
export type LoginResponse = {
  token: string
  tokenType: 'Bearer'
  username: string
  nombreCompleto?: string | null
  /** Rol único (contrato nuevo del backend). */
  rol?: string | null
  /** Contrato de transición: arreglo de un solo elemento. */
  roles?: string[] | null
  /**
   * Vencimiento del token (ISO-8601, UTC), campo `expiresAt` de JwtAuthResponse. Informativo: el
   * cliente usa el `exp` del token.
   */
  expiresAt?: string | null
  /** Minutos de inactividad antes del cierre de sesión (D-06), fijados por el servidor. */
  inactividadMinutos?: number | null
}

/** Respuesta de GET /auth/me: sin token; incluye el vínculo con el estudiante si el rol es ESTUDIANTE. */
export type PerfilResponse = Omit<LoginResponse, 'token'> & {
  token?: string | null
  estudianteId?: number | null
}
