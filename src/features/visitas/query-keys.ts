import type { FiltroEstadoVisita } from './types'

/** Claves de React Query de las visitas. El historial de un estudiante cuelga de CLAVES_ESTUDIANTE. */
export const CLAVES_VISITA = {
  listas: ['visitas', 'lista'] as const,
  lista: (estado: FiltroEstadoVisita, pagina: number) => ['visitas', 'lista', estado, pagina] as const,
  /** Prefijo de las administraciones: para refrescar solo la visita, invalida con `exact: true`. */
  visita: (id: number) => ['visitas', id] as const,
  administraciones: (id: number) => ['visitas', id, 'administraciones'] as const,
  /** De la mutación, no de una consulta: permite saber si hay una administración guardándose en la visita. */
  administrar: (id: number) => ['visitas', id, 'administrar'] as const,
  /** También de la mutación: hay una visita de ese estudiante guardándose. */
  registrar: (estudianteId: number) => ['visitas', 'registrar', estudianteId] as const,
}
