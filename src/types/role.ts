/**
 * Roles de la tesis (LINEAMIENTOS §2 RF-07): exactamente cuatro. Una cuenta tiene uno o varios y puede hacer lo que
 * permita cualquiera de ellos (D-17). `ADMIN` es el nombre técnico de administración. El orden es el de contratos §13.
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

/**
 * Solo los roles válidos, sin repetir y en el orden de ROLES: dos listas con los mismos roles quedan iguales. Acepta el
 * prefijo «ROLE_» con que el servidor los pone en el token.
 */
export function normalizarRoles(valores: readonly unknown[] | null | undefined): Role[] {
  const nombres = new Set((valores ?? []).map((v) => (typeof v === 'string' ? v.trim().replace(/^ROLE_/, '') : '')))
  return ROLES.filter((rol) => nombres.has(rol))
}

/** Compara dos listas ya normalizadas. */
export function mismosRoles(a: readonly Role[], b: readonly Role[]): boolean {
  return a.length === b.length && a.every((rol, i) => rol === b[i])
}

/** «Enfermería, Almacén». Un código desconocido se muestra tal cual. */
export function etiquetaRoles(roles: readonly string[]): string {
  return roles.map((rol) => (isRole(rol) ? ROL_ETIQUETAS[rol] : rol)).join(', ')
}
