import { queryOptions, useQuery } from '@tanstack/react-query'
import { searchEstudiantes } from '../api/estudiantes-api'
import { MIN_CARACTERES } from '../busqueda'

/** Una sola clave para lo que se busca al escribir y al pulsar Enter: así no se pide dos veces. */
export function opcionesBusqueda(filtro: string) {
  const trimmed = filtro.trim()
  return queryOptions({
    queryKey: ['estudiantes', 'search', trimmed],
    queryFn: () => searchEstudiantes(trimmed),
  })
}

export function useEstudianteSearch(filtro: string) {
  return useQuery({
    ...opcionesBusqueda(filtro),
    enabled: filtro.trim().length >= MIN_CARACTERES,
  })
}
