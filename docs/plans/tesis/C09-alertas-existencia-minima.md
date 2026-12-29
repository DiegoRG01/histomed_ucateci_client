# C09 · Atender la alerta de existencia mínima

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea por
> tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en 00-indice.md.

**Objetivo:** que almacén vea las alertas de existencia mínima sin recargar, las marque como atendidas y sepa cuándo quedan
resueltas.
**Atiende:** RF-05 · A6, E6 · CP-02 · criterio 2 · tarea de almacén de la prueba de usabilidad «atender una alerta de
existencia mínima»
**Requiere:** C04 · **Va con:** B06 (se integran a la vez, `contratos.md` §12)

## Por qué

- La única acción de la alerta es «Registrar entrada» (`AlertasExistenciaMinimaCard.tsx:58-66`): no hay nada que «atender»,
  y esa es una de las tres tareas de almacén en la prueba de usabilidad.
- B06 cambia la respuesta de `GET /insumos/alertas-existencia-minima`: cada alerta tiene `id`, estado y fechas. El tipo
  actual (`src/features/inventario/types.ts:82-89`) tiene cinco campos.
- La lista solo se pide al abrir «Inicio» (`use-dashboard-queries.ts:15-22`). Si enfermería administra un medicamento y el
  saldo cruza el mínimo, almacén no se entera hasta que recarga.
- Tras una entrada insuficiente, el aviso dice «Planifique una entrada» (`MovimientoInventarioListPage.tsx:122-126`), justo
  lo que la persona acaba de hacer.

> **Ejecutado el 27-dic-2026.** El código manda donde difiera de este plan: `useAtenderAlerta` no espera la relectura y escribe la
> respuesta en la lista; `guardar` solo cierra el diálogo de su alerta; y un fallo que llega con el diálogo cerrado sale como aviso. La verificación final se recorrió
> en Chromium con el servidor real y datos sintéticos. **No comprobado:** lector de pantalla y Safari.

## Diseño

- **Contrato:** `contratos.md` §5. El servidor abre y resuelve las alertas; el cliente solo las muestra y las marca como
  atendidas. No hay botón «Resolver».
- **Atender no quita la alerta de la lista.** Pasa a «Atendida», con quién y cuándo, y se resuelve sola cuando el saldo supera
  el mínimo. La pantalla lo dice antes y después de atender: si no, la persona creerá que falló.
- **La nota es opcional**, máximo 500 caracteres. Vacía, no se envía.
- **Una lista, dos lugares:** `ListaAlertasAbiertas` se usa en la tarjeta de «Inicio» y en la página nueva
  `/inventario/alertas`, que añade las resueltas. La consulta pasa de `dashboard` a `inventario`, que es su dueño.
- **Se actualiza sola cada 60 s** con la pestaña visible. No alarga la sesión: solo la actividad de la persona la renueva
  (`useInactivityLogout.ts`). Estas lecturas no van a la bitácora de historias clínicas.
- **409 al atender** (otra persona se adelantó o el saldo ya subió): se muestra el mensaje del servidor en el diálogo y la
  lista se vuelve a pedir detrás.
- **Color:** `destructive` solo en «Pendiente»; «Atendida» y «Resuelta» van neutras.
- El permiso `alertasExistenciaMinima` ya existe (`permissions.ts:30`): no añadas claves.

## Archivos

**Crear** en `src/features/inventario/`: `aviso-existencia.ts`, `hooks/useAlertasExistencia.ts`,
`components/AtenderAlertaForm.tsx`, `components/ListaAlertasAbiertas.tsx`, `components/AlertasExistenciaPage.tsx`; pruebas:
`aviso-existencia.test.ts`, `components/ListaAlertasAbiertas.test.tsx`, `components/AlertasExistenciaPage.test.tsx`.
**Modificar:** en `src/features/inventario/`: `types.ts`, `labels.ts`, `query-keys.ts`, `inventario-schemas.ts`,
`components/MovimientoInventarioListPage.tsx`; en `src/features/dashboard/`: `components/AlertasExistenciaMinimaCard.tsx`,
`hooks/use-dashboard-queries.ts`, `api/dashboard-api.ts`; `src/app/routes.tsx`, `src/app/layout/nav-config.ts`;
`src/app/routes.test.tsx`, `src/app/layout/NavMain.test.tsx`, `src/test/datos-sinteticos.ts` (C01);
`LINEAMIENTOS_SOFTWARE.md` §10; `CLAUDE.md`.

