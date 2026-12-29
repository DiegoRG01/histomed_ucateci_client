# C05 · Registrar, atender, finalizar y consultar visitas

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea por
> tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en 00-indice.md.

**Objetivo:** que enfermería complete una visita en el orden de la atención —buscar, datos críticos, visita,
administración, finalizar— y recupere las visitas y los medicamentos previos del estudiante.
**Atiende:** RF-03, RF-04 (consulta), RNF-08, RNF-10 · A2, C1, C4, C6, D1, D2, D5, D6 · criterio 1 ·
**Requiere:** C03, B02 · **Va con:** — (C06 añade la administración y la alerta sobre estas pantallas)

## Por qué

- `/visitas` es un marcador (`src/app/routes.tsx:98-105`) y su entrada lleva `proximamente: true`
  (`src/app/layout/nav-config.ts:53`). No existe `src/features/visitas`: la función 2 del alcance no se puede completar.
- La historia clínica solo ofrece «Editar» y «Volver» (`HistoriaClinicaPage.tsx:33-46`): no hay paso siguiente (D5, D6).
- `HistoriaClinicaPage.tsx:86-93` no muestra visitas ni medicamentos previos, aunque el servidor ya los entrega (D1).

## Diseño

- **Contrato:** `contratos.md` §2. El listado (`GET /visitas`) no trae motivo, atención ni signos: no los pidas fila por
  fila. No tipes signos vitales ni observaciones: ninguna pantalla los usa (RNF-07).
- **Registrar = dos llamadas en una mutación:** `POST /visitas` (nace «En espera») y `POST /visitas/{id}/atender`. Si
  falla la segunda, la visita ya existe: **no se repite el alta**; el detalle ofrece «Comenzar la atención».
- **Fallo de carga ≠ sin datos:** toda consulta que falla muestra `ErrorCarga` (C02) en lugar de su tabla o tarjeta. En este
  plan, «error: «texto»» es el `contexto` de ese componente.
- **Orden de la atención** en una sola constante (`PASOS_ATENCION`), por si el catálogo de requisitos lo cambia.
- **Los datos críticos van antes que el formulario.** Si no cargan, se dice y no se ofrece registrar. Nada de `autoFocus`
  en el motivo: movería la página y los taparía.
- **Bitácora:** cada GET clínico es una fila. Usa `POLITICA_LECTURA_CLINICA` (`use-datos-criticos.ts:10-13`), no
  precargues, y tras una acción guarda la respuesta en la caché en lugar de volver a pedirla.
- **Resultado incierto:** sin respuesta (status 0) o con un 5xx no se sabe si la visita se guardó. Se vuelve a leer el
  historial y, si hay una visita abierta, la pantalla la ofrece en vez de duplicarla.
- **Lo que C06 completó** (27-dic-2026; la tarjeta recibe ahora `visita` y tiene el botón)**:** el envío de `RegistrarVisitaPage` (ahí llegará el 409 `ALERTA_CLINICA`) y
  `AdministracionesVisitaCard` (ahí irá «Administrar medicamento»). Aquí la tarjeta es de solo lectura. No pongas botones
  desactivados ni textos «próximamente».

## Archivos

**Crear** en `src/features/visitas/`: `types.ts`, `labels.ts`, `query-keys.ts`, `visita-schemas.ts`, `pasos-atencion.ts`,
`resultado-incierto.ts`, `leer-id.ts`, `api/visitas-api.ts`, `hooks/use-visitas.ts`, `hooks/use-historial-estudiante.ts` y,
en `components/`: `PasosAtencion.tsx`, `VisitaDetallePage.tsx`, `AtencionBrindadaForm.tsx`, `AdministracionesTable.tsx`,
`AdministracionesVisitaCard.tsx`, `RegistrarVisitaPage.tsx`, `VisitaForm.tsx`, `VisitaListPage.tsx`,
`HistorialVisitasCard.tsx`, `HistorialMedicamentosCard.tsx`, `AccionVisitaButton.tsx`. Además `src/lib/fechas.ts`.
**Crear pruebas:** `src/lib/fechas.test.ts`, `src/features/visitas/visita-schemas.test.ts` y, en `components/`,
`VisitaDetallePage.test.tsx`, `RegistrarVisitaPage.test.tsx`, `VisitaListPage.test.tsx`.
**Modificar pruebas de C01:** `src/app/routes.test.tsx` (tabla `RUTAS`), `src/test/datos-sinteticos.ts` y
`src/features/estudiantes/components/HistoriaClinicaPage.test.tsx`.
**Modificar:** `src/app/routes.tsx`, `src/app/layout/nav-config.ts`, `src/features/estudiantes/query-keys.ts`,
`src/features/estudiantes/components/HistoriaClinicaPage.tsx`, `src/components/shared/ConfirmDeleteDialog.tsx`,
`src/features/inventario/labels.ts`, `src/features/inventario/components/MovimientoInventarioListPage.tsx`,
`LINEAMIENTOS_SOFTWARE.md` §10, `CLAUDE.md`.

