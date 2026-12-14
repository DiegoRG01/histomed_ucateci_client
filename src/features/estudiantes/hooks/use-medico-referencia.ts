import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { MedicoReferenciaRequest } from '../types'
import { getMedicoReferencia, saveMedicoReferencia } from '../api/medico-referencia-api'
import { CLAVES_ESTUDIANTE } from '../query-keys'

export function useMedicoReferencia(estudianteId: number) {
  return useQuery({
    queryKey: CLAVES_ESTUDIANTE.medicoReferencia(estudianteId),
    queryFn: () => getMedicoReferencia(estudianteId),
  })
}

export function useSaveMedicoReferencia(estudianteId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: MedicoReferenciaRequest) => saveMedicoReferencia(estudianteId, body),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: CLAVES_ESTUDIANTE.medicoReferencia(estudianteId) }),
  })
}
