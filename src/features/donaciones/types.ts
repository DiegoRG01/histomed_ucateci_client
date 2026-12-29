import type { GrupoSanguineo } from '@/features/estudiantes/types'

export type EstadoCampania = 'SOLICITADA' | 'ABIERTA' | 'CERRADA' | 'CANCELADA'

/** Donante al que se avisó. `email` no se muestra: no hace falta para gestionar la campaña. */
export type NotificacionCampania = {
  id: number
  estudianteId: number
  estudianteNombre: string
  email: string
  /** Instant ISO-8601. */
  fechaEnvio: string
  exito: boolean
}

/**
 * CampaniaDonacionResponse (contratos §8). Para administración, todo lo del estudiante y los notificados llega en null
 * (D-05). Para enfermería, el listado trae quién es y solo el detalle, el tipo de sangre y los notificados.
 */
export type CampaniaDonacion = {
  id: number
  estudianteObjetivoId: number | null
  estudianteObjetivoNombre: string | null
  grupoSanguineo: GrupoSanguineo | null
  estado: EstadoCampania
  /** Instant ISO-8601, como la fecha de aprobación. */
  fechaSolicitud: string
  fechaAprobacion: string | null
  /** Nombres de usuario. `aprobadaPor` es quien la aprobó o la rechazó. */
  solicitadaPor: string
  aprobadaPor: string | null
  mensaje: string | null
  /** Solo si se rechazó: el estado queda en CANCELADA. */
  motivoRechazo: string | null
  notificaciones: NotificacionCampania[] | null
}

export type DecisionCampania =
  | { id: number; accion: 'aprobar' | 'cerrar' | 'cancelar' }
  | { id: number; accion: 'rechazar'; motivo: string }
