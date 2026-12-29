# C11 · Pantallas de requisiciones y de campañas de donación

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea por
> tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en 00-indice.md.

**Objetivo:** sustituir los dos marcadores que quedan en el menú por pantallas sencillas que funcionan.
**Atiende:** D-15 y D-02. Es **valor agregado**: no responde a ningún RF ni a un criterio de aceptación.
**Requiere:** C05 (y `BuscadorEstudiante`, de C03) · **Va con:** B09

> **Es lo primero que se recorta si falta tiempo.** Si se recorta, no hagas nada de este plan: C12 quita las dos entradas.

## Por qué

- `/donaciones` y `/requisiciones` son marcadores «Próximamente» (`src/app/routes.tsx:106-121`, `nav-config.ts:54-60` y `:82-88`)
  que ven tres de los cuatro roles. D-15 decidió construirlas.
- El backend ya las atiende (`OrdenRequisicionController`, `CampaniaDonacionController`), y sus permisos ya están en el cliente
  (`src/app/permissions.ts:33-40`): no añadas claves.
- Dos comportamientos del servidor confundirían si la pantalla no los explica: recibir una requisición **no** cambia el saldo
  (`OrdenRequisicionServiceImpl.recibir`) y una campaña rechazada queda como `CANCELADA`, con `motivoRechazo`
  (`CampaniaDonacionService.rechazar`).

> **Ejecutado el 28-dic-2026.** El código manda donde difiera de este plan: el filtro y la página van en la dirección; la tabla de campañas
> también lleva «N.º», porque los avisos nombran la campaña por su número; «Actualizar» sigue a la vista con notificados y con la campaña
> cerrada, porque el envío continúa; y si no se sabe si algo se guardó, se pide buscarlo en la lista. `ConfirmDeleteDialog` devuelve el foco al
> diálogo de atrás cuando el botón que lo abrió desaparece: sin eso, con el teclado no se podía seguir. La verificación final se recorrió en
> Chromium con el servidor real, un servidor de correo local y datos sintéticos. **No comprobado:** lector de pantalla y Safari.

## Diseño

- **Contrato:** `contratos.md` §8. Estados y quién hace cada paso (comprobado en los controladores y en `Permisos.java`):

| | Crear y consultar | Decidir |
|---|---|---|
| Requisición: Pendiente → Aprobada → Recibida, o Pendiente → Rechazada | Enfermería, almacén, administración | Almacén y administración (`requisicionesAprobar`) |
| Campaña: Solicitada → Abierta → Cerrada; se puede cancelar en las dos primeras | Enfermería crea, cierra y cancela (`donacionesGestionar`); administración consulta | Administración aprueba o rechaza (`donacionesAprobar`) |

- **Una página por módulo**, con filtro por estado, tabla, «Ver» en un diálogo y las acciones dentro del diálogo. Sin rutas nuevas.
- **Recibir no mueve el saldo.** Se dice antes de confirmar y después. Almacén tiene el enlace «Registrar entrada» de cada artículo;
  administración no puede abrir esa pantalla y ve «Avise a almacén». El servidor anota como recibida **toda** la cantidad pedida: también
  se dice.
- **`aprobadoPor` es la última persona que decidió:** al recibir, el servidor lo sustituye. La etiqueta depende del estado; nunca digas
  «Aprobada por» en una requisición recibida.
- **Administración no ve ningún dato del estudiante** (D-05), ni aunque el servidor lo enviara por error: sus columnas y su detalle no
  leen esos campos, y no pide `GET /campanias-donacion/{id}` (cada lectura es una fila en la bitácora).
- **El mensaje de la campaña lo leen administración y los donantes** (va en el correo). Junto al campo se pide no escribir el nombre, la
  matrícula ni datos de salud del estudiante.
- **Bloqueadas para uso real.** Toda la página lleva un aviso fijo: falta que enfermería valide qué tipos de sangre son compatibles (B09,
  tarea 6). **Detente y pregunta** antes de quitarlo: solo se quita si el usuario confirma esa validación y existe
  `tesis/evidencias/compatibilidad-sanguinea-campanias.md` en el backend.
- **Notificados:** nombre, fecha y si el correo salió. No se muestra la dirección: no hace falta para gestionar la campaña.

