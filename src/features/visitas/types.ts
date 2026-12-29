export type EstadoVisita = 'EN_ESPERA' | 'EN_ATENCION' | 'ATENDIDO' | 'CANCELADO'

/** Fila de GET /visitas (VisitaResumenResponse): identifica al estudiante, sin datos de salud. */
export type VisitaResumen = {
  id: number
  estudianteId: number
  estudianteMatricula: string
  estudianteNombreCompleto: string
  fechaHora: string // Instant ISO-8601; lo pone el servidor
  estadoVisita: EstadoVisita
  atendidoPor: string | null
}

/** VisitaResponse: detalle, acciones e historial del estudiante. */
export type Visita = VisitaResumen & { motivoConsulta: string; atencionBrindada: string | null }

/** Las alertas se confirman solo después de que el servidor las muestre (RF-06). */
export type VisitaRequest = { estudianteId: number; motivoConsulta: string; alertasConfirmadas?: string[] }
export type AtencionBrindadaRequest = { atencionBrindada: string }

/** AdministracionMedicamentoRequest. Las alertas se confirman solo después de que el servidor las muestre. */
export type AdministracionMedicamentoRequest = {
  medicamentoId: number
  dosis: string
  cantidad: number
  alertasConfirmadas?: string[]
  motivoConfirmacion?: string
}

/** AdministracionMedicamentoResponse: qué, cuándo, cuánto y quién (RF-04). */
export type AdministracionMedicamento = {
  id: number
  visitaId: number
  medicamentoId: number
  medicamentoNombre: string
  dosis: string
  fechaHora: string
  usuario: string
  cantidad: number
  overrideAlergia: boolean
  motivoOverride: string | null
}

export type FiltroEstadoVisita = EstadoVisita | 'TODAS'