**Antes de empezar:** en el backend, `grep -rn "/atender" src/main/java` debe encontrar el endpoint de B06 (los de
`/visitas/{id}/atender` no cuentan). Si no está, haz las tareas con la API simulada y **detente** antes del recorrido manual y
de integrar.

## Tareas

### Tarea 1: tipos, consultas y la lista de alertas abiertas

- [ ] En `src/test/datos-sinteticos.ts` añade:

```ts
export function alertaExistencia(cambios: Partial<AlertaExistenciaMinima> = {}): AlertaExistenciaMinima {
  return {
    id: 31, insumoId: 5, insumoNombre: 'Material de prueba', stockActual: 3, stockMinimo: 5, unidadMedida: 'unidad',
    estado: 'PENDIENTE', saldoAlAbrir: 4, minimoAlAbrir: 5, fechaApertura: '2027-01-11T14:00:00Z',
    fechaAtencion: null, atendidaPor: null, notaAtencion: null, fechaCierre: null, ...cambios,
  }
}
```

- [ ] **Prueba** `ListaAlertasAbiertas.test.tsx`:

```tsx
const RUTA = '/insumos/alertas-existencia-minima'
const ATENDIDA = alertaExistencia({
  estado: 'ATENDIDA', fechaAtencion: '2027-01-11T15:00:00Z', atendidaPor: 'almacen-prueba',
  notaAtencion: 'Se pidió a compras',
})
const abrirDialogo = async (usuario: UserEvent) =>
  usuario.click(await screen.findByRole('button', { name: 'Atender la alerta de Material de prueba' }))

it('atender guarda la nota y la alerta sigue en la lista, ya atendida', async () => {
  let atendida = false
  const api = simularApi({
    [`GET ${RUTA}`]: () => ({ body: [atendida ? ATENDIDA : alertaExistencia()] }),
    [`POST ${RUTA}/31/atender`]: () => {
      atendida = true
      return { body: ATENDIDA }
    },
  })
  const { usuario } = renderConRol(<ListaAlertasAbiertas />, { rol: 'ALMACEN' })
  await abrirDialogo(usuario)
  await usuario.type(screen.getByLabelText('Nota (opcional)'), '  Se pidió a compras ')
  await usuario.click(screen.getByRole('button', { name: 'Marcar como atendida' }))
  expect(await screen.findByText(/^Atendida por almacen-prueba/)).toBeVisible()
  expect(screen.getByText('Nota: Se pidió a compras')).toBeVisible()
  expect(api.peticiones.find((p) => p.method === 'post')?.cuerpo).toEqual({ nota: 'Se pidió a compras' })
  expect(screen.queryByRole('button', { name: /^Atender la alerta/ })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Registrar entrada de Material de prueba' })).toHaveAttribute(
    'href', '/inventario/movimientos?articulo=5&registrar=entrada',
  )
})
it('sin nota, no envía el campo', async () => {
  // Igual que la anterior, sin escribir en la nota.
  expect(api.peticiones.find((p) => p.method === 'post')?.cuerpo).toEqual({})
})
it('si otra persona se adelantó, lo dice y vuelve a pedir la lista', async () => {
  const mensaje = 'Esta alerta ya está atendida. Actualice la lista para ver quién la atendió.'
  const api = simularApi({
    [`GET ${RUTA}`]: { body: [alertaExistencia()] },
    [`POST ${RUTA}/31/atender`]: errorApi(409, mensaje),
  })
  const { usuario } = renderConRol(<ListaAlertasAbiertas />, { rol: 'ALMACEN' })
  await abrirDialogo(usuario)
  await usuario.click(screen.getByRole('button', { name: 'Marcar como atendida' }))
  expect(await screen.findByText(mensaje)).toBeVisible()
  await waitFor(() => expect(api.peticiones.filter((p) => p.method === 'get')).toHaveLength(2))
})
it('una nota de 501 caracteres no se envía', async () => {
  // Con el diálogo abierto: clic en el campo y usuario.paste('x'.repeat(501)); después «Marcar como atendida».
  expect(await screen.findByText('La nota admite como máximo 500 caracteres; resúmala.')).toBeVisible()
  expect(api.peticiones.some((p) => p.method === 'post')).toBe(false)
})
it('un fallo no se presenta como «no hay alertas»', async () => {
  simularApi({ [`GET ${RUTA}`]: { status: 500 } })
  renderConRol(<ListaAlertasAbiertas />, { rol: 'ALMACEN' })
  expect(await screen.findByText(/^No se pudieron cargar las alertas/)).toBeVisible()
  expect(screen.queryByText(/^No hay alertas abiertas/)).not.toBeInTheDocument()
})
it('una alerta nueva aparece sin recargar', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  let alertas: AlertaExistenciaMinima[] = []
  simularApi({ [`GET ${RUTA}`]: () => ({ body: alertas }) })
  renderConRol(<ListaAlertasAbiertas />, { rol: 'ALMACEN' })
  await screen.findByText(/^No hay alertas abiertas/)
  alertas = [alertaExistencia()]
  await act(() => vi.advanceTimersByTimeAsync(60_000))
  expect(await screen.findByText('Material de prueba')).toBeVisible()
})
```

  `afterEach(() => { vi.useRealTimers() })`. `UserEvent` es un tipo de `@testing-library/user-event`.
