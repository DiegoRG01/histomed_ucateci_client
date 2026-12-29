import { createResourceApi } from '@/lib/api-factory'
import { apiClient } from '@/lib/api-client'
import type { PageResponse } from '@/types/pagination'
import type {
  AptitudDonacion,
  CreateEstudianteRequest,
  DatosCriticosResponse,
  EstudianteResponse,
  EstudianteResumenResponse,
} from '../types'

export function searchEstudiantes(filtro: string) {
  return apiClient
    .get<PageResponse<EstudianteResumenResponse>>('/estudiantes', {
      params: { filtro, size: 8 },
    })
    .then((r) => r.data)
}

/** Datos críticos del estudiante (RF-02). Cada lectura queda en la bitácora. */
export function getDatosCriticos(id: number) {
  return apiClient
    .get<DatosCriticosResponse>(`/estudiantes/${id}/datos-criticos`)
    .then((r) => r.data)
}

/** Aptitud para donar sangre (valor agregado); se pide aparte de los datos críticos. */
export function getAptitudDonacion(id: number) {
  return apiClient
    .get<AptitudDonacion>(`/estudiantes/${id}/aptitud-donacion`)
    .then((r) => r.data)
}

/** Datos críticos a partir del token del carné QR. Exige sesión de enfermería y queda en la bitácora. */
export function getCarne(token: string) {
  return apiClient
    .get<DatosCriticosResponse>(`/carne/${encodeURIComponent(token)}`)
    .then((r) => r.data)
}

type ParametrosListado = { filtro?: string; page?: number; size?: number }

export const estudiantesCrudApi = {
  ...createResourceApi<EstudianteResponse, CreateEstudianteRequest>('/estudiantes'),
  /** El listado trae menos datos que el detalle (contratos §3). */
  list: (params: ParametrosListado = {}) =>
    apiClient
      .get<PageResponse<EstudianteResumenResponse>>('/estudiantes', { params })
      .then((r) => r.data),
}