## Archivos

**Crear** en `src/features/requisiciones/`: `types.ts`, `labels.ts`, `requisicion-schema.ts`, `hooks/use-requisiciones.ts`,
`components/RequisicionListPage.tsx`, `components/RequisicionForm.tsx`, `components/RequisicionDetalle.tsx`,
`components/MotivoRechazoForm.tsx`; pruebas `requisicion-schema.test.ts` y `components/RequisicionListPage.test.tsx`.
**Crear** en `src/features/donaciones/`: `types.ts`, `labels.ts`, `campania-schema.ts`, `hooks/use-campanias.ts`,
`components/CampaniaListPage.tsx`, `components/CampaniaForm.tsx`, `components/CampaniaDetalle.tsx`,
`components/AvisoUsoReal.tsx`; prueba `components/CampaniaListPage.test.tsx`.
**Modificar:** `src/app/routes.tsx`, `src/app/layout/nav-config.ts`; `src/features/estudiantes/busqueda.ts` y
`src/features/estudiantes/components/BuscadorEstudiante.tsx` (C03); `LINEAMIENTOS_SOFTWARE.md` §10; `CLAUDE.md`.

**Antes de empezar:** en el backend, `grep -rn "listarArticulos" src/main/java` debe encontrar el endpoint de B09. Si no está, haz las
tareas con la API simulada y **detente** antes del recorrido manual.

## Tareas

### Tarea 1: pedir y consultar requisiciones

- [ ] **Prueba** `requisicion-schema.test.ts`:

```ts
const linea = (insumoId: number, cantidadPedida: number) => ({ insumoId, cantidadPedida })
it.each([
  [[linea(0, 1)], 'Seleccione el artículo de inventario.'],
  [[linea(5, 0)], 'Escriba una cantidad entera mayor que 0.'],
  [[linea(5, 1.5)], 'Escriba una cantidad entera mayor que 0.'],
  [[linea(5, 1), linea(5, 2)], 'Este artículo ya está en la requisición; sume la cantidad en una sola línea.'],
])('%o', (detalles, mensaje) => {
  expect(requisicionSchema.safeParse({ detalles }).error?.issues[0].message).toBe(mensaje)
})
```

  `RequisicionListPage.test.tsx` (las páginas se arman con `paginaDe`, de C05):

```tsx
const orden = (cambios: Partial<OrdenRequisicion> = {}): OrdenRequisicion => ({
  id: 12, estado: 'PENDIENTE', solicitadoPor: 'enfermeria-prueba', aprobadoPor: null,
  fechaSolicitud: '2027-01-11T14:00:00Z', fechaRecepcion: null, motivoRechazo: null,
  detalles: [{ id: 1, insumoId: 5, insumoNombre: 'Material de prueba', cantidadPedida: 10, cantidadRecibida: 0 }], ...cambios,
})
const LISTA = 'GET /ordenes-requisicion'

it('enfermería pide un artículo sin consultar el inventario', async () => {
  const api = simularApi({
    [LISTA]: { body: paginaDe([]) },
    'GET /ordenes-requisicion/articulos': {
      body: [{ id: 5, nombre: 'Material de prueba', tipo: 'INSUMO', unidadMedida: 'unidad' }],
    },
    'POST /ordenes-requisicion': { status: 201, body: orden() },
  })
  const { usuario } = renderConRol(<RequisicionListPage />, { rol: 'ENFERMERIA' })
  await usuario.click(await screen.findByRole('button', { name: 'Nueva requisición' }))
  await usuario.click(await screen.findByRole('combobox', { name: /^Artículo 1/ }))
  await usuario.click(await screen.findByRole('option', { name: 'Material de prueba' }))
  await usuario.type(screen.getByRole('spinbutton', { name: /^Cantidad 1/ }), '10')
  await usuario.click(screen.getByRole('button', { name: 'Enviar requisición' }))
  expect(await screen.findByText('Requisición enviada')).toBeVisible()
  expect(api.peticiones.find((p) => p.method === 'post')?.cuerpo).toEqual({ detalles: [{ insumoId: 5, cantidadPedida: 10 }] })
  expect(api.peticiones.some((p) => p.url.startsWith('/insumos'))).toBe(false)
})
it('pide las más recientes primero y filtra por estado', async () => {
  // Abre, elige «Aprobada» en «Estado» y espera la segunda petición.
  expect(api.peticiones[0].params).toEqual({ page: 0, size: 20, sort: 'fechaSolicitud,desc' })
  expect(api.peticiones.at(-1)?.params).toMatchObject({ estado: 'APROBADA', page: 0 })
})
it('un fallo no se presenta como «no hay requisiciones»', async () => {
  // LISTA → 500
  expect(await screen.findByText(/^No se pudieron cargar las requisiciones/)).toBeVisible()
  expect(screen.queryByText(/^No hay requisiciones/)).not.toBeInTheDocument()
})
```