**Ayudantes de prueba** (C01, `src/test/`): `const api = simularApi({ 'GET /visitas/9': { body: … } })` y
`const { usuario } = renderConRol(ui, { rol, ruta, patron })`; `ubicacion()` da la dirección actual y `errorApi(…)`, un error
del servidor. Una petición sin declarar hace fallar la prueba. Añade a `src/test/datos-sinteticos.ts` una `VISITA: Visita`
(id 9, estudiante 7, «En atención») y `paginaDe<T>(content: T[]): PageResponse<T>`. Los comentarios `//` de los ejemplos dicen
qué rutas simular. Datos siempre sintéticos.

## Tareas

### Tarea 1: Base del módulo

- [ ] **Prueba.** `src/lib/fechas.test.ts`: `formatFechaHora('no-es-fecha')` devuelve `'no-es-fecha'`; una fecha válida
  contiene el día. `visita-schemas.test.ts`:

```ts
it('exige el motivo y dice cómo corregir', () => {
  const r = visitaSchema.safeParse({ motivoConsulta: '   ' })
  expect(r.error?.issues[0].message).toBe('Escriba el motivo de la visita.')
})
it('rechaza un motivo de 501 caracteres y acepta 500', () => {
  expect(visitaSchema.safeParse({ motivoConsulta: 'a'.repeat(501) }).success).toBe(false)
  expect(visitaSchema.safeParse({ motivoConsulta: 'a'.repeat(500) }).success).toBe(true)
})
it('exige la atención brindada', () => {
  expect(atencionSchema.safeParse({ atencionBrindada: ' ' }).success).toBe(false)
})
```

- [ ] `pnpm test src/lib/fechas.test.ts src/features/visitas` → falla: los módulos no existen.
- [ ] **Implementa.** `src/lib/fechas.ts`: mueve aquí `formatFechaHora` desde `src/features/inventario/labels.ts:21-26`
  sin cambiarla, cambia su import en `MovimientoInventarioListPage.tsx:17` y añade:

```ts
/** Fecha sin hora (es-DO) en la zona del equipo. */
export function formatFecha(fecha: Date): string {
  return fecha.toLocaleDateString('es-DO', { dateStyle: 'long' })
}
```

`types.ts`:

```ts
export type EstadoVisita = 'EN_ESPERA' | 'EN_ATENCION' | 'ATENDIDO' | 'CANCELADO'

/** Fila de GET /visitas (VisitaResumenResponse): identifica al estudiante, sin datos de salud. */
export type VisitaResumen = {
  id: number
  estudianteId: number
  estudianteMatricula: string
  estudianteNombreCompleto: string
  fechaHora: string // Instant ISO-8601; lo pone el servidor
  estadoVisita: EstadoVisita
  atendidoPor: string | null
}

/** VisitaResponse: detalle, acciones e historial del estudiante. */
export type Visita = VisitaResumen & { motivoConsulta: string; atencionBrindada: string | null }

export type VisitaRequest = { estudianteId: number; motivoConsulta: string }
export type AtencionBrindadaRequest = { atencionBrindada: string }

/** AdministracionMedicamentoResponse: qué, cuándo, cuánto y quién (RF-04). */
export type AdministracionMedicamento = {
  id: number
  visitaId: number
  medicamentoId: number
  medicamentoNombre: string
  dosis: string
  fechaHora: string
  usuario: string
  cantidad: number
  overrideAlergia: boolean
  motivoOverride: string | null
}

export type FiltroEstadoVisita = EstadoVisita | 'TODAS'
```

`labels.ts`:

