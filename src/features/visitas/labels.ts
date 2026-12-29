import type { BadgeVariant } from '@/components/ui/badge'
import type { AdministracionMedicamento, EstadoVisita } from './types'

/** Etiquetas del glosario §12 (C4): nunca se muestran los códigos del backend. */
export const ESTADO_VISITA_LABELS: Record<EstadoVisita, string> = {
  EN_ESPERA: 'En espera',
  EN_ATENCION: 'En atención',
  ATENDIDO: 'Finalizada',
  CANCELADO: 'Cancelada',
}

export const ESTADO_VISITA_VARIANTES: Record<EstadoVisita, BadgeVariant> = {
  EN_ESPERA: 'warning',
  EN_ATENCION: 'info',
  ATENDIDO: 'success',
  CANCELADO: 'neutral',
}

export function esVisitaAbierta(estado: EstadoVisita): boolean {
  return estado === 'EN_ESPERA' || estado === 'EN_ATENCION'
}

/** Hubo una alerta clínica confirmada: toda confirmación al administrar guarda un motivo (D-03). */
export function tuvoAlertaConfirmada(a: AdministracionMedicamento): boolean {
  return a.overrideAlergia || Boolean(a.motivoOverride)
}