- [ ] `pnpm test src/features/requisiciones` → falla: los módulos no existen.
- [ ] **Implementa** `types.ts`:

```ts
export type EstadoOrden = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'RECIBIDA'
export type ArticuloRequisicion = { id: number; nombre: string; tipo: TipoInsumo; unidadMedida: string | null }
export type DetalleOrden = {
  id: number; insumoId: number; insumoNombre: string; cantidadPedida: number; cantidadRecibida: number
}
/** OrdenRequisicionResponse. `aprobadoPor` es la última persona que decidió: quien aprobó, rechazó o recibió. */
export type OrdenRequisicion = {
  id: number; estado: EstadoOrden; solicitadoPor: string; aprobadoPor: string | null
  fechaSolicitud: string; fechaRecepcion: string | null; motivoRechazo: string | null; detalles: DetalleOrden[]
}
export type DecisionOrden = { id: number; accion: 'aprobar' | 'recibir' } | { id: number; accion: 'rechazar'; motivo: string }
```

  (`TipoInsumo` es de `src/features/inventario/types.ts`.) `labels.ts`:

```ts
export const ESTADO_ORDEN_LABELS: Record<EstadoOrden, string> = {
  PENDIENTE: 'Pendiente', APROBADA: 'Aprobada', RECHAZADA: 'Rechazada', RECIBIDA: 'Recibida',
}
/** El servidor sustituye `aprobadoPor` al recibir: la etiqueta depende del estado. */
export const DECIDIDA_POR: Record<EstadoOrden, string | null> = {
  PENDIENTE: null, APROBADA: 'Aprobada por', RECHAZADA: 'Rechazada por', RECIBIDA: 'Recibida por',
}
```

  `requisicion-schema.ts` (`z` de `'zod/v4'`; los mensajes de artículo y cantidad son los de `inventario-schemas.ts:14` y `:16`):

```ts
export const requisicionSchema = z
  .object({
    detalles: z.array(
      z.object({
        insumoId: z.number({ error: MSG.articulo }).int().min(1, MSG.articulo),
        cantidadPedida: z.number({ error: MSG.cantidad }).int(MSG.cantidad).min(1, MSG.cantidad),
      }),
    ),
  })
  .superRefine(({ detalles }, ctx) => {
    const vistos = new Set<number>()
    detalles.forEach(({ insumoId }, i) => {
      if (vistos.has(insumoId)) {
        ctx.addIssue({ code: 'custom', path: ['detalles', i, 'insumoId'], message: MSG.repetido })
      }
      vistos.add(insumoId)
    })
  })
export type RequisicionFormValues = z.infer<typeof requisicionSchema>
```

- [ ] **Implementa** `hooks/use-requisiciones.ts`:

