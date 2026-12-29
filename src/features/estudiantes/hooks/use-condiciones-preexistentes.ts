import { createCrudHooks } from '@/lib/crud-hooks-factory'
import type {
  CondicionPreexistenteEstudianteRequest,
  CondicionPreexistenteEstudianteResponse,
} from '../types'
import { condicionesPreexistentesApi } from '../api/condiciones-preexistentes-api'
import { CLAVES_ESTUDIANTE, clavesDerivadas } from '../query-keys'
import { POLITICA_LECTURA_CLINICA } from './use-datos-criticos'

export function useCondicionesPreexistentes(estudianteId: number) {
  return createCrudHooks<
    CondicionPreexistenteEstudianteResponse,
    CondicionPreexistenteEstudianteRequest,
    CondicionPreexistenteEstudianteRequest,
    CondicionPreexistenteEstudianteResponse[]
  >(
    CLAVES_ESTUDIANTE.condicionesPreexistentes(estudianteId),
    condicionesPreexistentesApi(estudianteId),
    { invalidarTambien: clavesDerivadas(estudianteId), politicaLectura: POLITICA_LECTURA_CLINICA },
  )
}