```ts
export const ESTADO_VISITA_LABELS: Record<EstadoVisita, string> = {
  EN_ESPERA: 'En espera',
  EN_ATENCION: 'En atención',
  ATENDIDO: 'Finalizada',
  CANCELADO: 'Cancelada',
}

export function esVisitaAbierta(estado: EstadoVisita): boolean {
  return estado === 'EN_ESPERA' || estado === 'EN_ATENCION'
}

/** Hubo una alerta clínica confirmada: toda confirmación al administrar guarda un motivo (D-03). */
export function tuvoAlertaConfirmada(a: AdministracionMedicamento): boolean {
  return a.overrideAlergia || Boolean(a.motivoOverride)
}
```

`query-keys.ts`:

```ts
export const CLAVES_VISITA = {
  listas: ['visitas', 'lista'] as const,
  lista: (estado: FiltroEstadoVisita, pagina: number) => ['visitas', 'lista', estado, pagina] as const,
  /** Prefijo de las administraciones: para refrescar solo la visita, invalida con `exact: true`. */
  visita: (id: number) => ['visitas', id] as const,
  administraciones: (id: number) => ['visitas', id, 'administraciones'] as const,
}
```

En `src/features/estudiantes/query-keys.ts` añade a `CLAVES_ESTUDIANTE`
`visitas: (id: number) => ['estudiantes', id, 'visitas'] as const` y
`administraciones: (id: number) => ['estudiantes', id, 'administraciones'] as const`.

`visita-schemas.ts` (estilo de `inventario-schemas.ts:1-19`, `z` de `'zod/v4'`): `visitaSchema` con `motivoConsulta`
(`trim`, `min(1, 'Escriba el motivo de la visita.')`, `max(500, 'El motivo admite como máximo 500 caracteres; resúmalo.')`)
y `atencionSchema` con `atencionBrindada` (`trim`, `min(1, 'Escriba la atención brindada antes de finalizar la visita.')`,
`max(2000, 'La atención brindada admite como máximo 2000 caracteres; resúmala.')`). Exporta sus tipos `VisitaFormValues` y
`AtencionFormValues` con `z.infer`.

`resultado-incierto.ts` y `leer-id.ts`:

```ts
/** Sin respuesta o con un 5xx no se sabe si el servidor llegó a guardar: no se debe repetir a ciegas. */
export function esResultadoIncierto(error: unknown): boolean {
  return isApiError(error) && (error.status === 0 || error.status >= 500)
}

/** Id numérico positivo de la URL, o undefined. */
export function leerId(valor: string | null | undefined): number | undefined {
  const id = Number(valor)
  return valor && Number.isInteger(id) && id > 0 ? id : undefined
}
```

`api/visitas-api.ts` (funciones sobre `apiClient` que devuelven `r.data`, como `estudiantes-api.ts:20-24`):

| Función | Petición |
|---|---|
| `listarVisitas(estado, pagina)` | `GET /visitas` con `{ estado: estado === 'TODAS' ? undefined : estado, page: pagina, size: 20, sort: … }`; `sort` es `undefined` en «En espera» y «En atención» (orden de llegada del servidor) y `'fechaHora,desc'` en las demás → `PageResponse<VisitaResumen>` |
| `getVisita(id)` · `crearVisita(body)` · `atenderVisita(id)` · `finalizarVisita(id, body)` · `cancelarVisita(id)` | contrato §2 → `Visita` |
| `listarAdministraciones(visitaId)` | `GET /visitas/{id}/administraciones` con `{ size: 100, sort: 'fechaHora,asc' }` → `PageResponse<AdministracionMedicamento>` |
| `getHistorialVisitas(estudianteId, pagina)` · `getHistorialMedicamentos(estudianteId, pagina)` | `GET /estudiantes/{id}/visitas` · `/administraciones` con `{ page: pagina, size: 5 }` |

- [ ] `pnpm test src/lib/fechas.test.ts src/features/visitas && pnpm lint && pnpm build` → en verde.

### Tarea 2: Detalle de la visita y pasos de la atención

- [ ] **Prueba** `VisitaDetallePage.test.tsx`, montando la página en `/visitas/:id` con rol ENFERMERIA:

