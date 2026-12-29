import axios, { AxiosHeaders, type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { cuentaActual, getToken, clearToken } from './auth-token'
import { decodeJwt, isExpired } from './jwt'
import type { MotivoCierre } from './sesion'
import type { AlertaClinica } from '@/types/alerta-clinica'

export type ApiError = {
  timestamp: string
  status: number
  error: string
  message: string
  path: string
  fieldErrors?: { field: string; message: string; rejectedValue: unknown }[]
  /**
   * Código estable del servidor. Lo traen los 401 de sesión (SEC-07): SIN_SESION, TOKEN_CADUCADO,
   * SESION_MAXIMA_EXCEDIDA, SESION_REVOCADA, TOKEN_INVALIDO, USUARIO_INEXISTENTE o CUENTA_DESACTIVADA;
   * y las alertas clínicas (RF-06): el 409 ALERTA_CLINICA y el 400 MOTIVO_REQUERIDO.
   */
  codigo?: string
  /** Solo con ALERTA_CLINICA: todas las alertas vigentes. */
  alertas?: AlertaClinica[]
  /** Solo con status 0: se agotó TIEMPO_MAXIMO_MS. No se reintenta (AppProviders). */
  tiempoAgotado?: true
}

/** Textos del cliente para errores sin cuerpo útil del servidor (RNF-08: dicen cómo corregir). */
export const MENSAJES_ERROR = {
  red: 'No se pudo conectar con el servidor. Revise su conexión a la red e intente de nuevo; si el problema continúa, avise a la persona encargada del sistema.',
  /** Un guardado que agotó el tiempo: quizá sí se guardó y repetirlo lo duplicaría. */
  sinConfirmar:
    'El servidor tardó demasiado en responder y no se sabe si el cambio se guardó. Compruébelo antes de repetirlo; si el problema continúa, avise a la persona encargada del sistema.',
  servidor: 'Ocurrió un error en el servidor. Intente de nuevo en unos minutos; si se repite, avise a la persona encargada del sistema.',
  prohibido: 'Su cuenta no tiene permiso para realizar esta acción. Si la necesita para su trabajo, pida a administración que revise sus roles.',
  sesion: 'Su sesión terminó. Inicie sesión de nuevo para continuar.',
  credenciales:
    'Usuario o contraseña incorrectos. Revise ambos campos y que Bloq Mayús esté desactivado, y vuelva a intentarlo.',
} as const

/** La API está en la misma dirección que el cliente: Vite reenvía /api (vite.config.ts, D-14). */
const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1'
/** Sin respuesta en este tiempo, el error llega como status 0, no se reintenta y la pantalla lo dice (RNF-08). */
const TIEMPO_MAXIMO_MS = 15_000

export const apiClient = axios.create({ baseURL, timeout: TIEMPO_MAXIMO_MS })

export const RUTAS_AUTH = {
  login: '/auth/login',
  logout: '/auth/logout',
  renovar: '/auth/renovar',
  me: '/auth/me',
} as const

type UnauthorizedHandler = (motivo: MotivoCierre, mensaje: string) => void

let onUnauthorized: UnauthorizedHandler | null = null
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler
}

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ApiError).status === 'number' &&
    typeof (value as ApiError).message === 'string'
  )
}

