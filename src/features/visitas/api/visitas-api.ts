import { apiClient } from '@/lib/api-client'
import type { PageResponse } from '@/types/pagination'
import type {
  AdministracionMedicamento,
  AdministracionMedicamentoRequest,
  AtencionBrindadaRequest,
  FiltroEstadoVisita,
  Visita,
  VisitaRequest,
  VisitaResumen,
} from '../types'

/** Visitas (RF-03, contratos §2). Cada lectura queda en la bitácora (RF-08). */
export function listarVisitas(estado: FiltroEstadoVisita, pagina: number) {
  // En espera y en atención son la cola: sin `sort`, el servidor las da por orden de llegada.
  const ordenDeLlegada = estado === 'EN_ESPERA' || estado === 'EN_ATENCION'
  return apiClient
    .get<PageResponse<VisitaResumen>>('/visitas', {
      params: {
        estado: estado === 'TODAS' ? undefined : estado,
        page: pagina,
        size: 20,
        sort: ordenDeLlegada ? undefined : 'fechaHora,desc',
      },
    })
    .then((r) => r.data)
}

export function getVisita(id: number) {
  return apiClient.get<Visita>(`/visitas/${id}`).then((r) => r.data)
}

/** La visita nace «En espera». No es idempotente: repetirla crea otra visita. 409 si hay alertas sin confirmar. */
export function crearVisita(body: VisitaRequest) {
  return apiClient.post<Visita>('/visitas', body).then((r) => r.data)
}

export function atenderVisita(id: number) {
  return apiClient.post<Visita>(`/visitas/${id}/atender`).then((r) => r.data)
}

export function finalizarVisita(id: number, body: AtencionBrindadaRequest) {
  return apiClient.post<Visita>(`/visitas/${id}/finalizar`, body).then((r) => r.data)
}

/** 409 si la visita ya tiene medicamentos administrados. */
export function cancelarVisita(id: number) {
  return apiClient.post<Visita>(`/visitas/${id}/cancelar`).then((r) => r.data)
}

/** Descuenta el saldo. No es idempotente: repetirla lo administra dos veces. 409 si hay alertas sin confirmar. */
export function administrarMedicamento(visitaId: number, body: AdministracionMedicamentoRequest) {
  return apiClient
    .post<AdministracionMedicamento>(`/visitas/${visitaId}/administraciones`, body)
    .then((r) => r.data)
}

/** Medicamentos administrados en la visita, del primero al último. */
export function listarAdministraciones(visitaId: number) {
  return apiClient
    .get<PageResponse<AdministracionMedicamento>>(`/visitas/${visitaId}/administraciones`, {
      params: { size: 100, sort: 'fechaHora,asc' },
    })
    .then((r) => r.data)
}

/** Visitas del estudiante, de la más reciente a la más antigua (D1). */
export function getHistorialVisitas(estudianteId: number, pagina: number) {
  return apiClient
    .get<PageResponse<Visita>>(`/estudiantes/${estudianteId}/visitas`, {
      params: { page: pagina, size: 5 },
    })
    .then((r) => r.data)
}

/** Medicamentos administrados al estudiante, del más reciente al más antiguo (D1). */
export function getHistorialMedicamentos(estudianteId: number, pagina: number) {
  return apiClient
    .get<PageResponse<AdministracionMedicamento>>(`/estudiantes/${estudianteId}/administraciones`, {
      params: { page: pagina, size: 5 },
    })
    .then((r) => r.data)
}
