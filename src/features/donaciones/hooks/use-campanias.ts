import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { POLITICA_LECTURA_CLINICA } from '@/features/estudiantes/hooks/use-datos-criticos'
import { apiClient, isApiError } from '@/lib/api-client'
import { esResultadoIncierto, releerVariasVeces } from '@/lib/resultado-incierto'
import type { PageResponse } from '@/types/pagination'
import type { CampaniaFormValues } from '../campania-schema'
import type { CampaniaDonacion, DecisionCampania, EstadoCampania } from '../types'

const RUTA = '/campanias-donacion'
const POR_PAGINA = 20

const CLAVES = {
  listas: ['campanias', 'lista'] as const,
  lista: (estado: EstadoCampania | null, pagina: number) => [...CLAVES.listas, estado, pagina] as const,
  detalles: ['campanias', 'detalle'] as const,
  detalle: (id: number) => [...CLAVES.detalles, id] as const,
}

/** Campañas de la más reciente a la más antigua. `estado` null: todas. */
export function useCampanias(estado: EstadoCampania | null, pagina: number) {
  return useQuery({
    queryKey: CLAVES.lista(estado, pagina),
    queryFn: async ({ client }) => {
      const { data } = await apiClient.get<PageResponse<CampaniaDonacion>>(RUTA, {
        params: { ...(estado ? { estado } : {}), page: pagina, size: POR_PAGINA, sort: 'fechaSolicitud,desc' },
      })
      // Un detalle leído antes podría contradecir a la tabla: se vuelve a leer cuando alguien lo abra.
      void client.invalidateQueries({ queryKey: CLAVES.detalles, refetchType: 'none' })
      return data
    },
    // Al pasar de página sigue a la vista la anterior. Con otro estado no: sus filas parecerían las del filtro nuevo.
    // Tampoco una página vacía (la que ya no existe): se leería que no hay campañas.
    placeholderData: (anterior, consulta) =>
      consulta?.queryKey[2] === estado && anterior?.content.length ? anterior : undefined,
    ...POLITICA_LECTURA_CLINICA,
  })
}

/**
 * Campaña con el tipo de sangre y los donantes notificados. Solo para quien las gestiona: a administración no le da
 * ningún dato más (D-05), y cada lectura es una fila en la bitácora.
 */
export function useCampania(id: number | null) {
  const gestiona = usePermiso('donacionesGestionar')
  return useQuery({
    queryKey: CLAVES.detalle(id ?? 0),
    queryFn: () => apiClient.get<CampaniaDonacion>(`${RUTA}/${id}`).then((r) => r.data),
    enabled: gestiona && id !== null,
    ...POLITICA_LECTURA_CLINICA,
  })
}

/**
 * Antes descarta la lectura en curso, que no traería el cambio. No espera la nueva: el resultado se dice ya, y con
 * `decidida` la lista lo muestra aunque la nueva tarde o falle. La fila no recibe el tipo de sangre ni los notificados.
 */
async function releerListas(qc: QueryClient, error: unknown, decidida?: CampaniaDonacion) {
  await qc.cancelQueries({ queryKey: CLAVES.listas })
  if (decidida) {
    const { id, estado, fechaAprobacion, aprobadaPor, motivoRechazo } = decidida
    qc.setQueriesData<PageResponse<CampaniaDonacion>>(
      { queryKey: CLAVES.listas },
      (pagina) =>
        pagina && {
          ...pagina,
          content: pagina.content.map((c) =>
            c.id === id ? { ...c, estado, fechaAprobacion, aprobadaPor, motivoRechazo } : c,
          ),
        },
    )
  }
  const releer = () => qc.invalidateQueries({ queryKey: CLAVES.listas })
  if (esResultadoIncierto(error)) releerVariasVeces(releer)
  else void releer()
}

/** No es idempotente: si se pierde la respuesta, hay que comprobar en la lista si se guardó antes de repetir. */
export function useCrearCampania() {
  const qc = useQueryClient()
  return useMutation({
    // Sin red falla al momento; en pausa se enviaría sola al volver la red.
    networkMode: 'always',
    mutationFn: ({ estudianteObjetivoId, mensaje }: CampaniaFormValues) =>
      apiClient
        .post<CampaniaDonacion>(RUTA, { estudianteObjetivoId, ...(mensaje ? { mensaje } : {}) })
        .then((r) => r.data),
    // También si falla: sin respuesta, quizá se guardó.
    onSettled: (_campania, error) => releerListas(qc, error),
  })
}

/** Aprueba o rechaza (administración), cierra o cancela (enfermería). Con los dos roles se pueden hacer las cuatro. */
export function useDecidirCampania() {
  const qc = useQueryClient()
  const gestiona = usePermiso('donacionesGestionar')
  return useMutation({
    networkMode: 'always',
    mutationFn: (d: DecisionCampania) =>
      apiClient
        .post<CampaniaDonacion>(`${RUTA}/${d.id}/${d.accion}`, d.accion === 'rechazar' ? { motivo: d.motivo } : undefined)
        .then((r) => r.data),
    // También si falla: un 409 significa que otra persona ya decidió.
    onSettled: async (decidida, error, { id, accion }) => {
      await releerListas(qc, error, decidida)
      // Sin el rol de enfermería no se lee el detalle ni se guarda lo que venga del estudiante.
      if (!gestiona) return
      const queryKey = CLAVES.detalle(id)
      await qc.cancelQueries({ queryKey })
      const leida = qc.getQueryData<CampaniaDonacion>(queryKey)
      if (decidida && (accion === 'cerrar' || accion === 'cancelar')) {
        // La respuesta ya es la campaña completa: volver a pedirla sería otra lectura en la bitácora.
        qc.setQueryData(queryKey, decidida)
      } else if (decidida && leida) {
        // Aprobar y rechazar responden sin ningún dato del estudiante (D-05): solo se copia lo que cambió.
        const { estado, fechaAprobacion, aprobadaPor, motivoRechazo } = decidida
        qc.setQueryData(queryKey, { ...leida, estado, fechaAprobacion, aprobadaPor, motivoRechazo })
      } else {
        // Con un 409 el detalle se cierra: se vuelve a leer cuando alguien lo abra.
        const cerrado = isApiError(error) && error.status === 409
        void qc.invalidateQueries({ queryKey, refetchType: cerrado ? 'none' : 'active' })
      }
    },
  })
}
