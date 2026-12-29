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
>('estudiantes', estudiantesCrudApi, { politicaLectura: POLITICA_LECTURA_CLINICA })