```ts
const RUTA = '/ordenes-requisicion'
const CLAVES = {
  listas: ['requisiciones', 'lista'] as const,
  articulos: ['requisiciones', 'articulos'] as const,
}

export function useRequisiciones(estado: EstadoOrden | null, pagina: number) {
  return useQuery({
    queryKey: [...CLAVES.listas, estado, pagina],
    queryFn: () =>
      apiClient
        .get<PageResponse<OrdenRequisicion>>(RUTA, {
          params: { ...(estado ? { estado } : {}), page: pagina, size: 20, sort: 'fechaSolicitud,desc' },
        })
        .then((r) => r.data),
    placeholderData: keepPreviousData,
  })
}

/** Artículos que se pueden pedir. No uses /insumos: enfermería y administración reciben 403. */
export function useArticulosRequisicion() {
  return useQuery({
    queryKey: CLAVES.articulos,
    queryFn: () => apiClient.get<ArticuloRequisicion[]>(`${RUTA}/articulos`).then((r) => r.data),
  })
}

export function useCrearRequisicion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: RequisicionFormValues) => apiClient.post<OrdenRequisicion>(RUTA, body).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: CLAVES.listas }),
  })
}

export function useDecidirRequisicion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (d: DecisionOrden) =>
      apiClient
        .post<OrdenRequisicion>(`${RUTA}/${d.id}/${d.accion}`, d.accion === 'rechazar' ? { motivo: d.motivo } : undefined)
        .then((r) => r.data),
    // También si falla: un 409 significa que otra persona ya decidió.
    onSettled: () => qc.invalidateQueries({ queryKey: CLAVES.listas }),
  })
}
```

- [ ] **Implementa** `RequisicionForm.tsx` (props `onSubmit: (values: RequisicionFormValues) => Promise<void>` y `onCancel`), con
  `MovimientoForm.tsx:40-172` como patrón. Cambia: `useFieldArray({ control: form.control, name: 'detalles' })` con una línea
  inicial `{ insumoId: 0, cantidadPedida: undefined as unknown as number }`; cada línea es un `Combobox` («Artículo N») y un `Input
  type="number"` («Cantidad N», con la unidad del artículo elegido al lado), los dos con `Label required`; «Agregar otro artículo»; «Quitar»
  (`aria-label={`Quitar el artículo ${n}`}`) solo si hay más de una línea; `ErrorCarga` si falla la lista de artículos;
  `mostrarErrorServidor(error, form, [])`; botón «Enviar requisición» / «Enviando…».
- [ ] **Implementa** `RequisicionListPage.tsx`: `PageHeader` «Requisiciones» con «Nueva requisición»; `Select` «Estado» («Todas» y las cuatro
  etiquetas; cambiarlo vuelve a la página 0); `ErrorCarga` («No se pudieron cargar las requisiciones») o `DataTable` con «N.º», «Fecha»
  (`formatFechaHora`), «Solicitada por», «Artículos» (nombre y cantidad pedida de cada uno), «Estado» (`Badge variant="outline"`) y la acción
  «Ver» (`aria-label={`Ver la requisición ${id}`}`); vacío «No hay requisiciones con ese estado.» o, sin filtro, «No hay requisiciones. Use
  «Nueva requisición» para pedir artículos.»; `PaginationBar`. Al crear: toast «Requisición enviada», «Almacén o administración debe
  aprobarla.».
- [ ] `pnpm test src/features/requisiciones && pnpm lint && pnpm build` → en verde.

### Tarea 2: aprobar, rechazar y recibir requisiciones

- [ ] **Prueba**, en el mismo archivo. `ver(rol, orden)` simula la lista con esa orden, abre la página y pulsa «Ver la requisición 12»:

