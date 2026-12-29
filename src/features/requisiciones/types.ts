import type { TipoInsumo } from '@/features/inventario/types'

export type EstadoOrden = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'RECIBIDA'

/** Artículo que se puede pedir (contratos §8): sin saldo ni existencia mínima, que solo ve almacén. */
export type ArticuloRequisicion = { id: number; nombre: string; tipo: TipoInsumo; unidadMedida: string | null }

export type DetalleOrden = {
  id: number
  insumoId: number
  insumoNombre: string
  cantidadPedida: number
  cantidadRecibida: number
}

/** OrdenRequisicionResponse. `aprobadoPor` es la última persona que decidió: quien aprobó, rechazó o recibió. */
export type OrdenRequisicion = {
  id: number
  estado: EstadoOrden
  /** Nombres de usuario. */
  solicitadoPor: string
  aprobadoPor: string | null
  /** Instant ISO-8601, como la fecha de recepción. */
  fechaSolicitud: string
  fechaRecepcion: string | null
  motivoRechazo: string | null
  detalles: DetalleOrden[]
}

export type DecisionOrden =
  | { id: number; accion: 'aprobar' | 'recibir' }
  | { id: number; accion: 'rechazar'; motivo: string }
