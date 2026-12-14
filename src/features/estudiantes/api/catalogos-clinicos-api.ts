import { apiClient } from '@/lib/api-client'
import type { AlergiaCatalogo, CondicionPreexistenteCatalogo } from '../types'

/** Catálogo de alergias (GET /alergias, lista plana). */
export function listAlergiasCatalogo() {
  return apiClient.get<AlergiaCatalogo[]>('/alergias').then((r) => r.data)
}

/** Catálogo de condiciones preexistentes (D-12; GET /condiciones-preexistentes, lista plana). */
export function listCondicionesPreexistentesCatalogo() {
  return apiClient
    .get<CondicionPreexistenteCatalogo[]>('/condiciones-preexistentes')
    .then((r) => r.data)
}