```tsx
it('enfermería consulta, pero no decide', async () => {
  await ver('ENFERMERIA', orden())
  expect(screen.queryByRole('button', { name: /Aprobar|Rechazar|Marcar como recibida/ })).not.toBeInTheDocument()
})
it.each(['ALMACEN', 'ADMIN'] as const)('%s rechaza solo con motivo', async (rol) => {
  // POST /ordenes-requisicion/12/rechazar → orden({ estado: 'RECHAZADA', aprobadoPor: 'prueba', motivoRechazo: 'Sin presupuesto' })
  await usuario.click(screen.getByRole('button', { name: 'Rechazar' }))
  await usuario.click(screen.getByRole('button', { name: 'Rechazar la requisición' }))
  expect(await screen.findByText(/^Escriba el motivo del rechazo/)).toBeVisible()
  expect(api.peticiones.some((p) => p.method === 'post')).toBe(false)
  await usuario.type(screen.getByRole('textbox', { name: /^Motivo del rechazo/ }), 'Sin presupuesto')
  await usuario.click(screen.getByRole('button', { name: 'Rechazar la requisición' }))
  expect(await screen.findByText('Rechazada por prueba')).toBeVisible()
  expect(api.peticiones.find((p) => p.method === 'post')?.cuerpo).toEqual({ motivo: 'Sin presupuesto' })
})
it('recibir avisa de que el saldo no cambia y lleva a almacén a registrar la entrada', async () => {
  // Orden APROBADA; POST …/recibir → RECIBIDA, aprobadoPor 'prueba', cantidadRecibida 10
  await usuario.click(screen.getByRole('button', { name: 'Marcar como recibida' }))
  expect(within(screen.getByRole('alertdialog')).getByText(/no cambia el saldo/)).toBeVisible()
  await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Marcar como recibida' }))
  expect(await screen.findByText('Recibida por prueba')).toBeVisible()
  expect(screen.queryByText(/^Aprobada por/)).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Registrar entrada de Material de prueba' })).toHaveAttribute(
    'href', '/inventario/movimientos?articulo=5&registrar=entrada',
  )
})
it('administración no recibe un enlace que no puede abrir', async () => {
  await ver('ADMIN', orden({ estado: 'RECIBIDA', aprobadoPor: 'almacen-prueba' }))
  expect(screen.queryByRole('link', { name: /^Registrar entrada/ })).not.toBeInTheDocument()
  expect(screen.getByText(/Avise a almacén/)).toBeVisible()
})
```

  Además `'aprobar usa POST /aprobar y muestra quién la aprobó'` y `'si otra persona ya decidió, muestra el mensaje del servidor, cierra el
  detalle y vuelve a pedir la lista'` (409 al aprobar).
- [ ] `pnpm test src/features/requisiciones` → fallan las nuevas.
- [ ] **Implementa** `MotivoRechazoForm.tsx` con `ExistenciaMinimaForm.tsx:27-86` como patrón: props `{ etiquetaEnviar: string; onSubmit:
  (motivo: string) => Promise<void>; onCancel: () => void }`; esquema `z.object({ motivo: z.string().trim().min(1, 'Escriba el motivo del
  rechazo para que quien hizo la solicitud sepa qué corregir.').max(500, 'El motivo admite como máximo 500 caracteres; resúmalo.') })`;
  `Textarea` con `Label required` «Motivo del rechazo»; `mostrarErrorServidor(error, form, ['motivo'])`.
- [ ] **Implementa** `RequisicionDetalle.tsx`, dentro de un `FormDialog` «Requisición N.º {id}» que abre la página. Props `{ orden:
  OrdenRequisicion; onCambio: (orden: OrdenRequisicion) => void; onConflicto: () => void }`: la página sustituye la orden abierta por la
  respuesta o, con `onConflicto`, cierra el diálogo.
  - Datos: estado, «Solicitada por», fecha, `DECIDIDA_POR[estado]` y `aprobadoPor` en un solo texto («Rechazada por prueba»), motivo si se rechazó, y una tabla con artículo, cantidad
    pedida y, si está recibida, cantidad recibida.
  - Con `usePermiso('requisicionesAprobar')`: «Aprobar» y «Rechazar» en `PENDIENTE`; «Marcar como recibida» en `APROBADA`. Aprobar y recibir usan
    `ConfirmDeleteDialog` con `confirmVariant="default"`; rechazar sustituye los botones por `MotivoRechazoForm` («Rechazar la requisición»).
  - Texto al confirmar la recepción: «Se anotará como recibida toda la cantidad pedida. Esto no cambia el saldo: almacén debe registrar una
    entrada por cada artículo.»
  - En `RECIBIDA`: «Recibir la requisición no cambió el saldo.» y, con `usePermiso('inventarioGestionar')`, «Si todavía no lo hizo, registre la
    entrada de cada artículo.» y un enlace por artículo; sin ese permiso, «Avise a almacén para que registre las entradas.».
  - Error al aprobar o recibir: `toast.error(getErrorMessage(error))`; si es 409, además `onConflicto()`.
- [ ] `routes.tsx:114-121`: `<RequisicionListPage />` con el mismo `RoleGuard`; quita `proximamente` de `nav-config.ts:87`.
- [ ] `pnpm test src/features/requisiciones src/app && pnpm lint && pnpm build` → en verde.

### Tarea 3: campañas, para enfermería

- [ ] **Prueba** `CampaniaListPage.test.tsx`:

