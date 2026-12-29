import { createCrudHooks } from '@/lib/crud-hooks-factory'
import type { AlergiaEstudianteRequest, AlergiaEstudianteResponse } from '../types'
import { alergiasApi } from '../api/alergias-api'
import { CLAVES_ESTUDIANTE, clavesDerivadas } from '../query-keys'
import { POLITICA_LECTURA_CLINICA } from './use-datos-criticos'

export function useAlergias(estudianteId: number) {
  return createCrudHooks<
    AlergiaEstudianteResponse,
    AlergiaEstudianteRequest,
    AlergiaEstudianteRequest,
    AlergiaEstudianteResponse[]
  >(CLAVES_ESTUDIANTE.alergias(estudianteId), alergiasApi(estudianteId), {
    invalidarTambien: clavesDerivadas(estudianteId),
    politicaLectura: POLITICA_LECTURA_CLINICA,
  })
}
