/**
 * Tiempos de la consulta de datos críticos (LINEAMIENTOS §7, punto 1; Anexo 7). Solo para la evaluación y
 * apagado por defecto. No guarda datos del estudiante y no es la bitácora (RF-08).
 */
export type OrigenMedible = 'cabecera' | 'inicio' | 'lista'
export const MOTIVOS_ANULACION = ['Abrió otra historia', 'Interrupción', 'Fallo del sistema'] as const
export type MotivoAnulacion = (typeof MOTIVOS_ANULACION)[number] | 'Se recargó la página'

export type Medicion = {
  /** Código numérico de la persona; nunca su nombre ni su usuario. */
  participante: string
  /** Número del caso sintético en la matriz de pruebas; nunca la matrícula. */
  caso: string
  origen: OrigenMedible
  inicio: string
  fin: string | null
  tiempoMs: number | null
  anulada: MotivoAnulacion | null
}
export type EstadoCronometraje = {
  participante: string | null
  /** Casos que faltan, en el orden del sorteo. Se mide el primero. */
  pendientes: string[]
  /** false durante la práctica y después de anular. */
  armada: boolean
  enCurso: { inicio: string; origen: OrigenMedible } | null
  mediciones: Medicion[]
}

const CLAVE = 'histomed_cronometraje'
const VACIO: EstadoCronometraje = { participante: null, pendientes: [], armada: false, enCurso: null, mediciones: [] }

let crudo: string | null = null
let estado = VACIO
/** Medición empezada en este documento. `t0` es performance.now(): solo vale aquí y una recarga lo pierde. */
let propia: { t0: number; inicio: string } | null = null
const oyentes = new Set<() => void>()

export function cronometrajeActivo(): boolean {
  return import.meta.env.VITE_CRONOMETRAJE === 'true'
}

function leerCrudo(): string | null {
  try {
    return window.localStorage.getItem(CLAVE)
  } catch {
    return null
  }
}

/** Devuelve el mismo objeto mientras no cambie lo guardado (lo exige useSyncExternalStore). */
export function leerCronometraje(): EstadoCronometraje {
  const actual = leerCrudo()
  if (actual !== crudo) {
    crudo = actual
    try {
      estado = actual ? { ...VACIO, ...(JSON.parse(actual) as Partial<EstadoCronometraje>) } : VACIO
    } catch {
      estado = VACIO
    }
  }
  return estado
}

function guardar(nuevo: EstadoCronometraje) {
  if (!cronometrajeActivo()) return
  estado = nuevo
  crudo = JSON.stringify(nuevo)
  try {
    window.localStorage.setItem(CLAVE, crudo)
  } catch {
    // Sin almacenamiento: los datos siguen en memoria hasta cerrar la pestaña.
    crudo = leerCrudo()
  }
  oyentes.forEach((avisar) => avisar())
}

export function suscribirCronometraje(avisar: () => void) {
  oyentes.add(avisar)
  // Otra pestaña de este navegador comparte las mediciones y también las cambia.
  window.addEventListener('storage', avisar)
  return () => {
    oyentes.delete(avisar)
    window.removeEventListener('storage', avisar)
  }
}

function cerrar(e: EstadoCronometraje, fin: Pick<Medicion, 'fin' | 'tiempoMs' | 'anulada'>) {
  propia = null
  const [caso, ...pendientes] = e.pendientes
  if (!e.enCurso || !e.participante || caso === undefined) return
  guardar({
    ...e,
    pendientes,
    enCurso: null,
    armada: e.armada && fin.anulada === null && pendientes.length > 0,
    mediciones: [...e.mediciones, { participante: e.participante, caso, ...e.enCurso, ...fin }],
  })
}

export function prepararSesion(participante: string, pendientes: string[]) {
  propia = null
  guardar({ ...leerCronometraje(), participante, pendientes, armada: false, enCurso: null })
}

export function continuarMediciones() {
  const e = leerCronometraje()
  if (e.participante && e.pendientes.length > 0) guardar({ ...e, armada: true })
}

/** El campo de búsqueda pasó de vacío a tener texto. */
export function iniciarMedicion(origen: OrigenMedible) {
  if (!cronometrajeActivo()) return
  const e = leerCronometraje()
  if (!e.armada || e.enCurso) return
  const inicio = new Date().toISOString()
  propia = { t0: performance.now(), inicio }
  guardar({ ...e, enCurso: { inicio, origen } })
}

/** Los cuatro datos críticos quedaron pintados. */
export function finalizarMedicion() {
  const ahora = performance.now()
  if (!cronometrajeActivo() || propia === null) return
  const { t0, inicio } = propia
  const e = leerCronometraje()
  // En otra pestaña se anuló esta medición y quizá ya empezó la siguiente: este tiempo no es el suyo.
  if (e.enCurso?.inicio !== inicio) {
    propia = null
    return
  }
  cerrar(e, { fin: new Date().toISOString(), tiempoMs: Math.round(ahora - t0), anulada: null })
}

export function anularEnCurso(motivo: MotivoAnulacion) {
  cerrar(leerCronometraje(), { fin: null, tiempoMs: null, anulada: motivo })
}

/** Anula una medición ya terminada (por ejemplo, se abrió otra historia). Conserva su tiempo en el CSV. */
export function anularMedicion(indice: number, motivo: MotivoAnulacion) {
  const e = leerCronometraje()
  guardar({ ...e, mediciones: e.mediciones.map((m, i) => (i === indice ? { ...m, anulada: motivo } : m)) })
}

export function borrarCronometraje() {
  propia = null
  guardar(VACIO)
}

export function medianaMs(mediciones: Medicion[]): number | null {
  const tiempos = mediciones
    .flatMap((m) => (m.anulada === null && m.tiempoMs !== null ? [m.tiempoMs] : []))
    .sort((a, b) => a - b)
  if (tiempos.length === 0) return null
  const mitad = Math.floor(tiempos.length / 2)
  return tiempos.length % 2 ? tiempos[mitad] : (tiempos[mitad - 1] + tiempos[mitad]) / 2
}

/** Columnas de la hoja de registro del Anexo 7 y, después, las marcas de tiempo. Ningún valor lleva comas. */
export function aCsv(mediciones: Medicion[]): string {
  const filas = mediciones.map((m, i) => [
    i + 1, m.participante, m.caso,
    m.tiempoMs === null ? '' : (m.tiempoMs / 1000).toFixed(2),
    m.anulada ? `Anulada: ${m.anulada}` : '',
    m.inicio, m.fin ?? '', m.origen,
  ])
  const cabecera = ['n', 'participante', 'caso_sintetico', 'tiempo_s', 'observaciones', 'inicio', 'fin', 'origen']
  return '\uFEFF' + [cabecera, ...filas].map((f) => f.join(',')).join('\r\n') + '\r\n'
}

// Una medición empezada antes de recargar ya no tiene su t0: se anula, no se pierde.
if (cronometrajeActivo() && leerCronometraje().enCurso) anularEnCurso('Se recargó la página')
