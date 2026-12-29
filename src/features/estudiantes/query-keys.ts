/**
 * Claves de React Query de la historia clínica. Todo cuelga de `['estudiantes', id]`, así que
 * invalidar esa clave refresca la historia completa del estudiante. Las secciones, en cambio,
 * invalidan solo su lista, los datos críticos y la aptitud para donar: cada lectura clínica queda
 * en la bitácora (RF-08) y no conviene repetir lecturas que no cambiaron.
 */
export const CLAVES_ESTUDIANTE = {
  estudiante: (id: number) => ['estudiantes', id] as const,
  datosCriticos: (id: number) => ['estudiantes', id, 'datos-criticos'] as const,
  aptitudDonacion: (id: number) => ['estudiantes', id, 'aptitud-donacion'] as const,
  alergias: (id: number) => ['estudiantes', id, 'alergias'] as const,
  condicionesPreexistentes: (id: number) => ['estudiantes', id, 'condiciones-preexistentes'] as const,
  contactos: (id: number) => ['estudiantes', id, 'contactos'] as const,
  medicamentosHabituales: (id: number) => ['estudiantes', id, 'medicamentos-habituales'] as const,
  medicoReferencia: (id: number) => ['estudiantes', id, 'medico-referencia'] as const,
  visitas: (id: number) => ['estudiantes', id, 'visitas'] as const,
  administraciones: (id: number) => ['estudiantes', id, 'administraciones'] as const,
  carne: (token: string) => ['carne', token] as const,
  catalogoAlergias: ['catalogos', 'alergias'] as const,
  catalogoCondicionesPreexistentes: ['catalogos', 'condiciones-preexistentes'] as const,
}

/** Lo que cambia cuando se edita una sección que forma parte de los datos críticos. */
export function clavesDerivadas(id: number) {
  return [CLAVES_ESTUDIANTE.datosCriticos(id), CLAVES_ESTUDIANTE.aptitudDonacion(id)]
}