apiClient.interceptors.request.use((config) => {
  // Una cabecera explícita (p. ej. el cierre de sesión, que envía el token que está borrando) manda.
  if (config.headers.has('Authorization')) return config
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

function rutaDe(config: InternalAxiosRequestConfig | undefined): string {
  return (config?.url ?? '').split('?')[0]
}

function esRuta(config: InternalAxiosRequestConfig | undefined, ruta: string): boolean {
  return rutaDe(config).endsWith(ruta)
}

function tokenEnviado(config: InternalAxiosRequestConfig | undefined): string {
  const cabecera = AxiosHeaders.from(config?.headers ?? {}).get('Authorization')
  return typeof cabecera === 'string' ? cabecera.replace(/^Bearer\s+/i, '') : ''
}

/** Quien envió la petición cerró la sesión y en este navegador ya entró otra persona. */
function esDeOtraCuenta(config: InternalAxiosRequestConfig | undefined): boolean {
  const token = tokenEnviado(config)
  const remitente = token ? decodeJwt(token)?.sub : null
  const actual = cuentaActual()
  return !!remitente && !!actual && remitente !== actual
}

/**
 * La respuesta no es de quien usa ahora el navegador: no se le muestra, no se guarda en su sesión y no lanza la siguiente
 * llamada de una acción en varios pasos, que saldría (y quedaría en la bitácora) a su nombre. La promesa no termina, así que
 * tampoco sale un aviso; AuthProvider ya vació la caché de quien la esperaba. Las rutas de sesión sí la rechazan:
 * AuthProvider espera su final.
 */
function descartar(config: InternalAxiosRequestConfig | undefined): Promise<never> {
  return Object.values(RUTAS_AUTH).some((ruta) => esRuta(config, ruta))
    ? Promise.reject(new axios.CanceledError('La sesión cambió'))
    : new Promise<never>(() => undefined)
}

/** Códigos de 401 del servidor (SEC-07) que indican una sesión vencida y no revocada. */
const CODIGOS_SESION_VENCIDA = new Set(['SIN_SESION', 'TOKEN_CADUCADO', 'SESION_MAXIMA_EXCEDIDA'])
/** Códigos de 401 del servidor que indican que la sesión se revocó o la cuenta cambió. */
const CODIGOS_SESION_REVOCADA = new Set([
  'SESION_REVOCADA',
  'TOKEN_INVALIDO',
  'USUARIO_INEXISTENTE',
  'CUENTA_DESACTIVADA',
])

/**
 * Por qué terminó la sesión ante un 401. Manda el `codigo` del servidor (SEC-07). Sin él, se
 * deduce del token que se envió: si ya había vencido (o no se envió porque había vencido),
 * «expirada»; si seguía vigente, el servidor lo revocó (logout en otro equipo, cuenta desactivada o
 * cambio de roles).
 */
function motivoDel401(config: InternalAxiosRequestConfig | undefined, codigo?: string): MotivoCierre {
  if (codigo && CODIGOS_SESION_VENCIDA.has(codigo)) return 'expirada'
  if (codigo && CODIGOS_SESION_REVOCADA.has(codigo)) return 'revocada'
  if (esRuta(config, RUTAS_AUTH.renovar)) return 'expirada'
  const token = tokenEnviado(config)
  if (!token) return 'expirada'
  const claims = decodeJwt(token)
  if (!claims || isExpired(claims)) return 'expirada'
  return 'revocada'
}

function agotoElTiempo(error: AxiosError): boolean {
  return error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT'
}

function esLectura(error: AxiosError): boolean {
  return (error.config?.method ?? 'get').toLowerCase() === 'get'
}

function normalizar(error: AxiosError): ApiError {
  const config = error.config
  const base = {
    timestamp: new Date().toISOString(),
    path: rutaDe(config),
  }
  const response = error.response
  if (!response) {
    const tiempoAgotado = agotoElTiempo(error)
    return {
      ...base,
      status: 0,
      error: 'Sin conexión',
      // Si la petición cambiaba datos, el servidor pudo guardarlos igualmente.
      message: tiempoAgotado && !esLectura(error) ? MENSAJES_ERROR.sinConfirmar : MENSAJES_ERROR.red,
      ...(tiempoAgotado ? { tiempoAgotado } : {}),
    }
  }
  const data = response.data
  const status = response.status
  if (isApiError(data) && data.message.trim()) {
    return { ...data, status }
  }
  const parcial = (typeof data === 'object' && data !== null ? data : {}) as Partial<ApiError>
  const message =
    status === 403
      ? MENSAJES_ERROR.prohibido
      : status === 401
        ? esRuta(config, RUTAS_AUTH.login)
          ? MENSAJES_ERROR.credenciales
          : MENSAJES_ERROR.sesion
        : status >= 500
          ? MENSAJES_ERROR.servidor
          : `La solicitud no se pudo completar (código ${status}). Revise los datos e intente de nuevo.`
  return {
    ...base,
    ...parcial,
    status,
    error: parcial.error ?? response.statusText ?? '',
    message,
  }
}

/**
 * Normalización única de errores (CA-04): toda promesa rechazada por apiClient entrega un ApiError
 * con `status` (0 si no hubo respuesta) y un `message` en español que dice cómo seguir.
 * - 401 fuera del login y del logout: borra el token y avisa a AuthProvider con el motivo.
 * - 403: no cierra la sesión.
 * - Las cancelaciones (React Query al desmontar o al cerrar sesión) se dejan pasar tal cual.
 * - Si ya entró otra cuenta, la respuesta se descarta: tampoco un 401 de la anterior cierra la sesión de la nueva.
 */
apiClient.interceptors.response.use(
  (response) => (esDeOtraCuenta(response.config) ? descartar(response.config) : response),
  (error: unknown) => {
    if (axios.isCancel(error) || !axios.isAxiosError(error)) {
      return Promise.reject(error)
    }
    if (esDeOtraCuenta(error.config)) return descartar(error.config)
    const apiError = normalizar(error)
    if (
      apiError.status === 401 &&
      !esRuta(error.config, RUTAS_AUTH.login) &&
      !esRuta(error.config, RUTAS_AUTH.logout)
    ) {
      const motivo = motivoDel401(error.config, apiError.codigo)
      clearToken()
      onUnauthorized?.(motivo, apiError.message)
    }
    return Promise.reject(apiError)
  },
)
