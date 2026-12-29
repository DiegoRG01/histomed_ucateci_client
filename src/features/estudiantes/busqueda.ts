import type { PageResponse } from '@/types/pagination'
import type { EstudianteResumenResponse } from './types'

export const MIN_CARACTERES = 2
export type OrigenBusqueda = 'cabecera' | 'inicio' | 'lista' | 'visita' | 'campania'

/** Quita los espacios de los extremos y junta los internos: «Ana   Prueba» → «Ana Prueba». */
export function normalizarFiltro(valor: string) {
  return valor.trim().replace(/\s+/g, ' ')
}

/** A quién abre Enter sin elegir en la lista: la matrícula exacta o la única coincidencia. Con dudas, a nadie. */
export function coincidenciaUnica(pagina: PageResponse<EstudianteResumenResponse>, filtro: string) {
  const exacta = pagina.content.find((e) => e.matricula.toLowerCase() === filtro.toLowerCase())
  return exacta ?? (pagina.totalElements === 1 ? pagina.content[0] : undefined)
}
