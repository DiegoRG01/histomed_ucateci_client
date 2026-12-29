import type { EstadoVisita } from '@/features/visitas/types'

/** GET /mi-historia/visitas: lo que el estudiante ve de cada visita suya (contratos §6). */
export type VisitaPropia = {
  id: number
  fechaHora: string // Instant ISO-8601; lo pone el servidor
  motivoConsulta: string
  atencionBrindada: string | null
  estadoVisita: EstadoVisita
}
