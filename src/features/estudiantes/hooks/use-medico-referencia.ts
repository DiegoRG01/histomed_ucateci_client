import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { releerAlGuardar } from '@/lib/resultado-incierto'
import type { MedicoReferenciaRequest } from '../types'
import { getMedicoReferencia, saveMedicoReferencia } from '../api/medico-referencia-api'
import { CLAVES_ESTUDIANTE } from '../query-keys'
import { POLITICA_LECTURA_CLINICA } from './use-datos-criticos'

export function useMedicoReferencia(estudianteId: number) {
  return useQuery({
    queryKey: CLAVES_ESTUDIANTE.medicoReferencia(estudianteId),
    queryFn: () => getMedicoReferencia(estudianteId),
    ...POLITICA_LECTURA_CLINICA,
  })
}

export function useSaveMedicoReferencia(estudianteId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: MedicoReferenciaRequest) => saveMedicoReferencia(estudianteId, body),
    ...releerAlGuardar(() =>
      queryClient.invalidateQueries({ queryKey: CLAVES_ESTUDIANTE.medicoReferencia(estudianteId) }),
    ),
  })
}
