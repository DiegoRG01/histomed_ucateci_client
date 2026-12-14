import { apiClient } from '@/lib/api-client'
import type { PageResponse } from '@/types/pagination'
import type { EstudianteResponse } from '@/features/estudiantes/types'
import type { AlertaExistenciaMinima } from '@/features/inventario/types'
import type {
  DistribucionGrupoSanguineoReporteResponse,
  VisitasPorCarreraReporteResponse,
} from '../types'

/** Artículos con saldo igual o inferior a su existencia mínima (solo almacén, RF-05). */
export function getAlertasExistenciaMinima() {
  return apiClient
    .get<AlertaExistenciaMinima[]>('/insumos/alertas-existencia-minima')
    .then((r) => r.data)
}

export function getDistribucionGrupoSanguineo() {
  return apiClient
    .get<DistribucionGrupoSanguineoReporteResponse[]>('/reportes/distribucion-grupo-sanguineo')
    .then((r) => r.data)
}

export function getVisitasPorCarrera() {
  return apiClient
    .get<VisitasPorCarreraReporteResponse[]>('/reportes/visitas-por-carrera')
    .then((r) => r.data)
}

export function getTotalEstudiantes() {
  return apiClient
    .get<PageResponse<EstudianteResponse>>('/estudiantes', { params: { size: 1 } })
    .then((r) => r.data)
}
