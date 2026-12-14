import { createResourceApiFlatList } from '@/lib/api-factory'
import type { AlergiaEstudianteRequest, AlergiaEstudianteResponse } from '../types'

/** Alergias de un estudiante: /estudiantes/{id}/alergias (se eligen del catálogo). */
export function alergiasApi(estudianteId: number | string) {
  return createResourceApiFlatList<AlergiaEstudianteResponse, AlergiaEstudianteRequest>(
    `/estudiantes/${estudianteId}/alergias`,
  )
}
