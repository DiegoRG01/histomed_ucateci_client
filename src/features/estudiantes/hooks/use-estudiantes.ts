import { createCrudHooks } from '@/lib/crud-hooks-factory'
import type { PageResponse } from '@/types/pagination'
import type {
  CreateEstudianteRequest,
  EstudianteResponse,
  EstudianteResumenResponse,
} from '../types'
import { estudiantesCrudApi } from '../api/estudiantes-api'
import { POLITICA_LECTURA_CLINICA } from './use-datos-criticos'

export const useEstudiantes = createCrudHooks<
  EstudianteResponse,
  CreateEstudianteRequest,
  CreateEstudianteRequest,
  PageResponse<EstudianteResumenResponse>
>('estudiantes', estudiantesCrudApi, {
  // La baja cambia la cuenta del estudiante y el alta añade uno que se puede vincular. Lo ve quien es además de
  // administración: con la lista anterior, guardar su cuenta volvería a enviar un rol que ya no tiene.
  invalidarTambien: [['usuarios']],
  politicaLectura: POLITICA_LECTURA_CLINICA,
})
