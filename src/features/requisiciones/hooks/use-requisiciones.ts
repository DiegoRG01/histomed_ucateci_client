import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { esResultadoIncierto, releerVariasVeces } from '@/lib/resultado-incierto'
import type { PageResponse } from '@/types/pagination'
import type { RequisicionFormValues } from '../requisicion-schema'
import type { ArticuloRequisicion, DecisionOrden, EstadoOrden, OrdenRequisicion } from '../types'

const RUTA = '/ordenes-requisicion'
const POR_PAGINA = 20

const CLAVES = {
  listas: ['requisiciones', 'lista'] as const,
  lista: (estado: EstadoOrden | null, pagina: number) => [...CLAVES.listas, estado, pagina] as const,
  articulos: ['requisiciones', 'articulos'] as const,
}

/** Requisiciones de la más reciente a la más antigua. `estado` null: todas. */
export function useRequisiciones(estado: EstadoOrden | null, pagina: number) {
  return useQuery({
    queryKey: CLAVES.lista(estado, pagina),
    queryFn: () =>
      apiClient
        .get<PageResponse<OrdenRequisicion>>(RUTA, {
          params: { ...(estado ? { estado } : {}), page: pagina, size: POR_PAGINA, sort: 'fechaSolicitud,desc' },
        })
        .then((r) => r.data),
    // Al pasar de página sigue a la vista la anterior. Con otro estado no: sus filas parecerían las del filtro nuevo.
    // Tampoco una página vacía (la que ya no existe): se leería que no hay requisiciones.
    placeholderData: (anterior, consulta) =>
      consulta?.queryKey[2] === estado && anterior?.content.length ? anterior : undefined,
  })
}

/** Artículos que se pueden pedir. No use /insumos: enfermería y administración reciben 403. */
export function useArticulosRequisicion() {
  return useQuery({
    queryKey: CLAVES.articulos,
    queryFn: () => apiClient.get<ArticuloRequisicion[]>(`${RUTA}/articulos`).then((r) => r.data),
  })
}

/**
 * Antes descarta la lectura en curso, que no traería el cambio. No espera la nueva: el resultado se dice ya, y con
 * `decidida` la lista lo muestra aunque la nueva tarde o falle.
 */
async function releerListas(qc: QueryClient, error: unknown, decidida?: OrdenRequisicion) {
  await qc.cancelQueries({ queryKey: CLAVES.listas })
  if (decidida) {
    qc.setQueriesData<PageResponse<OrdenRequisicion>>(
      { queryKey: CLAVES.listas },
      (pagina) =>
        pagina && { ...pagina, content: pagina.content.map((orden) => (orden.id === decidida.id ? decidida : orden)) },
    )
  }
  const releer = () => qc.invalidateQueries({ queryKey: CLAVES.listas })
  if (esResultadoIncierto(error)) releerVariasVeces(releer)
  else void releer()
}

/** No es idempotente: si se pierde la respuesta, hay que comprobar en la lista si se guardó antes de repetir. */
export function useCrearRequisicion() {
  const qc = useQueryClient()
  return useMutation({
    // Sin red falla al momento; en pausa se enviaría sola al volver la red.
    networkMode: 'always',
    mutationFn: (body: RequisicionFormValues) => apiClient.post<OrdenRequisicion>(RUTA, body).then((r) => r.data),
    // También si falla: sin respuesta, quizá se guardó.
    onSettled: (_orden, error) => releerListas(qc, error),
  })
}

/** Aprueba, rechaza o marca como recibida. Recibir no cambia el saldo: almacén registra la entrada aparte. */
export function useDecidirRequisicion() {
  const qc = useQueryClient()
  return useMutation({
    networkMode: 'always',
    mutationFn: (d: DecisionOrden) =>
      apiClient
        .post<OrdenRequisicion>(`${RUTA}/${d.id}/${d.accion}`, d.accion === 'rechazar' ? { motivo: d.motivo } : undefined)
        .then((r) => r.data),
    // También si falla: un 409 significa que otra persona ya decidió.
    onSettled: (orden, error) => releerListas(qc, error, orden),
  })
}
