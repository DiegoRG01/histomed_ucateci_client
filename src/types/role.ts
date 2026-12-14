/**
 * Roles de la tesis (LINEAMIENTOS §2 RF-07): exactamente cuatro, uno por usuario.
 * `ADMIN` es el nombre técnico de administración. El rol de consulta del diseño anterior ya no existe.
 */
export const ROLES = ['ADMIN', 'ENFERMERIA', 'ALMACEN', 'ESTUDIANTE'] as const

export type Role = (typeof ROLES)[number]

export const ROL_ETIQUETAS: Record<Role, string> = {
  ADMIN: 'Administración',
  ENFERMERIA: 'Enfermería',
  ALMACEN: 'Almacén',
  ESTUDIANTE: 'Estudiante',
}

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}
