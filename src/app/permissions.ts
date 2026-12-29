import type { Role } from '@/types/role'

/**
 * Matriz rol × función del cliente. Refleja LINEAMIENTOS_SOFTWARE.md §3 (v1.1) y las
 * resoluciones del plan de adaptación. Lo que no figura aquí está denegado.
 *
 * Ocultar algo en el cliente no es control de acceso: el backend aplica la misma matriz
 * (Permisos.java) y registra cada denegación en la bitácora.
 */
export const PERMISOS = {
  /** Página de inicio del personal. ESTUDIANTE tiene su propia página de aterrizaje. */
  inicio: ['ADMIN', 'ENFERMERIA', 'ALMACEN'],

  // Estudiantes e historia clínica (D-05: administración no abre historias).
  estudiantesBuscarVer: ['ENFERMERIA'],
  estudiantesRegistrar: ['ENFERMERIA'],
  /** Borrado lógico del estudiante (resolución por defecto: pasa a enfermería). */
  estudiantesDesactivar: ['ENFERMERIA'],
  historiaEditar: ['ENFERMERIA'],
  /** Catálogos de carreras y seguros (D-08, resolución por defecto). */
  catalogosEstudiante: ['ENFERMERIA'],
  /** Carné de emergencia con QR (valor agregado): exige sesión de enfermería. */
  carne: ['ENFERMERIA'],
  visitas: ['ENFERMERIA'],
  /** Instrumentación de la evaluación (§7); la ruta solo existe con VITE_CRONOMETRAJE. */
  cronometraje: ['ENFERMERIA'],

  // Medicamentos e inventario (RF-05, D-08).
  catalogoMedicamentosVer: ['ENFERMERIA', 'ALMACEN'],
  inventarioGestionar: ['ALMACEN'],
  catalogosInventario: ['ALMACEN'],
  alertasExistenciaMinima: ['ALMACEN'],

  // Valor agregado (§3 v1.1).
  /** Ver el módulo de campañas de donación: enfermería las gestiona y administración las aprueba. */
  donaciones: ['ENFERMERIA', 'ADMIN'],
  donacionesGestionar: ['ENFERMERIA'],
  donacionesAprobar: ['ADMIN'],
  /** Crear y consultar órdenes de requisición. */
  requisiciones: ['ENFERMERIA', 'ALMACEN', 'ADMIN'],
  /** Aprobar, rechazar y recibir órdenes de requisición. */
  requisicionesAprobar: ['ALMACEN', 'ADMIN'],

  // Administración.
  reportes: ['ADMIN'],
  bitacora: ['ADMIN'],
  usuarios: ['ADMIN'],

  // Estudiante: consulta su propia historia y actualiza sus contactos de emergencia (RF-10).
  miHistoria: ['ESTUDIANTE'],
} as const satisfies Record<string, readonly Role[]>

export type Permiso = keyof typeof PERMISOS

export function puede(rol: Role | null | undefined, permiso: Permiso): boolean {
  if (!rol) return false
  return (PERMISOS[permiso] as readonly Role[]).includes(rol)
}

const HOME_POR_ROL: Record<Role, string> = {
  ADMIN: '/inicio',
  ENFERMERIA: '/inicio',
  ALMACEN: '/inicio',
  ESTUDIANTE: '/mi-historia',
}

/** Página de inicio de cada rol. Nunca apunta a una ruta que el rol no pueda abrir. */
export function homePath(rol: Role): string {
  return HOME_POR_ROL[rol]
}
