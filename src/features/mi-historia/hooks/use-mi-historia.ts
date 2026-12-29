import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query'
import { POLITICA_LECTURA_CLINICA } from '@/features/estudiantes/hooks/use-datos-criticos'
import { CLAVES_ESTUDIANTE } from '@/features/estudiantes/query-keys'
import type {
  ContactoEstudianteResponse,
  ContactoEstudianteUpdateRequest,
  DatosCriticosResponse,
} from '@/features/estudiantes/types'
import { apiClient, isApiError } from '@/lib/api-client'
import { recordarCuenta } from '@/lib/auth-token'
import { esResultadoIncierto, releerVariasVeces } from '@/lib/resultado-incierto'
import type { PageResponse } from '@/types/pagination'
import { CLAVES_MI_HISTORIA } from '../query-keys'
import type { VisitaPropia } from '../types'

const BASE = '/mi-historia'
const VISITAS_POR_PAGINA = 10

/**
 * Se lee de nuevo cada vez que se abre la página. Una cuenta que además es de enfermería pudo cambiar su propia historia
 * desde «Estudiantes», que guarda otra copia.
 */
const POLITICA_LECTURA_PROPIA = { ...POLITICA_LECTURA_CLINICA, refetchOnMount: 'always' } as const

/** Datos críticos de quien inició sesión. Ningún endpoint de este archivo recibe el id del estudiante (B2, CP-05). */
export function useMiHistoria() {
  return useQuery({
    queryKey: CLAVES_MI_HISTORIA.datosCriticos,
    queryFn: () => apiClient.get<DatosCriticosResponse>(BASE).then((r) => r.data),
    ...POLITICA_LECTURA_PROPIA,
  })
}

/** Contactos de emergencia propios, en el orden del servidor. `estudianteId` solo separa la caché. */
export function useMisContactos(estudianteId: number) {
  return useQuery({
    queryKey: CLAVES_MI_HISTORIA.contactosDe(estudianteId),
    queryFn: () => apiClient.get<ContactoEstudianteResponse[]>(`${BASE}/contactos`).then((r) => r.data),
    ...POLITICA_LECTURA_PROPIA,
  })
}

/** Visitas propias, de la más reciente a la más antigua. `estudianteId` solo separa la caché. */
export function useMisVisitas(estudianteId: number, pagina: number) {
  return useQuery({
    queryKey: CLAVES_MI_HISTORIA.visitasDe(estudianteId, pagina),
    queryFn: () =>
      apiClient
        .get<PageResponse<VisitaPropia>>(`${BASE}/visitas`, { params: { page: pagina, size: VISITAS_POR_PAGINA } })
        .then((r) => r.data),
    placeholderData: keepPreviousData,
    ...POLITICA_LECTURA_PROPIA,
  })
}

/**
 * Un contacto cambia la tabla y los datos críticos, no las visitas: no se pide lo que no cambió (bitácora). Antes se
 * descarta la lectura en curso, que no traería el cambio.
 */
async function refrescarContactos(qc: QueryClient, repetirSi?: () => boolean) {
  const propio = qc.getQueryData<DatosCriticosResponse>(CLAVES_MI_HISTORIA.datosCriticos)?.estudianteId
  const claves: QueryKey[] = [
    CLAVES_MI_HISTORIA.datosCriticos,
    CLAVES_MI_HISTORIA.contactos,
    // La copia que lee enfermería, por si la cuenta tiene los dos roles. No está a la vista: no se pide nada ahora.
    ...(propio === undefined ? [] : [CLAVES_ESTUDIANTE.datosCriticos(propio), CLAVES_ESTUDIANTE.contactos(propio)]),
  ]
  await Promise.all(claves.map((queryKey) => qc.cancelQueries({ queryKey })))
  const releer = () => Promise.all(claves.map((queryKey) => qc.invalidateQueries({ queryKey })))
  if (repetirSi) releerVariasVeces(async () => (repetirSi() ? releer() : undefined))
  else void releer()
}

/**
 * Con 403 (el contacto es de otro registro), 404 o 409, la lista en pantalla puede estar atrasada; sin respuesta o con
 * un 5xx, quizá se guardó.
 */
async function refrescarSiEstaAtrasada(qc: QueryClient, error: unknown, mismaCuenta?: () => boolean) {
  if (!mismaCuenta?.()) return
  if (esResultadoIncierto(error)) await refrescarContactos(qc, mismaCuenta)
  else if (isApiError(error) && [403, 404, 409].includes(error.status)) await refrescarContactos(qc)
}

/**
 * Sin red falla al momento; en pausa se enviaría solo al volver la red. Con `recordarCuenta` no se relee si entretanto
 * entró otro estudiante: quedaría en la bitácora a su nombre.
 */
const COMUN = { networkMode: 'always', onMutate: recordarCuenta } as const

/** Sin `id`, agrega; con `id`, edita. Una sola llamada, a diferencia del alta de enfermería. */
export function useGuardarMiContacto() {
  const qc = useQueryClient()
  return useMutation({
    ...COMUN,
    mutationFn: ({ id, body }: { id?: number; body: ContactoEstudianteUpdateRequest }) =>
      (id === undefined
        ? apiClient.post<ContactoEstudianteResponse>(`${BASE}/contactos`, body)
        : apiClient.put<ContactoEstudianteResponse>(`${BASE}/contactos/${id}`, body)
      ).then((r) => r.data),
    onSuccess: (_contacto, _datos, mismaCuenta) => (mismaCuenta() ? refrescarContactos(qc) : undefined),
    onError: (error, _datos, mismaCuenta) => refrescarSiEstaAtrasada(qc, error, mismaCuenta),
  })
}

/** 409 si es el único contacto. */
export function useEliminarMiContacto() {
  const qc = useQueryClient()
  return useMutation({
    ...COMUN,
    mutationFn: (id: number) => apiClient.delete(`${BASE}/contactos/${id}`).then(() => undefined),
    onSuccess: (_nada, _id, mismaCuenta) => (mismaCuenta() ? refrescarContactos(qc) : undefined),
    onError: (error, _id, mismaCuenta) => refrescarSiEstaAtrasada(qc, error, mismaCuenta),
  })
}