```tsx
it('en atención, marca el paso de administrar y pide la atención brindada', async () => {
  // GET /visitas/9 → EN_ATENCION; GET /estudiantes/7/datos-criticos; GET /visitas/9/administraciones → vacío
  expect(await screen.findByText('Administrar medicamento, si corresponde')).toHaveAttribute('aria-current', 'step')
  await usuario.click(screen.getByRole('button', { name: 'Finalizar visita' }))
  expect(screen.getByText('Escriba la atención brindada antes de finalizar la visita.')).toBeVisible()
  expect(api.peticiones.some((p) => p.url.endsWith('/finalizar'))).toBe(false)
})
it('finaliza con la atención escrita y queda en solo lectura', async () => {
  await usuario.type(await screen.findByLabelText(/Atención brindada/), 'Reposo e hidratación.')
  await usuario.click(screen.getByRole('button', { name: 'Finalizar visita' }))
  expect(await screen.findByText('Finalizada')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Finalizar visita' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Ver historia clínica' })).toHaveAttribute('href', '/estudiantes/7')
})
```

  Además: `'en espera, ofrece comenzar la atención'`; `'no ofrece cancelar si ya hay medicamentos administrados'`;
  `'un 409 al cancelar muestra el mensaje y vuelve a leer los medicamentos administrados'`;
  `'si no se pueden leer los medicamentos, no dice que no hay'` (con un 500 en `/administraciones` no aparece «No se
  administraron medicamentos en esta visita.» y sí «Reintentar»); `'un 409 al finalizar conserva el texto escrito'`;
  `'una visita inexistente muestra «No se encontró la visita»'`.
- [ ] `pnpm test src/features/visitas/components/VisitaDetallePage.test.tsx` → falla: no existe la página.
- [ ] **Implementa los hooks** en `use-visitas.ts`:

  > **Al ejecutarlo cambió** (manda el código). `guardarVisita(qc, visita, { nueva })` cancela las lecturas en curso, corrige
  > la visita, las listas y el historial que ya están en la caché, inserta la visita nueva en la primera página del historial
  > y relee solo lo que está a la vista; al registrar no se relee el historial, porque sería una lectura clínica más en la
  > bitácora. Atender, finalizar y cancelar llevan además `onError`: con un 409 o sin respuesta segura del servidor, marcan
  > visita, listas e historial para releerlos al abrirlos. Todas las acciones usan `networkMode: 'always'`.

```ts
/** La respuesta de cada acción ya trae la visita completa: se guarda en la caché y no se vuelve a pedir. */
function guardarVisita(qc: QueryClient, visita: Visita) {
  qc.setQueryData(CLAVES_VISITA.visita(visita.id), visita)
  // refetchType 'none': las listas se leen de nuevo cuando alguien las abra, no ahora (RF-08).
  void qc.invalidateQueries({ queryKey: CLAVES_VISITA.listas, refetchType: 'none' })
  void qc.invalidateQueries({ queryKey: CLAVES_ESTUDIANTE.visitas(visita.estudianteId), refetchType: 'none' })
}

export type VisitaRegistrada = { visita: Visita; atencionIniciada: boolean }

export function useRegistrarVisita() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (body: VisitaRequest): Promise<VisitaRegistrada> => {
      const creada = await crearVisita(body)
      try {
        return { visita: await atenderVisita(creada.id), atencionIniciada: true }
      } catch {
        // La visita ya existe: repetir el alta la duplicaría.
        return { visita: creada, atencionIniciada: false }
      }
    },
    onSuccess: ({ visita }) => guardarVisita(qc, visita),
    onError: (error, body) => {
      if (esResultadoIncierto(error)) {
        void qc.invalidateQueries({ queryKey: CLAVES_ESTUDIANTE.visitas(body.estudianteId) })
      }
    },
  })
}
```

  Y `useVisitas(estado, pagina)`, `useVisita(id?)`, `useAdministracionesDeVisita(id?)` (las tres con
  `...POLITICA_LECTURA_CLINICA`; las dos últimas con `enabled: id !== undefined`), `useAtenderVisita()`,
  `useFinalizarVisita()` (`{ id, body }`) y `useCancelarVisita()`, con `onSuccess: (v) => guardarVisita(qc, v)`.
- [ ] **`pasos-atencion.ts`** (separado del componente por la regla `react-refresh/only-export-components`):

```ts
/** Orden de la atención (RF-03, D5). Provisional: si el catálogo de requisitos lo cambia, se cambia solo aquí. */
export const PASOS_ATENCION = [
  { id: 'buscar', nombre: 'Buscar estudiante' },
  { id: 'datos-criticos', nombre: 'Revisar los datos críticos' },
  { id: 'registrar', nombre: 'Registrar la visita' },
  { id: 'administrar', nombre: 'Administrar medicamento, si corresponde' },
  { id: 'finalizar', nombre: 'Escribir la atención brindada y finalizar' },
] as const

/** 'terminado': todos los pasos hechos. */
export type PasoAtencion = (typeof PASOS_ATENCION)[number]['id'] | 'terminado'
```

  `PasosAtencion.tsx` recibe `pasoActual: PasoAtencion` y pinta un `<ol aria-label="Pasos de la atención">`: los anteriores
  al actual con `CheckIcon` y texto `sr-only` «hecho», el actual con `aria-current="step"` en el elemento que contiene el
  nombre, los siguientes en `text-muted-foreground`.
