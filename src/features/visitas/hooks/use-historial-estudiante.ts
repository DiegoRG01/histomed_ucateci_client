import { useQuery } from '@tanstack/react-query'
import { POLITICA_LECTURA_CLINICA } from '@/features/estudiantes/hooks/use-datos-criticos'
import { CLAVES_ESTUDIANTE } from '@/features/estudiantes/query-keys'
import { getHistorialMedicamentos, getHistorialVisitas } from '../api/visitas-api'
import { esVisitaAbierta } from '../labels'

/** Visitas del estudiante, de la más reciente a la más antigua (RF-03, D1): GET /estudiantes/{id}/visitas. */
export function useHistorialVisitas(estudianteId: number | undefined, pagina: number) {
  const id = estudianteId ?? 0
  return useQuery({
    queryKey: [...CLAVES_ESTUDIANTE.visitas(id), pagina],
    queryFn: () => getHistorialVisitas(id, pagina),
    enabled: estudianteId !== undefined,
    // Al pasar de página se conserva la anterior mientras llega la nueva; nunca la de otro estudiante.
    placeholderData: (previa, consulta) => (consulta?.queryKey[1] === id ? previa : undefined),
    ...POLITICA_LECTURA_CLINICA,
  })
}

/** Medicamentos administrados al estudiante (RF-04, D1): GET /estudiantes/{id}/administraciones. */
export function useHistorialMedicamentos(estudianteId: number | undefined, pagina: number) {
  const id = estudianteId ?? 0
  return useQuery({
    queryKey: [...CLAVES_ESTUDIANTE.administraciones(id), pagina],
    queryFn: () => getHistorialMedicamentos(id, pagina),
    enabled: estudianteId !== undefined,
    placeholderData: (previa, consulta) => (consulta?.queryKey[1] === id ? previa : undefined),
    ...POLITICA_LECTURA_CLINICA,
  })
}

/** Visita sin finalizar del estudiante. Comparte la consulta con la primera página del historial: no pide nada más. */
export function useVisitaAbierta(estudianteId: number | undefined) {
  const consulta = useHistorialVisitas(estudianteId, 0)
  const abierta = consulta.data?.content.find((v) => esVisitaAbierta(v.estadoVisita)) ?? null
  // Sin el error, un fallo parecería «no tiene ninguna visita abierta».
  return {
    abierta,
    cargando: consulta.isPending,
    error: consulta.error,
    reintentar: () => void consulta.refetch(),
    reintentando: consulta.isFetching,
  }
}
