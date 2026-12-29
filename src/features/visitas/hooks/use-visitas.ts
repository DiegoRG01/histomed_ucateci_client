import { useIsMutating, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { POLITICA_LECTURA_CLINICA } from '@/features/estudiantes/hooks/use-datos-criticos'
import { CLAVES_ESTUDIANTE } from '@/features/estudiantes/query-keys'
import { CLAVES_INVENTARIO } from '@/features/inventario/query-keys'
import { CLAVES_REPORTES } from '@/features/reportes/query-keys'
import { isApiError } from '@/lib/api-client'
import type { PageResponse } from '@/types/pagination'
import {
  administrarMedicamento,
  atenderVisita,
  cancelarVisita,
  crearVisita,
  finalizarVisita,
  getVisita,
  listarAdministraciones,
  listarVisitas,
} from '../api/visitas-api'
import { CLAVES_VISITA } from '../query-keys'
import { esResultadoIncierto, releerVariasVeces } from '../resultado-incierto'
import type {
  AdministracionMedicamentoRequest,
  AtencionBrindadaRequest,
  FiltroEstadoVisita,
  Visita,
  VisitaRequest,
  VisitaResumen,
} from '../types'

/** Listado de visitas por estado: GET /visitas. */
export function useVisitas(estado: FiltroEstadoVisita, pagina: number) {
  return useQuery({
    queryKey: CLAVES_VISITA.lista(estado, pagina),
    queryFn: () => listarVisitas(estado, pagina),
    ...POLITICA_LECTURA_CLINICA,
  })
}

/** Detalle de la visita: GET /visitas/{id}. */
export function useVisita(id: number | undefined) {
  return useQuery({
    queryKey: CLAVES_VISITA.visita(id ?? 0),
    queryFn: () => getVisita(id as number),
    enabled: id !== undefined,
    ...POLITICA_LECTURA_CLINICA,
  })
}

/** Medicamentos administrados en la visita: GET /visitas/{id}/administraciones. */
export function useAdministracionesDeVisita(id: number | undefined) {
  return useQuery({
    queryKey: CLAVES_VISITA.administraciones(id ?? 0),
    queryFn: () => listarAdministraciones(id as number),
    enabled: id !== undefined,
    ...POLITICA_LECTURA_CLINICA,
  })
}

/**
 * Sin red, la acción falla al momento y se avisa. Lo normal en React Query es dejarla en pausa y enviarla sola al
 * volver la red: registraría dos veces la visita que se repitió, administraría dos veces un medicamento o cancelaría
 * una visita desde otra pantalla.
 */
const SIN_COLA = { networkMode: 'always' } as const

/** Una lectura en curso traería el estado anterior y taparía la respuesta de la acción. */
function descartarLectura(qc: QueryClient, id: number) {
  return qc.cancelQueries({ queryKey: CLAVES_VISITA.visita(id), exact: true })
}

/**
 * La respuesta de cada acción ya trae la visita completa: se guarda en la caché y no se vuelve a pedir. Las listas y
 * el historial se vuelven a leer solo si están a la vista; si no, cuando alguien los abra (RF-08).
 */
async function guardarVisita(qc: QueryClient, visita: Visita, { nueva = false } = {}) {
  const historial = CLAVES_ESTUDIANTE.visitas(visita.estudianteId)
  // Una lectura en curso traería el estado anterior a la acción y se daría por reciente.
  await Promise.all([
    descartarLectura(qc, visita.id),
    qc.cancelQueries({ queryKey: CLAVES_VISITA.listas }),
    qc.cancelQueries({ queryKey: historial }),
    qc.cancelQueries({ queryKey: CLAVES_REPORTES.todos }),
  ])
  qc.setQueryData(CLAVES_VISITA.visita(visita.id), visita)

  // Mientras llega la relectura, el historial y las listas ya muestran el estado nuevo: no se ofrece continuar una
  // visita cancelada ni registrar otra teniendo una abierta.
  qc.setQueriesData<PageResponse<Visita>>(
    { queryKey: historial },
    (pagina) => pagina && { ...pagina, content: pagina.content.map((v) => (v.id === visita.id ? visita : v)) },
  )
  if (nueva) {
    qc.setQueryData<PageResponse<Visita>>([...historial, 0], (pagina) =>
      pagina && !pagina.content.some((v) => v.id === visita.id)
        ? { ...pagina, content: [visita, ...pagina.content] }
        : pagina,
    )
  }
  const { estadoVisita, atendidoPor } = visita
  for (const [clave, pagina] of qc.getQueriesData<PageResponse<VisitaResumen>>({ queryKey: CLAVES_VISITA.listas })) {
    if (!pagina) continue
    const filtro = clave[2] as FiltroEstadoVisita
    const sigueEnLista = filtro === 'TODAS' || filtro === estadoVisita
    qc.setQueryData<PageResponse<VisitaResumen>>(clave, {
      ...pagina,
      content: pagina.content.flatMap((v) =>
        v.id !== visita.id ? [v] : sigueEnLista ? [{ ...v, estadoVisita, atendidoPor }] : [],
      ),
    })
  }

  void qc.invalidateQueries({ queryKey: CLAVES_VISITA.listas })
  // Si la cuenta es además de administración, «Inicio» y los reportes cuentan esta visita.
  void qc.invalidateQueries({ queryKey: CLAVES_REPORTES.todos })
  // Al registrar, el historial sigue a la vista solo un instante: releerlo sería una lectura que nadie ve. Si su
  // primera lectura se acaba de descartar, en cambio, hay que repetirla o se quedaría cargando.
  void qc.invalidateQueries({ queryKey: historial, refetchType: nueva ? 'none' : 'active' })
  if (nueva) {
    void qc.refetchQueries({
      queryKey: historial,
      type: 'active',
      predicate: (consulta) => consulta.state.status === 'pending',
    })
  }
}

/** Otra persona cambió la visita: lo que se ve en pantalla ya no es cierto. */
function esConflicto(error: unknown): boolean {
  return isApiError(error) && error.status === 409
}

/**
 * La acción falló y lo guardado en la caché puede no ser lo que tiene el servidor: otra persona cambió la visita o se
 * perdió la respuesta. Se vuelve a leer al abrirla, no ahora: quitaría el formulario con el texto escrito.
 */
function marcarPorComprobar(qc: QueryClient, error: unknown, id: number) {
  if (!esConflicto(error) && !esResultadoIncierto(error)) return
  const visita = qc.getQueryData<Visita>(CLAVES_VISITA.visita(id))
  void qc.invalidateQueries({ queryKey: CLAVES_VISITA.visita(id), exact: true, refetchType: 'none' })
  void qc.invalidateQueries({ queryKey: CLAVES_VISITA.listas, refetchType: 'none' })
  // Quizá sí se canceló, y los reportes no cuentan las canceladas. No están en esta pantalla: releerlos no quita nada.
  void qc
    .cancelQueries({ queryKey: CLAVES_REPORTES.todos })
    .then(() => qc.invalidateQueries({ queryKey: CLAVES_REPORTES.todos }))
  if (visita) {
    void qc.invalidateQueries({ queryKey: CLAVES_ESTUDIANTE.visitas(visita.estudianteId), refetchType: 'none' })
  }
}

export type VisitaRegistrada = { visita: Visita; atencionIniciada: boolean }

/** Registra la visita y comienza su atención (RF-03): dos llamadas en una sola acción. */
export function useRegistrarVisita(estudianteId: number) {
  const qc = useQueryClient()
  return useMutation({
    ...SIN_COLA,
    mutationKey: CLAVES_VISITA.registrar(estudianteId),
    mutationFn: async (body: VisitaRequest): Promise<VisitaRegistrada> => {
      const creada = await crearVisita(body)
      try {
        return { visita: await atenderVisita(creada.id), atencionIniciada: true }
      } catch {
        // La visita ya existe: repetir el alta la duplicaría.
        return { visita: creada, atencionIniciada: false }
      }
    },
    onSuccess: ({ visita }) => guardarVisita(qc, visita, { nueva: true }),
    onError: async (error, body) => {
      if (!esResultadoIncierto(error)) return
      // Quizá sí se registró: también cambiaría lo que cuentan los reportes de quien es además de administración.
      const claves = [CLAVES_ESTUDIANTE.visitas(body.estudianteId), CLAVES_REPORTES.todos]
      // Una lectura empezada antes del alta diría que no hay ninguna visita abierta.
      await Promise.all(claves.map((queryKey) => qc.cancelQueries({ queryKey })))
      releerVariasVeces(() => Promise.all(claves.map((queryKey) => qc.invalidateQueries({ queryKey }))))
    },
  })
}

/** Hay una visita de este estudiante guardándose, también si la envió una pantalla de la que ya se salió. */
export function useRegistroEnCurso(estudianteId: number): boolean {
  return useIsMutating({ mutationKey: CLAVES_VISITA.registrar(estudianteId), exact: true }) > 0
}

export function useAtenderVisita() {
  const qc = useQueryClient()
  return useMutation({
    ...SIN_COLA,
    mutationFn: (id: number) => atenderVisita(id),
    onMutate: (id) => descartarLectura(qc, id),
    onSuccess: (visita) => guardarVisita(qc, visita),
    onError: (error, id) => {
      marcarPorComprobar(qc, error, id)
      if (esConflicto(error)) {
        void qc.invalidateQueries({ queryKey: CLAVES_VISITA.visita(id), exact: true })
      }
    },
  })
}

/** Con un 409 no vuelve a leer la visita: quitaría el formulario con el texto escrito. Lo decide la persona. */
export function useFinalizarVisita() {
  const qc = useQueryClient()
  return useMutation({
    ...SIN_COLA,
    mutationFn: ({ id, body }: { id: number; body: AtencionBrindadaRequest }) => finalizarVisita(id, body),
    onMutate: ({ id }) => descartarLectura(qc, id),
    onSuccess: (visita) => guardarVisita(qc, visita),
    onError: (error, { id }) => marcarPorComprobar(qc, error, id),
  })
}

export function useCancelarVisita() {
  const qc = useQueryClient()
  return useMutation({
    ...SIN_COLA,
    mutationFn: (id: number) => cancelarVisita(id),
    onMutate: (id) => descartarLectura(qc, id),
    onSuccess: (visita) => guardarVisita(qc, visita),
    onError: (error, id) => {
      marcarPorComprobar(qc, error, id)
      // Sin `exact`: el 409 también llega si otra persona ya administró un medicamento, y hay que verlo.
      if (esConflicto(error)) void qc.invalidateQueries({ queryKey: CLAVES_VISITA.visita(id) })
    },
  })
}

/** Administra un medicamento en la visita (RF-04). Las alertas llegan como un 409: úselo con `useEnvioConAlertas`. */
export function useAdministrarMedicamento(visita: Pick<Visita, 'id' | 'estudianteId'>) {
  const qc = useQueryClient()

  // Ni la visita ni los datos críticos cambian: no se vuelven a leer (cada lectura va a la bitácora).
  const claves = [
    CLAVES_VISITA.administraciones(visita.id),
    CLAVES_ESTUDIANTE.administraciones(visita.estudianteId),
    // Administrar es una salida de inventario y cuenta en los reportes. Si la cuenta es además de almacén o de
    // administración, vería lo anterior. Solo se piden de nuevo si están a la vista: a enfermería no le cuestan nada.
    CLAVES_INVENTARIO.articulos,
    CLAVES_INVENTARIO.movimientos,
    CLAVES_INVENTARIO.alertasExistenciaMinima,
    CLAVES_REPORTES.todos,
  ]
  /** Una lectura empezada antes no traería el medicamento: parecería que falta por administrar. */
  const descartarLecturas = () => Promise.all(claves.map((queryKey) => qc.cancelQueries({ queryKey })))
  const releer = () => Promise.all(claves.map((queryKey) => qc.invalidateQueries({ queryKey })))

  return useMutation({
    ...SIN_COLA,
    mutationKey: CLAVES_VISITA.administrar(visita.id),
    mutationFn: (body: AdministracionMedicamentoRequest) => administrarMedicamento(visita.id, body),
    onSuccess: async () => {
      await descartarLecturas()
      void releer()
    },
    onError: async (error) => {
      if (!esResultadoIncierto(error)) return
      // Quizá se guardó: antes de repetir hay que comprobarlo en la visita o en la historia clínica.
      await descartarLecturas()
      releerVariasVeces(releer)
    },
  })
}

/** Hay una administración de esta visita guardándose, también si la envió una pantalla de la que ya se salió. */
export function useAdministracionEnCurso(visitaId: number): boolean {
  return useIsMutating({ mutationKey: CLAVES_VISITA.administrar(visitaId), exact: true }) > 0
}
