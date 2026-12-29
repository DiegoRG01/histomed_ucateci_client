import type { BadgeVariant } from '@/components/ui/badge'
import type { EstadoOrden } from './types'

export const ESTADO_ORDEN_LABELS: Record<EstadoOrden, string> = {
  PENDIENTE: 'Pendiente',
  APROBADA: 'Aprobada',
  RECHAZADA: 'Rechazada',
  RECIBIDA: 'Recibida',
}

export const ESTADO_ORDEN_VARIANTES: Record<EstadoOrden, BadgeVariant> = {
  PENDIENTE: 'warning',
  APROBADA: 'info',
  RECHAZADA: 'neutral',
  RECIBIDA: 'success',
}

/** El servidor sustituye `aprobadoPor` al recibir: la etiqueta depende del estado. */
export const DECIDIDA_POR: Record<EstadoOrden, string | null> = {
  PENDIENTE: null,
  APROBADA: 'Aprobada por',
  RECHAZADA: 'Rechazada por',
  RECIBIDA: 'Recibida por',
}