```tsx
const campania = (cambios: Partial<CampaniaDonacion> = {}): CampaniaDonacion => ({
  id: 4, estudianteObjetivoId: 7, estudianteObjetivoNombre: 'Ana Prueba', grupoSanguineo: null, estado: 'SOLICITADA',
  fechaSolicitud: '2027-01-11T14:00:00Z', fechaAprobacion: null, solicitadaPor: 'enfermeria-prueba', aprobadaPor: null,
  mensaje: 'Mensaje de prueba', motivoRechazo: null, notificaciones: null, ...cambios,
})
const LISTA = 'GET /campanias-donacion'

it.each(['ENFERMERIA', 'ADMIN'] as const)('%s ve el aviso de que no es para uso real', async (rol) => {
  simularApi({ [LISTA]: { body: paginaDe([]) } })
  renderConRol(<CampaniaListPage />, { rol })
  expect(await screen.findByText(/^No use las campañas con personas reales/)).toBeVisible()
})
it('enfermería solicita una campaña para el estudiante que busca', async () => {
  // GET /estudiantes → paginaDe([{ id: 7, matricula: '20990007', nombre: 'Ana', apellido: 'Prueba', carreraNombre: 'Carrera de prueba' }])
  // POST /campanias-donacion → { status: 200, body: campania() }
  await usuario.click(await screen.findByRole('button', { name: 'Nueva campaña' }))
  await usuario.type(screen.getByRole('combobox', { name: 'Buscar estudiante por nombre o matrícula' }), '20990007')
  await usuario.click(await screen.findByRole('option', { name: /Ana Prueba/ }))
  await usuario.type(screen.getByRole('textbox', { name: /^Mensaje/ }), 'Mensaje de prueba')
  await usuario.click(screen.getByRole('button', { name: 'Solicitar campaña' }))
  expect(await screen.findByText('Campaña solicitada')).toBeVisible()
  expect(api.peticiones.find((p) => p.method === 'post')?.cuerpo).toEqual({
    estudianteObjetivoId: 7, mensaje: 'Mensaje de prueba',
  })
})
it('una campaña rechazada no se muestra como cancelada', async () => {
  // LISTA con campania({ estado: 'CANCELADA', motivoRechazo: 'Sin cupo' }) y campania({ id: 5, estado: 'CANCELADA' })
  expect(await screen.findByRole('cell', { name: 'Rechazada' })).toBeVisible()
  expect(screen.getByRole('cell', { name: 'Cancelada' })).toBeVisible()
})
```

  Además: `'sin estudiante no se envía y dice qué falta'` («Busque y elija al estudiante que necesita la donación.»); `'el detalle de enfermería
  trae el tipo de sangre y los notificados, sin direcciones de correo'` (`GET /campanias-donacion/4` con `grupoSanguineo: 'O_NEG'` y una
  notificación con `exito: false` → «O-», «No se pudo enviar» y ningún texto con `@`); y `'cerrar usa POST /cerrar y cancelar, POST /cancelar'`.
- [ ] `pnpm test src/features/donaciones` → falla: los módulos no existen.
- [ ] **Implementa** `types.ts` con los campos de la fábrica `campania` de la prueba (`EstadoCampania = 'SOLICITADA' | 'ABIERTA' | 'CERRADA' |
  'CANCELADA'`; `estudianteObjetivoId`, `estudianteObjetivoNombre`, `grupoSanguineo: GrupoSanguineo | null` y `notificaciones:
  NotificacionCampania[] | null` pueden ser `null`), `NotificacionCampania = { id: number; estudianteId: number; estudianteNombre: string; email:
  string; fechaEnvio: string; exito: boolean }` y `DecisionCampania = { id: number; accion: 'aprobar' | 'cerrar' | 'cancelar' } | { id: number;
  accion: 'rechazar'; motivo: string }`. `labels.ts`:

