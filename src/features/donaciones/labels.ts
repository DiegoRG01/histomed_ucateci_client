import type { BadgeVariant } from '@/components/ui/badge'
import type { CampaniaDonacion, EstadoCampania } from './types'

export const ESTADO_CAMPANIA_LABELS: Record<EstadoCampania, string> = {
  SOLICITADA: 'Solicitada',
  ABIERTA: 'Abierta',
  CERRADA: 'Cerrada',
  CANCELADA: 'Cancelada',
}

export const ESTADO_CAMPANIA_VARIANTES: Record<EstadoCampania, BadgeVariant> = {
  SOLICITADA: 'warning',
  ABIERTA: 'info',
  CERRADA: 'success',
  CANCELADA: 'neutral',
}

/** El servidor guarda un rechazo como CANCELADA con motivo: se muestra lo que de verdad pasó. */
export function etiquetaCampania({ estado, motivoRechazo }: Pick<CampaniaDonacion, 'estado' | 'motivoRechazo'>): string {
  return estado === 'CANCELADA' && motivoRechazo ? 'Rechazada' : ESTADO_CAMPANIA_LABELS[estado]
}
