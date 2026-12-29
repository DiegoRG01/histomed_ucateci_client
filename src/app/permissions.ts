import type { Role } from '@/types/role'

/**
 * Matriz rol × función del cliente. Refleja LINEAMIENTOS_SOFTWARE.md §3 (v1.1) y las
 * resoluciones del plan de adaptación. Lo que no figura aquí está denegado.
 *
 * Ocultar algo en el cliente no es control de acceso: el backend aplica la misma matriz
 * (Permisos.java) y registra cada denegación en la bitácora.
 */
export const PERMISOS = {
  /** Página de inicio del personal. La cuenta que solo es de estudiante empieza en su historia. */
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

/** Los permisos de una cuenta son la unión de los de sus roles: basta con que uno lo tenga. */
export function puede(roles: readonly Role[] | null | undefined, permiso: Permiso): boolean {
  const permitidos: readonly Role[] = PERMISOS[permiso]
  return (roles ?? []).some((rol) => permitidos.includes(rol))
}

/**
 * Página de inicio de la cuenta: «Inicio» si tiene algún rol del personal; su historia si solo es de estudiante. Nunca
 * apunta a una ruta que la cuenta no pueda abrir. Quien la llama comprueba antes que haya algún rol.
 */
export function homePath(roles: readonly Role[]): string {
  return puede(roles, 'inicio') ? '/inicio' : '/mi-historia'
}