```ts
export const ESTADO_CAMPANIA_LABELS: Record<EstadoCampania, string> = {
  SOLICITADA: 'Solicitada', ABIERTA: 'Abierta', CERRADA: 'Cerrada', CANCELADA: 'Cancelada',
}
/** El servidor guarda un rechazo como CANCELADA con motivo: se muestra lo que de verdad pasó. */
export function etiquetaCampania({ estado, motivoRechazo }: Pick<CampaniaDonacion, 'estado' | 'motivoRechazo'>): string {
  return estado === 'CANCELADA' && motivoRechazo ? 'Rechazada' : ESTADO_CAMPANIA_LABELS[estado]
}
```

  `campania-schema.ts`: `estudianteObjetivoId: z.number({ error: MSG.estudiante }).int().min(1, MSG.estudiante)` y `mensaje:
  z.string().trim().max(500, 'El mensaje admite como máximo 500 caracteres; resúmalo.')`.
- [ ] **Implementa** `hooks/use-campanias.ts` como `use-requisiciones.ts`, con `RUTA = '/campanias-donacion'` y `POLITICA_LECTURA_CLINICA`
  (`src/features/estudiantes/hooks/use-datos-criticos.ts:10-13`) en las dos lecturas: `useCampanias(estado, pagina)` (mismos parámetros y orden),
  `useCampania(id: number | null)` (`enabled: usePermiso('donacionesGestionar') && id !== null`), `useCrearCampania()` (no envía `mensaje` si está
  vacío) y `useDecidirCampania()` (al terminar invalida la lista y el detalle).
- [ ] **Implementa** `AvisoUsoReal.tsx`: recuadro `border-warning` con `role="note"`: «No use las campañas con personas reales. Falta que
  enfermería valide qué tipos de sangre son compatibles; hasta entonces, son solo para pruebas con datos sintéticos. En cualquier caso, el banco de
  sangre hace sus propias pruebas.»
- [ ] **Implementa** `CampaniaForm.tsx`: `LeyendaObligatorios`; `BuscadorEstudiante` con `origen="campania"` y `onSeleccionar`; al elegir, muestra
  nombre y matrícula con «Cambiar» en lugar del buscador; `Textarea` «Mensaje para los donantes (opcional)» con la ayuda «Lo leerán administración
  y los donantes: no escriba el nombre, la matrícula ni datos de salud del estudiante.»; `mostrarErrorServidor(error, form,
  ['estudianteObjetivoId', 'mensaje'])`; «Solicitar campaña» / «Solicitando…».
  En `busqueda.ts`, `OrigenBusqueda` gana `'campania'`; en `BuscadorEstudiante.tsx`, la condición que llama a `iniciarMedicion` excluye también
  `'campania'`: no es una consulta de historia clínica y no se cronometra.
- [ ] **Implementa** `CampaniaListPage.tsx` y `CampaniaDetalle.tsx` como los de requisiciones, con `AvisoUsoReal` encima de la tabla:
  - Columnas: «Fecha», «Estudiante» (solo con `donacionesGestionar`), «Solicitada por», «Mensaje» («—» si no hay), «Estado» (`etiquetaCampania`)
    y «Ver» (`aria-label={`Ver la campaña ${id}`}`). En el filtro, `CANCELADA` se llama «Cancelada o rechazada».
  - «Nueva campaña» solo con `donacionesGestionar`. Al crear: toast «Campaña solicitada», «Administración debe aprobarla antes de avisar a los
    donantes.»
  - Detalle de enfermería: usa `useCampania(id)`; tipo de sangre (`etiquetaTipoSangre`, de `src/features/estudiantes/labels.ts`), motivo del rechazo
    y notificados («Enviado» / «No se pudo enviar»). `ABIERTA` sin notificados: «Todavía no hay donantes notificados. El envío puede tardar un
    momento; si sigue así, no hay donantes aptos registrados.» con «Actualizar» (`refetch`).
  - «Cerrar campaña» en `ABIERTA` («Deja de buscar donantes. No se puede reabrir.») y «Cancelar campaña» en `SOLICITADA` y `ABIERTA` («No se puede
    deshacer.»), con `ConfirmDeleteDialog`.
- [ ] `pnpm test src/features/donaciones src/features/estudiantes && pnpm lint && pnpm build` → en verde.

### Tarea 4: campañas, para administración

- [ ] **Prueba:**

