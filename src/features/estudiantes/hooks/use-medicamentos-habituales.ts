import { createCrudHooks } from '@/lib/crud-hooks-factory'
import type { MedicamentoHabitualRequest, MedicamentoHabitualResponse } from '../types'
import { medicamentosHabitualesApi } from '../api/medicamentos-habituales-api'
import { CLAVES_ESTUDIANTE } from '../query-keys'
import { POLITICA_LECTURA_CLINICA } from './use-datos-criticos'

export function useMedicamentosHabituales(estudianteId: number) {
  return createCrudHooks<
    MedicamentoHabitualResponse,
    MedicamentoHabitualRequest,
    MedicamentoHabitualRequest,
    MedicamentoHabitualResponse[]
  >(CLAVES_ESTUDIANTE.medicamentosHabituales(estudianteId), medicamentosHabitualesApi(estudianteId), {
    politicaLectura: POLITICA_LECTURA_CLINICA,
  })
}