- [ ] **`VisitaDetallePage.tsx`**, de arriba abajo: `PageHeader` «Visita» · `PasosAtencion` (no en una cancelada) ·
  `DatosCriticosPanel` con `useDatosCriticos(visita?.estudianteId)` (cargando, `DatosCriticosSkeleton`; error:
  «No se pudieron cargar los datos críticos») · tarjeta con estudiante, matrícula, fecha (`formatFechaHora`), motivo, estado
  (`Badge`) y «Atendida por» · `AdministracionesVisitaCard` · atención brindada. Carga, 404 y demás errores, como
  `HistoriaClinicaPage.tsx` (la página de fallo solo sin datos o con 404; si falla una relectura, lo que ya se sabía sigue a la
  vista con el aviso encima; «No se encontró la visita», enlace «Ir a Visitas»); id no numérico, `Navigate` a `/visitas`.

| Estado | Paso actual | Qué se ofrece |
|---|---|---|
| `EN_ESPERA` | `registrar` | «La visita está registrada. Pulse «Comenzar la atención» para continuar.» y ese botón (`useAtenderVisita`) |
| `EN_ATENCION` | `administrar`; `finalizar` cuando hay texto en la atención | «Administre un medicamento si corresponde y, al terminar, escriba la atención brindada para finalizar la visita.» y `AtencionBrindadaForm` |
| `ATENDIDO` | `terminado` | Atención en solo lectura, «Visita finalizada.», enlaces «Ver historia clínica» y «Registrar otra visita» (`/visitas/nueva`) |
| `CANCELADO` | — | «Esta visita está cancelada y no admite cambios. Si el estudiante necesita atención, registre una visita nueva.» con enlace a `/visitas/nueva?estudiante=<id>` |

  «Cancelar visita» (`ConfirmDeleteDialog`) solo con la visita abierta y `administraciones.data?.totalElements === 0`: sin ese
  dato no se ofrece. Añade a `ConfirmDeleteDialog` la prop opcional `cancelLabel?: string` (por defecto `"Cancelar"`) y usa
  aquí `cancelLabel="Volver"`, `confirmLabel="Cancelar visita"`, `pendingLabel="Cancelando…"`. Si «Comenzar» o «Cancelar»
  fallan: `toast.error(getErrorMessage(error, …))` y, con un 409, invalida `CLAVES_VISITA.visita(id)`: con `exact: true` si
  falló «Comenzar» y **sin** `exact` si falló «Cancelar». Marca también las listas y el historial del estudiante.
  Ese 409 también llega cuando otra persona ya administró un
  medicamento (contratos §2): al releer también las administraciones, el botón desaparece y la tarjeta muestra por qué.
- [ ] **`AtencionBrindadaForm.tsx`** (`visitaId`, `onEscribir: (hayTexto: boolean) => void`): react-hook-form con
  `atencionSchema`, `LeyendaObligatorios`, `Label required` «Atención brindada», `Textarea`, `ErrorCampo` y errores con
  `mostrarErrorServidor` (`src/features/inventario/form-utils.ts:10`), como `MovimientoForm.tsx:62-75` y `:156-160`.
  Registra el campo con `onChange: (e) => onEscribir(e.target.value.trim() !== '')`. Con un 409 (otra persona cambió la
  visita) **no recargues sola la visita**, porque se perdería el texto: muestra el mensaje y un botón «Ver el estado actual»
  que la invalida con `exact: true`. La visita queda marcada y se relee al volver a abrirla. Éxito: toast «Visita finalizada».
- [ ] **`AdministracionesTable.tsx`** (`administraciones`, `isLoading`, `emptyMessage`, `enlazarVisita?: boolean`), sobre
  `DataTable`: Fecha, Medicamento, Dosis, Cantidad, Administrado por, Alerta (si `tuvoAlertaConfirmada`, `Badge`
  `destructive` «Alerta confirmada» y debajo «Motivo: …»; si no, «—») y, con `enlazarVisita`, el enlace «Ver visita». Los
  textos largos llevan `block min-w-48 whitespace-normal`: `TableCell` usa `whitespace-nowrap`.
  `AdministracionesVisitaCard.tsx` (`visitaId`): tarjeta «Medicamentos administrados» con esa tabla, vacío «No se
  administraron medicamentos en esta visita.»; error: «No se pudieron cargar los medicamentos administrados». No muestra
  saldos: enfermería no los ve (§3).
