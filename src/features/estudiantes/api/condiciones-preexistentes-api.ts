import { createResourceApiFlatList } from '@/lib/api-factory'
import type {
  CondicionPreexistenteEstudianteRequest,
  CondicionPreexistenteEstudianteResponse,
} from '../types'

/** Condiciones preexistentes de un estudiante (D-12): /estudiantes/{id}/condiciones-preexistentes. */
export function condicionesPreexistentesApi(estudianteId: number | string) {
  return createResourceApiFlatList<
    CondicionPreexistenteEstudianteResponse,
    CondicionPreexistenteEstudianteRequest
  >(`/estudiantes/${estudianteId}/condiciones-preexistentes`)
}