- [ ] `pnpm test src/features/inventario/components/ListaAlertasAbiertas.test.tsx` → falla: el módulo no existe.
- [ ] **Implementa** `types.ts`: sustituye `AlertaExistenciaMinima` (82-89) por el tipo de `contratos.md` §5, campo por campo,
  con `export type EstadoAlertaExistencia = 'PENDIENTE' | 'ATENDIDA' | 'RESUELTA'` aparte. `labels.ts`:

```ts
export const ESTADO_ALERTA_LABELS: Record<EstadoAlertaExistencia, string> = {
  PENDIENTE: 'Pendiente',
  ATENDIDA: 'Atendida',
  RESUELTA: 'Resuelta',
}
```

  `query-keys.ts`, en lugar de las líneas 14-15 (los hooks que ya invalidan `alertasExistenciaMinima` siguen valiendo, porque
  es el prefijo):

```ts
  /** Prefijo de las alertas de existencia mínima; un movimiento lo invalida entero. */
  alertasExistenciaMinima: ['alertas-existencia-minima'] as const,
  alertasAbiertas: ['alertas-existencia-minima', 'abiertas'] as const,
  alertasResueltas: ['alertas-existencia-minima', 'resueltas'] as const,
```

  `inventario-schemas.ts`: `notaLarga: 'La nota admite como máximo 500 caracteres; resúmala.'` en `MSG` y

```ts
/** Atender una alerta (RF-05). La nota es opcional. */
export const atenderAlertaSchema = z.object({ nota: z.string().trim().max(500, MSG.notaLarga) })
export type AtenderAlertaFormValues = z.infer<typeof atenderAlertaSchema>
```

- [ ] **Implementa** `hooks/useAlertasExistencia.ts`:

```ts
const RUTA = '/insumos/alertas-existencia-minima'
/** El saldo puede bajar por una administración de enfermería: almacén debe verlo sin recargar (RF-05). */
const ACTUALIZAR_CADA_MS = 60_000

/** Pendientes y atendidas, en el orden del servidor (solo almacén). */
export function useAlertasAbiertas() {
  return useQuery({
    queryKey: CLAVES_INVENTARIO.alertasAbiertas,
    queryFn: () => apiClient.get<AlertaExistenciaMinima[]>(RUTA).then((r) => r.data),
    enabled: usePermiso('alertasExistenciaMinima'),
    refetchInterval: ACTUALIZAR_CADA_MS,
  })
}

export function useAlertasResueltas() {
  return useQuery({
    queryKey: CLAVES_INVENTARIO.alertasResueltas,
    queryFn: () =>
      apiClient.get<AlertaExistenciaMinima[]>(RUTA, { params: { estado: 'RESUELTA' } }).then((r) => r.data),
    enabled: usePermiso('alertasExistenciaMinima'),
  })
}

export function useAtenderAlerta() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, nota }: { id: number; nota: string }) =>
      apiClient.post<AlertaExistenciaMinima>(`${RUTA}/${id}/atender`, nota ? { nota } : {}).then((r) => r.data),
    // También si falla: un 409 significa que la lista que se ve ya no es la actual.
    onSettled: () => qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.alertasExistenciaMinima }),
  })
}
```