- [ ] Añade la ruta `/visitas/:id` con `<RoleGuard permiso="visitas">` (la clave ya existe, `permissions.ts:24`) y declárala
  en la tabla `RUTAS` de `src/app/routes.test.tsx` con `['ENFERMERIA']`: así se comprueba que los demás roles no la abren.
- [ ] `pnpm test src/features/visitas src/app && pnpm lint && pnpm build` → en verde.

### Tarea 3: Registrar la visita

- [ ] **Prueba** `RegistrarVisitaPage.test.tsx`, en `/visitas/nueva?estudiante=7` (`patron: '/visitas/nueva'`):

```tsx
it('muestra el estudiante y la fecha sin pedirlos (D2)', async () => {
  expect(await screen.findByText(/Se registra automáticamente al guardar/)).toBeVisible()
  expect(screen.queryByRole('textbox', { name: /Fecha|Estudiante/ })).not.toBeInTheDocument()
})
it('con el motivo vacío no llama a la API', async () => {
  await usuario.click(await screen.findByRole('button', { name: 'Registrar visita' }))
  expect(screen.getByText('Escriba el motivo de la visita.')).toBeVisible()
  expect(api.peticiones.filter((p) => p.method === 'post')).toHaveLength(0)
})
it('si falla el inicio de la atención no repite el alta', async () => {
  // POST /visitas → 201; POST /visitas/9/atender → 500
  await usuario.type(await screen.findByLabelText(/Motivo de la visita/), 'Dolor de cabeza')
  await usuario.click(screen.getByRole('button', { name: 'Registrar visita' }))
  await waitFor(() => expect(ubicacion()).toBe('/visitas/9'))
  expect(api.peticiones.filter((p) => p.url === '/visitas')).toHaveLength(1)
})
```

  Además: `'registra, comienza la atención y abre la visita'` (orden: `/visitas`, `/visitas/9/atender`);
  `'sin estudiante, muestra el buscador y ningún formulario'`; `'si los datos críticos no cargan, no ofrece el formulario ni
  dice «Sin alergias registradas»'`; `'si ya hay una visita abierta, ofrece continuarla'`;
  `'si no se puede leer el historial, avisa de que no se comprobó si hay una visita abierta y deja registrar'` (`GET
  /estudiantes/7/visitas` → 500).
- [ ] `pnpm test src/features/visitas/components/RegistrarVisitaPage.test.tsx` → falla: no existe la página.
- [ ] **`use-historial-estudiante.ts`:** `useHistorialVisitas(estudianteId?, pagina)` y
  `useHistorialMedicamentos(estudianteId?, pagina)`, con clave `[...CLAVES_ESTUDIANTE.visitas(id), pagina]` (o
  `administraciones`), `enabled`, `POLITICA_LECTURA_CLINICA` y `placeholderData: keepPreviousData`; y:

```ts
/** Visita sin finalizar del estudiante. Comparte la consulta con la primera página del historial: no pide nada más. */
export function useVisitaAbierta(estudianteId: number | undefined) {
  const consulta = useHistorialVisitas(estudianteId, 0)
  const abierta = consulta.data?.content.find((v) => esVisitaAbierta(v.estadoVisita)) ?? null
  // Sin el error, un fallo parecería «no tiene ninguna visita abierta».
  return {
    abierta,
    cargando: consulta.isLoading,
    error: consulta.error,
    reintentar: () => void consulta.refetch(),
    reintentando: consulta.isFetching,
  }
}
```

