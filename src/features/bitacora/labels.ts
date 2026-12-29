import type { AccionAuditoria, ResultadoAuditoria } from './types'

export const ACCION_LABELS: Record<AccionAuditoria, string> = {
  LECTURA: 'Consulta',
  CREAR: 'Creación',
  ACTUALIZAR: 'Modificación',
  ELIMINAR: 'Eliminación',
  ACCESO_DENEGADO: 'Acceso denegado',
}

export const RESULTADO_LABELS: Record<ResultadoAuditoria, string> = {
  PERMITIDO: 'Permitido',
  DENEGADO: 'Denegado',
  FALLIDO: 'Fallido',
}

/** Los 23 valores de RecursoAuditoria del servidor, con los términos de la §12. */
export const RECURSO_LABELS = {
  HISTORIA: 'Historia clínica',
  DATOS_CRITICOS: 'Datos críticos',
  APTITUD_DONACION: 'Aptitud para donar',
  ALERGIA: 'Alergia',
  CONDICION_PREEXISTENTE: 'Condición preexistente',
  CONTACTO_EMERGENCIA: 'Contacto de emergencia',
  MEDICAMENTO_HABITUAL: 'Medicamento habitual',
  MEDICO_REFERENCIA: 'Médico de referencia',
  VISITA: 'Visita',
  ADMINISTRACION_MEDICAMENTO: 'Administración de medicamento',
  REACCION_ADVERSA: 'Reacción adversa',
  EXTRACCION_HOSPITALARIA: 'Extracción hospitalaria',
  CARNE: 'Carné de emergencia',
  USUARIO: 'Usuario',
  SESION: 'Sesión',
  BITACORA: 'Bitácora de auditoría',
  REPORTE: 'Reporte',
  INVENTARIO: 'Inventario',
  MEDICAMENTO: 'Medicamento',
  REQUISICION: 'Requisición',
  CAMPANIA_DONACION: 'Campaña de donación',
  CATALOGO: 'Catálogo',
  OTRO: 'Otro',
} as const

export function etiqueta(mapa: Record<string, string>, valor: string): string {
  return mapa[valor] ?? valor
}