- [ ] **Implementa** `AtenderAlertaForm.tsx` con `ExistenciaMinimaForm.tsx:27-86` como patrón. Cambia: props
  `{ alerta: AlertaExistenciaMinima; onSubmit: (values: AtenderAlertaFormValues) => Promise<void>; onCancel: () => void }`;
  `atenderAlertaSchema` con `{ nota: '' }`; sin `LeyendaObligatorios` (no hay obligatorios); el párrafo dice «Saldo
  {stockActual} {unidadMedida} · Existencia mínima {stockMinimo}» y, debajo, «La alerta seguirá en la lista, como atendida,
  hasta que el saldo supere la existencia mínima.»; un `Textarea` con `id="alerta-nota"`, `Label` «Nota (opcional)», ayuda «Por
  ejemplo, qué se pidió y a quién.» y `ErrorCampo`; `mostrarErrorServidor(error, form, ['nota'])`; botones «Cancelar» y
  «Marcar como atendida» («Guardando…» mientras envía).
- [ ] **Implementa** `ListaAlertasAbiertas.tsx`:

```tsx
/** Alertas de existencia mínima abiertas (RF-05, A6). La usan «Inicio» de almacén y la página de alertas. */
export function ListaAlertasAbiertas() {
  const { data, isLoading, isError, error, refetch, isFetching } = useAlertasAbiertas()
  const atender = useAtenderAlerta()
  const [atendiendo, setAtendiendo] = useState<AlertaExistenciaMinima | null>(null)

  async function guardar({ nota }: AtenderAlertaFormValues) {
    if (!atendiendo) return
    await atender.mutateAsync({ id: atendiendo.id, nota })
    toast.success('Alerta atendida', {
      description: `«${atendiendo.insumoNombre}» seguirá en la lista hasta que su saldo supere la existencia mínima.`,
    })
    setAtendiendo(null)
  }

  // …
}
```

  Dibuja, en este orden: `ErrorCarga` («No se pudieron cargar las alertas») si `isError`, sin ocultar los datos anteriores si los hay;
  `Skeleton` si `isLoading`; «No hay alertas abiertas: ningún artículo tiene un saldo igual o inferior a su existencia mínima.» solo si
  `data?.length === 0 && !isError`; un `<ul>` con un `ItemAlerta` por alerta (`key={alerta.id}`: un artículo puede tener otra alerta más
  adelante); y el `FormDialog` «Atender la alerta», con el nombre del artículo como descripción y `AtenderAlertaForm key={atendiendo.id}`
  dentro (patrón `ArticuloInventarioListPage.tsx:149-165`).
  `ItemAlerta`, en el mismo archivo: `li` con el nombre, `Badge` con `ESTADO_ALERTA_LABELS` (`destructive` si `PENDIENTE`,
  `outline` si no), «Saldo N unidad · Existencia mínima M · Abierta el {formatFechaHora(fechaApertura)}»; si `ATENDIDA`, una
  línea «Atendida por {atendidaPor} el {formatFechaHora(fechaAtencion)}» y, si hay nota, «Nota: {notaAtencion}» en un solo
  texto. A la derecha, `Button` «Atender» con `aria-label={`Atender la alerta de ${insumoNombre}`}` **solo si** `PENDIENTE`, y
  el enlace «Registrar entrada» de `AlertasExistenciaMinimaCard.tsx:58-66`, igual, siempre. `formatFechaHora` viene de
  `src/lib/fechas.ts` (C05); si C05 no está hecho, de `../labels`.
- [ ] En `dashboard`: el `CardContent` de `AlertasExistenciaMinimaCard.tsx` pasa a ser `<ListaAlertasAbiertas />`; corrige el
  comentario (10-14). Borra
  `useAlertasExistenciaMinima` de `use-dashboard-queries.ts:14-22` y `getAlertasExistenciaMinima` de `dashboard-api.ts:10-15`,
  con sus importaciones. **No toques las otras funciones de esos dos archivos:** las quita C07.
- [ ] `pnpm test src/features/inventario && pnpm lint && pnpm build` → en verde.

### Tarea 2: página de alertas y menú

- [ ] **Prueba.** En `routes.test.tsx`, añade `/inventario/alertas` a la lista de rutas de `['ALMACEN']` de `RUTAS`. En
  `NavMain.test.tsx`: con `rol: 'ALMACEN'` y `ruta: '/inventario/alertas'`, los enlaces son «Inicio», «Artículos de inventario»,
  «Entradas y salidas», «Alertas de existencia mínima» y «Requisiciones», en ese orden. `AlertasExistenciaPage.test.tsx`:

```tsx
const RUTA = 'GET /insumos/alertas-existencia-minima'
it('las resueltas se piden solo al abrir su pestaña y dicen cuándo se resolvieron', async () => {
  const resuelta = alertaExistencia({ id: 9, estado: 'RESUELTA', stockActual: 40, fechaCierre: '2027-01-12T14:00:00Z' })
  const api = simularApi({ [RUTA]: (p) => ({ body: p.params.estado === 'RESUELTA' ? [resuelta] : [] }) })
  const { usuario } = renderConRol(<AlertasExistenciaPage />, { rol: 'ALMACEN', ruta: '/inventario/alertas' })
  await screen.findByText(/^No hay alertas abiertas/)
  expect(api.peticiones).toHaveLength(1)
  await usuario.click(screen.getByRole('tab', { name: 'Resueltas' }))
  expect(await screen.findByRole('cell', { name: 'Material de prueba' })).toBeVisible()
  expect(screen.getByRole('cell', { name: 'No se atendió' })).toBeVisible()
  expect(ubicacion()).toBe('/inventario/alertas?vista=resueltas')
})
```

  Además `'si fallan las resueltas, lo dice y no afirma que no hay'` (`ruta: '/inventario/alertas?vista=resueltas'`, 500).
- [ ] `pnpm test src/app src/features/inventario` → fallan las tres pruebas nuevas.
- [ ] **Implementa** `AlertasExistenciaPage.tsx`: `PageHeader` «Alertas de existencia mínima»; un párrafo: «Una alerta se abre
  cuando el saldo de un artículo queda igual o inferior a su existencia mínima y se resuelve sola cuando la supera.»; `Tabs`
  con la vista en la URL (patrón `EstudianteFormPage.tsx:43-48` y `:93-108`; parámetro `vista`, valor `resueltas`; sin
  parámetro, «Abiertas»). «Abiertas» muestra `ListaAlertasAbiertas`. «Resueltas» es un componente aparte del mismo archivo (así
  su consulta solo se lanza al montarse): `ErrorCarga` «No se pudieron cargar las alertas resueltas» o `DataTable` con
  «Artículo», «Abierta» (fecha y «saldo {saldoAlAbrir}, mínimo {minimoAlAbrir}»), «Atendida» (`{atendidaPor}, {fecha}`, o «No se
  atendió») y «Resuelta» (`fechaCierre`), con el vacío «Todavía no se ha resuelto ninguna alerta.».
- [ ] `routes.tsx`: ruta `/inventario/alertas` con `<RoleGuard permiso="alertasExistenciaMinima">`, junto a las de inventario
  (162-181). `nav-config.ts:71`: después de «Entradas y salidas», `{ label: 'Alertas de existencia mínima', path:
  '/inventario/alertas', permiso: 'alertasExistenciaMinima' }`. En la cabecera de `AlertasExistenciaMinimaCard.tsx`, un
  `Button variant="link"` «Ver todas las alertas» a `/inventario/alertas`.
- [ ] Si C08 ya está hecho, declara también la ruta en `INTENTO` de `routes.test.tsx`: `'/inventario/alertas': '/insumos'`. Si
  no, dilo en el informe: C08 la necesitará.
- [ ] `pnpm test src/app src/features/inventario && pnpm lint && pnpm build` → en verde.

### Tarea 3: lo que se dice después de una entrada

- [ ] **Prueba** `aviso-existencia.test.ts`:

```ts
const base = { nombre: 'Material de prueba', estabaEnAlerta: true, enAlerta: true }
it.each([
  [{ ...base, tipo: 'ENTRADA' as const }, 'alerta', 'La entrada no alcanza'],
  [{ ...base, tipo: 'SALIDA' as const, estabaEnAlerta: false }, 'alerta', 'Planifique una entrada'],
  [{ ...base, tipo: 'ENTRADA' as const, enAlerta: false }, 'resuelta', 'la alerta quedó resuelta'],
])('%o', (movimiento, nivel, texto) => {
  const aviso = avisoExistencia(movimiento)
  expect(aviso?.nivel).toBe(nivel)
  expect(aviso?.texto).toContain(texto)
})
it('no dice nada si no había alerta o si el servidor no lo informa', () => {
  expect(avisoExistencia({ ...base, tipo: 'ENTRADA', estabaEnAlerta: false, enAlerta: false })).toBeNull()
  expect(avisoExistencia({ ...base, tipo: 'ENTRADA', enAlerta: undefined })).toBeNull()
})
```

