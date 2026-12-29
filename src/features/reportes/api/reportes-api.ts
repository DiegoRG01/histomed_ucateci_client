import { apiClient } from '@/lib/api-client'
import { primerDia, ultimoDia, type Periodo } from '../periodo'
import type { MedicamentoMasAdministrado, VisitasPorMes } from '../types'

const LIMITE_MEDICAMENTOS = 10

/** Volumen de visitas por mes (RF-09, contratos §7). Recibe meses. */
export function getVisitasPorMes(p: Periodo) {
  return apiClient.get<VisitasPorMes[]>('/reportes/visitas-por-mes', { params: p }).then((r) => r.data)
}

/** Medicamentos más administrados (RF-09, contratos §7). Recibe días: los que abarcan los mismos meses enteros. */
export function getMedicamentosMasAdministrados(p: Periodo) {
  return apiClient
    .get<MedicamentoMasAdministrado[]>('/reportes/medicamentos-mas-administrados', {
      params: { desde: primerDia(p.desde), hasta: ultimoDia(p.hasta), limite: LIMITE_MEDICAMENTOS },
    })
    .then((r) => r.data)
}