```tsx
it('administración no ve ningún dato del estudiante, ni aunque el servidor lo enviara', async () => {
  const api = simularApi({ [LISTA]: { body: paginaDe([campania({ grupoSanguineo: 'O_NEG' })]) } })
  const { usuario } = renderConRol(<CampaniaListPage />, { rol: 'ADMIN' })
  const ver = await screen.findByRole('button', { name: 'Ver la campaña 4' })
  expect(screen.queryByRole('columnheader', { name: 'Estudiante' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Nueva campaña' })).not.toBeInTheDocument()
  await usuario.click(ver)
  expect(screen.queryByText(/Ana Prueba|O-|O_NEG/)).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Cerrar campaña|Cancelar campaña/ })).not.toBeInTheDocument()
  expect(api.peticiones.map((p) => p.url)).toEqual(['/campanias-donacion'])
})
```

  Además `'aprobar advierte que se envían correos y usa POST /aprobar'` y `'rechazar exige el motivo'` (como en la tarea 2, con «Rechazar la
  campaña»). En `'enfermería no aprueba ni rechaza'`, esos dos botones no existen.
- [ ] `pnpm test src/features/donaciones` → fallan.
- [ ] **Implementa** en `CampaniaDetalle.tsx`, con `usePermiso('donacionesAprobar')` y estado `SOLICITADA`: «Aprobar» (confirmación: «Se enviará un
  correo a los donantes aptos y no se puede deshacer. Hágalo solo con datos sintéticos: enfermería todavía no ha validado la compatibilidad.») y
  «Rechazar» (`MotivoRechazoForm`, «Rechazar la campaña»). Sin `donacionesGestionar`, el detalle usa la fila de la lista: no llama a `useCampania` con
  un id.
- [ ] `routes.tsx:106-113`: `<CampaniaListPage />` con el mismo `RoleGuard`; quita `proximamente` de `nav-config.ts:59`. Si en `routes.tsx` ya no queda
  ningún marcador, quita también la importación de `PlaceholderPage` y la constante `PROXIMAMENTE`: sin uso, `pnpm build` falla. El archivo
  `PlaceholderPage.tsx` lo borra C12.
- [ ] §10 de `LINEAMIENTOS_SOFTWARE.md` (misma edición en los dos repositorios), «Fuera de alcance presente en el cliente»: los marcadores pasan a ser
  pantallas de valor agregado, y las campañas no son para uso real hasta que enfermería valide la compatibilidad. `CLAUDE.md`: salen de «Still
  placeholders» y «API paths» gana `/ordenes-requisicion` y `/campanias-donacion`.
- [ ] `pnpm lint && pnpm test && pnpm build` → en verde.

## No hacer

- No registres entradas de inventario al recibir una requisición, ni añadas recepción parcial, edición o borrado.
- No des a enfermería ni a administración enlaces a `/inventario/…`.
- No escribas en ningún texto que la compatibilidad está validada, ni muestres una tabla de tipos compatibles.
- No añadas nada de estas pantallas a «Inicio», a los reportes ni al escenario de la prueba de usabilidad.
- No cambies el backend: lo que falte se anota en el informe.

## Verificación final

- [ ] `pnpm lint && pnpm test && pnpm build` en verde; anota la salida.
- [ ] Manual, con B09 y Mailpit (`docker compose up -d`) en marcha y datos sintéticos:

| Rol | Paso | Resultado esperado |
|---|---|---|
| Enfermería | Crear una requisición con dos artículos | «Pendiente»; sin botones para decidir |
| Administración | Aprobarla | «Aprobada por …» |
| Almacén | Marcarla como recibida y anotar el saldo del artículo antes y después | El saldo no cambia; «Registrar entrada» abre el formulario con el artículo elegido |
| Enfermería | Crear una campaña | «Solicitada»; el aviso de uso real está visible |
| Administración | Abrirla | Mensaje y quién la solicitó; ni nombre ni tipo de sangre |
| Administración | Rechazar una sin motivo y después con motivo | Pide el motivo; después enfermería la ve como «Rechazada», con el motivo |
| Administración | Aprobar otra | «Abierta»; enfermería ve los notificados al pulsar «Actualizar» |
| Almacén | Escribir `/donaciones` en la dirección | «No tiene permiso para abrir esta página» |

- [ ] Todo el recorrido con teclado, también el buscador dentro del diálogo.