- [ ] `pnpm test src/features/inventario/aviso-existencia.test.ts` → falla: el módulo no existe.
- [ ] **Implementa** `aviso-existencia.ts`:

```ts
type Datos = {
  tipo: 'ENTRADA' | 'SALIDA'
  nombre: string
  /** Antes del movimiento. */
  estabaEnAlerta: boolean
  /** Después, según el servidor. undefined: no lo informó. */
  enAlerta: boolean | undefined
}

/** Qué decir de la alerta de existencia mínima después de un movimiento. null: nada. */
export function avisoExistencia({ tipo, nombre, estabaEnAlerta, enAlerta }: Datos) {
  if (enAlerta === undefined) return null
  if (enAlerta) {
    const texto =
      tipo === 'ENTRADA'
        ? `La entrada no alcanza: el saldo de «${nombre}» sigue igual o inferior a su existencia mínima y la alerta sigue abierta.`
        : `El saldo de «${nombre}» quedó igual o inferior a su existencia mínima. Planifique una entrada.`
    return { nivel: 'alerta' as const, texto }
  }
  if (!estabaEnAlerta) return null
  return {
    nivel: 'resuelta' as const,
    texto: `El saldo de «${nombre}» superó su existencia mínima: la alerta quedó resuelta.`,
  }
}
```

  En `registrar` (`MovimientoInventarioListPage.tsx:108-129`), **antes** de `mutateAsync` guarda
  `const estabaEnAlerta = articulos.find((a) => a.id === values.insumoId)?.alertaExistenciaMinima ?? false`. Sustituye el `if` de
  122-126 por: `alerta` → `toast.warning('Alerta de existencia mínima', { description: aviso.texto })`; `resuelta` →
  `toast.success('Alerta resuelta', { description: aviso.texto })`.
- [ ] `pnpm test src/features/inventario && pnpm lint && pnpm build` → en verde.

### Tarea 4: cierre

- [ ] §10 de `LINEAMIENTOS_SOFTWARE.md` (misma edición en los dos repositorios), fila RF-05 del **cliente**: quita «atender la
  alerta de existencia mínima (plan C09)» de lo que falta y añade que las alertas se atienden y se consultan resueltas.
- [ ] `CLAUDE.md`, «API paths»: añade `/insumos/alertas-existencia-minima/{id}/atender`.

## No hacer

- Ningún botón para resolver, borrar o silenciar una alerta, ni para reabrirla.
- No recalcules en el cliente si un artículo está en alerta: lo dice el servidor.
- No muestres estas alertas a enfermería ni a administración, ni las mezcles con las alertas clínicas de C06.
- No añadas notificaciones del navegador, sonidos ni WebSocket.

## Verificación final

- [ ] `pnpm lint && pnpm test && pnpm build` en verde; anota la salida.
- [ ] Manual, con B06 en marcha y datos sintéticos, como almacén:

| Paso | Resultado esperado |
|---|---|
| Registrar una salida que deje un artículo en su existencia mínima | Aviso «Alerta de existencia mínima»; en «Inicio» aparece «Pendiente» |
| En «Inicio», «Atender», escribir una nota y «Marcar como atendida» | «Atendida por …» con la nota; sigue en la lista, sin botón «Atender» |
| «Registrar entrada» desde la alerta, con una cantidad que no alcance | «La entrada no alcanza…»; la alerta sigue abierta |
| Otra entrada que supere el mínimo | «Alerta resuelta»; sale de «Abiertas» y aparece en «Resueltas» con quién la atendió |
| Dos ventanas de almacén: atender en una y luego en la otra, sin recargar | La segunda muestra el mensaje del servidor y su lista se actualiza |
| «Inicio» abierto; en otra sesión, enfermería administra un medicamento hasta cruzar el mínimo (C06) | La alerta aparece en un minuto como máximo, sin recargar |
| `/inventario/alertas` como enfermería y como administración | «No tiene permiso para abrir esta página» |

- [ ] Todo el recorrido con teclado: el foco vuelve al botón «Atender», o a la página, al cerrar el diálogo.