- [ ] **`RegistrarVisitaPage.tsx`:** lee `?estudiante=` con `leerId`; `const registrar = useRegistrarVisita()` (C06 usa ese nombre).
  - Sin estudiante: `PasosAtencion` en `buscar` y una tarjeta con el `BuscadorEstudiante` que creó C03
    (`origen="visita"`, `autoFocus`, `onSeleccionar={(e) => setSearchParams({ estudiante: String(e.id) })}`; comprueba su
    firma en el archivo).
  - Con estudiante: `PasosAtencion` en `registrar`, `DatosCriticosPanel` y debajo `VisitaForm`. Mientras carga,
    `DatosCriticosSkeleton`; con error, `MensajePagina` («No se encontró al estudiante» si es 404; si no, `getErrorMessage`
    y «Reintentar») y «Buscar otro estudiante».
  - `useVisitaAbierta(datos.data ? estudianteId : undefined)`: si hay una, recuadro con `border-warning` (sin rojo): «Este
    estudiante ya tiene una visita en espera/en atención del <fecha>.» y el enlace «Continuar visita» (`/visitas/:id`). No
    impide registrar otra. Si trae `error`, en ese lugar `ErrorCarga` (C02) con «No se pudo comprobar si el estudiante tiene una
    visita abierta», `reintentar` y `reintentando`; tampoco impide registrar.
  - Al enviar: `registrar.mutateAsync({ estudianteId, motivoConsulta })`, toast «Visita registrada» (si `!atencionIniciada`, con la
    descripción «Pulse «Comenzar la atención» para continuar.») y navegación a `/visitas/<id>` con `{ replace: true }`
    («Atrás» no vuelve al formulario enviado).
  `VisitaForm.tsx` (`datos: DatosCriticosResponse`, `onSubmit: (values) => Promise<void>`): `LeyendaObligatorios`; un `<dl>`
  con Estudiante (nombre y matrícula) y Fecha («Hoy, <fecha>. Se registra automáticamente al guardar.», con
  `const [hoy] = useState(() => new Date())` y `formatFecha`); «Motivo de la visita» obligatorio (`Textarea`); botón
  «Registrar visita» / «Guardando…». Los errores van con `mostrarErrorServidor`; si `esResultadoIncierto(error)`, añade al
  mensaje «Antes de repetir, compruebe si aparece una visita abierta de este estudiante.»
- [ ] Añade la ruta `/visitas/nueva` (permiso `visitas`) y declárala en `RUTAS` de `routes.test.tsx`.
- [ ] `pnpm test src/features/visitas src/app && pnpm lint && pnpm build` → en verde.

### Tarea 4: Lista de visitas y menú

- [ ] **Prueba** `VisitaListPage.test.tsx`: `'pide las visitas en atención por defecto'` (la petición lleva
  `estado=EN_ATENCION` y ningún `sort`); `'«Todas» no envía estado y ordena de la más reciente a la más antigua'`;
  `'un error muestra «Reintentar» y no el texto de lista vacía'`; `'cambiar el estado vuelve a la primera página'`.
- [ ] `pnpm test src/features/visitas/components/VisitaListPage.test.tsx` → falla: no existe la página.
- [ ] **Implementa `VisitaListPage.tsx`:** `PageHeader` «Visitas» con «Registrar visita» (`/visitas/nueva`); `Select`
  «Estado» (En atención por defecto, En espera, Finalizada, Cancelada, Todas) en `?estado=` y página en `?pagina=` (patrón
  `MovimientoInventarioListPage.tsx:86-98`); un valor desconocido equivale al de por defecto. `DataTable`: Fecha, Estudiante,
  Matrícula, Estado (`Badge`), Atendida por y «Abrir» (con `aria-label` «Abrir la visita de <nombre>»). Vacío: «No hay
  visitas en este estado. Pulse «Registrar visita» para registrar una.» Error: «No se pudieron cargar
  las visitas». `PaginationBar`. Sin columna de motivo ni peticiones por fila.
- [ ] En `routes.tsx` sustituye el marcador de `/visitas`, y quita `proximamente` de `nav-config.ts:53`. Comprueba que
  `NavMain.test.tsx` (C01) sigue en verde para los cuatro roles.
- [ ] `pnpm test && pnpm lint && pnpm build` → en verde.

### Tarea 5: Historial y paso siguiente en la historia clínica

- [ ] Añade a `rutasHistoria` (`src/test/datos-sinteticos.ts`) `'GET /estudiantes/7/visitas'` y
  `'GET /estudiantes/7/administraciones'` con una página vacía: las pruebas de C01 las necesitarán.
- [ ] **Prueba,** ampliando `HistoriaClinicaPage.test.tsx`:

