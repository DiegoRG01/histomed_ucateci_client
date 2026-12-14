import { useQuery } from '@tanstack/react-query'
import { getAptitudDonacion } from '../api/estudiantes-api'
import { CLAVES_ESTUDIANTE } from '../query-keys'
import { POLITICA_LECTURA_CLINICA } from './use-datos-criticos'

/** Aptitud para donar sangre (valor agregado): GET /estudiantes/{id}/aptitud-donacion. */
export function useAptitudDonacion(id: number | undefined) {
  return useQuery({
    queryKey: CLAVES_ESTUDIANTE.aptitudDonacion(id ?? 0),
    queryFn: () => getAptitudDonacion(id as number),
    enabled: id !== undefined && Number.isInteger(id) && id > 0,
    ...POLITICA_LECTURA_CLINICA,
  })
}
