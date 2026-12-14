/**
 * Estado de la sesión que no es el token: motivo del último cierre, reloj de actividad compartido
 * entre pestañas y aviso de cierre a las demás pestañas (RNF-06, B6, D-06).
 */

export type MotivoCierre = 'manual' | 'inactividad' | 'expirada' | 'revocada'

const MOTIVOS: readonly MotivoCierre[] = ['manual', 'inactividad', 'expirada', 'revocada']

/** sessionStorage: lo lee la página de inicio de sesión una sola vez. */
const MOTIVO_KEY = 'histomed_logout_reason'
/** localStorage: última actividad del usuario (teclado o puntero), compartida por todas las pestañas. */
const ACTIVIDAD_KEY = 'histomed_last_activity'
/** localStorage: último intento de renovar el token, para no renovar más de una vez por minuto entre pestañas. */
const RENOVACION_KEY = 'histomed_last_renewal_attempt'
/** localStorage: se escribe al cerrar sesión para que las demás pestañas cierren también. */
const CIERRE_KEY = 'histomed_logout'

/** Valor de D-06 si el servidor no lo envía y no hay VITE_INACTIVITY_MINUTES. */
const INACTIVIDAD_MINUTOS_POR_DEFECTO = 15

/** Segundos de aviso antes del cierre por inactividad. */
export const AVISO_INACTIVIDAD_SEGUNDOS = 60

function minutosValidos(valor: unknown): number | null {
  const n = typeof valor === 'string' ? Number(valor) : valor
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null
}

/**
 * Minutos de inactividad antes del cierre. Manda el valor del servidor (`inactividadMinutos` de la
 * respuesta del login); la variable de entorno y los 15 minutos de D-06 son solo el respaldo.
 */
export function minutosInactividad(delServidor?: number | null): number {
  return (
    minutosValidos(delServidor) ??
    minutosValidos(import.meta.env.VITE_INACTIVITY_MINUTES) ??
    INACTIVIDAD_MINUTOS_POR_DEFECTO
  )
}

// El almacenamiento puede no estar disponible (modo privado estricto): ningún fallo aquí debe
// romper la sesión.
function leer(storage: Storage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null
  } catch {
    return null
  }
}

function escribir(storage: Storage | undefined, key: string, valor: string): void {
  try {
    storage?.setItem(key, valor)
  } catch {
    // sin almacenamiento disponible
  }
}

function borrar(storage: Storage | undefined, key: string): void {
  try {
    storage?.removeItem(key)
  } catch {
    // sin almacenamiento disponible
  }
}

const local = typeof window !== 'undefined' ? window.localStorage : undefined
const session = typeof window !== 'undefined' ? window.sessionStorage : undefined

export type CierreRegistrado = {
  motivo: MotivoCierre
  /** Minutos de inactividad aplicados, para explicar el cierre por inactividad. */
  minutos?: number
  /**
   * Mensaje del servidor en el 401 que cerró la sesión. El servidor conoce la causa exacta
   * (inactividad, duración máxima, sesión revocada, cuenta desactivada); se prefiere a la del cliente.
   */
  mensaje?: string
}

function mensajeValido(valor: unknown): string | undefined {
  return typeof valor === 'string' && valor.trim() ? valor.trim().slice(0, 300) : undefined
}

function esMotivo(valor: unknown): valor is MotivoCierre {
  return typeof valor === 'string' && (MOTIVOS as readonly string[]).includes(valor)
}

export function guardarMotivoCierre(cierre: CierreRegistrado): void {
  escribir(session, MOTIVO_KEY, JSON.stringify(cierre))
}

/** Lee el motivo sin borrarlo (seguro dentro de un inicializador de estado). */
export function leerMotivoCierre(): CierreRegistrado | null {
  const raw = leer(session, MOTIVO_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<CierreRegistrado>
    if (!esMotivo(parsed.motivo)) return null
    return {
      motivo: parsed.motivo,
      minutos: minutosValidos(parsed.minutos) ?? undefined,
      mensaje: mensajeValido(parsed.mensaje),
    }
  } catch {
    return null
  }
}

export function borrarMotivoCierre(): void {
  borrar(session, MOTIVO_KEY)
}

export function registrarActividad(momento: number = Date.now()): void {
  escribir(local, ACTIVIDAD_KEY, String(momento))
}

export function leerUltimaActividad(): number | null {
  const n = Number(leer(local, ACTIVIDAD_KEY))
  return Number.isFinite(n) && n > 0 ? n : null
}

export function limpiarActividad(): void {
  borrar(local, ACTIVIDAD_KEY)
  borrar(local, RENOVACION_KEY)
}

export function leerUltimoIntentoRenovacion(): number {
  const n = Number(leer(local, RENOVACION_KEY))
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function registrarIntentoRenovacion(momento: number = Date.now()): void {
  escribir(local, RENOVACION_KEY, String(momento))
}

/** Avisa a las demás pestañas de que la sesión se cerró (el evento `storage` solo llega a las otras). */
export function anunciarCierre(cierre: CierreRegistrado): void {
  escribir(local, CIERRE_KEY, JSON.stringify({ ...cierre, en: Date.now() }))
}

/** Escucha los cierres de sesión hechos en otra pestaña. Devuelve la función que deja de escuchar. */
export function escucharCierreEnOtraPestana(alCerrar: (cierre: CierreRegistrado) => void): () => void {
  function onStorage(event: StorageEvent) {
    if (event.key !== CIERRE_KEY || !event.newValue) return
    try {
      const parsed = JSON.parse(event.newValue) as Partial<CierreRegistrado>
      alCerrar({
        motivo: esMotivo(parsed.motivo) ? parsed.motivo : 'manual',
        minutos: minutosValidos(parsed.minutos) ?? undefined,
        mensaje: mensajeValido(parsed.mensaje),
      })
    } catch {
      alCerrar({ motivo: 'manual' })
    }
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}