```tsx
it('no pide el historial hasta tener los datos críticos', async () => {
  // GET /estudiantes/7/datos-criticos → 500
  await screen.findByText('No se pudo abrir la historia clínica')
  expect(api.peticiones.some((p) => /\/estudiantes\/7\/(visitas|administraciones)/.test(p.url))).toBe(false)
})
it('con error en el historial no dice que no hay visitas', async () => {
  // datos críticos → 200; GET /estudiantes/7/visitas → 500
  expect(await screen.findByText(/No se pudieron cargar las visitas/)).toBeVisible()
  expect(screen.queryByText('Sin visitas registradas.')).not.toBeInTheDocument()
})
it('con una visita abierta ofrece continuarla', async () => {
  expect(await screen.findByRole('link', { name: 'Continuar visita' })).toHaveAttribute('href', '/visitas/9')
})
```

  Además: `'muestra las visitas y los medicamentos previos con su enlace'` y `'pide el historial de visitas una sola vez'`.
- [ ] `pnpm test src/features/estudiantes/components/HistoriaClinicaPage.test.tsx` → falla: no hay historial ni acción.
- [ ] **Implementa.** `HistorialVisitasCard.tsx` («Visitas»: Fecha, Motivo, Atención brindada, Estado, Atendida por, «Ver
  visita»; motivo y atención con `line-clamp-2 min-w-48 whitespace-normal`; vacío «Sin visitas registradas.»; error:
  «No se pudieron cargar las visitas») y `HistorialMedicamentosCard.tsx` («Medicamentos
  administrados», `AdministracionesTable` con `enlazarVisita`; vacío «Sin medicamentos administrados.»; error: «No se
  pudieron cargar los medicamentos administrados»). Las dos reciben `estudianteId` y llevan `PaginationBar` con la página en
  `useState`; si una falla, los datos críticos y la otra siguen a la vista.
- [ ] `AccionVisitaButton.tsx` (`estudianteId`): con `useVisitaAbierta`, enlace «Registrar visita» a
  `/visitas/nueva?estudiante=<id>` o «Continuar visita» a `/visitas/<id>`; mientras carga, botón «Registrar visita»
  desactivado con `aria-busy`; si el historial falla, «Registrar visita».
- [ ] En `HistoriaClinicaPage.tsx`, **solo en el `return` final** (líneas 86-93): `AccionVisitaButton` como primera acción si
  `usePermiso('visitas')`; «Editar historia clínica» pasa a `variant="outline"`; y orden `DatosCriticosPanel`,
  `HistorialVisitasCard`, `HistorialMedicamentosCard`, `AptitudDonacionCard`, `OtrosDatosHistoriaCard`. No cambies nada antes
  de los datos críticos ni la marca de tiempo de C03: esa ruta se cronometra (criterio 6).
- [ ] `pnpm test && pnpm lint && pnpm build` → en verde.

### Tarea 6: Cierre

- [ ] §10 de `LINEAMIENTOS_SOFTWARE.md`, en los **dos** repositorios y con el mismo texto: «RF-03 y RF-04 Visitas y
  administración» → Parcial (visitas completas; falta administrar, plan C06); «Flujo de atención (D5)» → Cumple; «Menú por
  rol (D3)»: Visitas ya no es un marcador.
- [ ] `CLAUDE.md`: visitas deja de estar en «Still placeholders»; añade `/visitas`, `/visitas/nueva` y `/visitas/:id`, y los
  endpoints de visitas a «API paths».

## No hacer

- No construyas el formulario de administración ni el diálogo de alerta (C06), ni envíes `alertasConfirmadas`.
- No muestres signos vitales, observaciones, reacciones adversas ni traslados. No añadas citas ni una pantalla de cola.
- No precargues la historia ni el historial al pasar el puntero o al listar. No vuelvas a consultar cada cierto tiempo.

## Verificación final

- [ ] `pnpm lint && pnpm test && pnpm build` en verde; anota la salida.
- [ ] Manual, con la API en marcha y datos sintéticos, como enfermería y **sin usar el menú**: buscar un estudiante en Inicio
  → se ven sus datos críticos → «Registrar visita» → la pantalla ya trae estudiante y fecha → escribir el motivo → se abre la
  visita «En atención» → escribir la atención → «Finalizar visita» → «Finalizada» en solo lectura → «Ver historia clínica» →
  la visita aparece en «Visitas» sin recargar.
- [ ] Registrar otra visita y volver a la historia sin finalizar: el botón dice «Continuar visita».
- [ ] «Cancelar visita» en una sin medicamentos: pasa a «Cancelada» y aparece en la lista con el filtro «Cancelada».
- [ ] Detener la API y abrir la lista de visitas y otra historia: mensaje de conexión y «Reintentar»; nunca «No hay visitas en este
  estado» ni «Sin alergias registradas».
- [ ] Recorrer «Registrar visita» solo con el teclado: el foco se ve y el orden es buscador, motivo, botón.
