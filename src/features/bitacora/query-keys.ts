import type { FiltrosBitacora } from './filtros'

/** Claves de React Query de la bitácora (RF-08). */
export const CLAVES_BITACORA = {
  pagina: (filtros: FiltrosBitacora, pagina: number) => ['bitacora', filtros, pagina] as const,
}
