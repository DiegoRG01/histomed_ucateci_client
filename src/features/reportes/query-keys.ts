import type { Periodo } from './periodo'

/** Claves de React Query de los reportes (RF-09). `todos` abarca los dos: invalídala para volver a generarlos. */
export const CLAVES_REPORTES = {
  todos: ['reportes'] as const,
  visitasPorMes: (p: Periodo | null) => ['reportes', 'visitas-por-mes', p?.desde, p?.hasta] as const,
  medicamentos: (p: Periodo | null) => ['reportes', 'medicamentos-mas-administrados', p?.desde, p?.hasta] as const,
}
