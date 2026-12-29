# C02 · Fallos de carga, listado de estudiantes y textos que confunden

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea
> por tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en
> 00-indice.md.

**Objetivo:** que un fallo de carga nunca parezca «no hay datos» ni permita duplicar una historia, y que las pantallas
actuales hablen un solo idioma y se puedan usar con teclado y lector de pantalla.
**Atiende:** RF-01, RNF-07, RNF-08, RNF-09, RNF-10 · Panel B: A1, B7, C3, C4, C6, D6 · brechas CT-03, CT-06, CT-07, CT-08,
CE-11 y la parte del cliente de CR-03.
**Requiere:** C01. **Va con:** B02 (contratos §12: se entregan juntos).

## Por qué

- `AlergiasSection.tsx:52` solo lee `data` e `isLoading`: si `GET /estudiantes/{id}/alergias` falla, la tabla dice «Sin
  alergias registradas.» (`:141`). Es un dato clínico falso. Pasa igual en `CondicionesPreexistentesSection.tsx:47`,
  `ContactosSection.tsx:41` y `MedicamentosHabitualesSection.tsx:44`.
- `MedicoReferenciaSection.tsx:82-90` muestra el formulario vacío si falla la lectura, y su `POST` sustituye lo guardado.
- `EstudianteFormPage.tsx:35` convierte el fallo en `null`; `IdentificacionTab.tsx:101-116` interpreta `null` como alta y
  **registra otro estudiante** al guardar.
- `EstudianteListPage.tsx:65, 81, 82` lista cédula, tipo de sangre y seguro de diez personas por página; el contrato §3
  quita esos datos del listado (cada consulta deja una sola fila en la bitácora que no dice de quiénes son).
- Quedan textos en inglés para lectores de pantalla (`ui/sidebar.tsx:205-206, 283, 295, 298`, `ui/dialog.tsx:76`,
  `ui/pagination.tsx:15, 74-96`), botones de icono sin nombre y errores sin enlazar con su campo.

## Diseño

- **Un componente para el fallo:** `ErrorCarga`, con `role="alert"`, el texto de `getErrorMessage(error, contexto)` y
  «Reintentar». Copia el aspecto de `UsuarioListPage.tsx:202-210`.
- **Sección sin datos por un fallo:** se muestra `ErrorCarga` **en lugar** del formulario y de la tabla. Sin la lista no se
  sabe qué antecedentes ya existen. Si falla una actualización pero quedan datos anteriores (`data !== undefined`), se
  muestra `ErrorCarga` encima y la tabla sigue.
- **Edición sin datos:** con un `id` en la dirección, `IdentificacionTab` nunca se monta sin el estudiante cargado. La
  condición es `!estudianteData`, no `isError`: una actualización fallida en segundo plano no borra lo que se escribe.
- **Listado (contratos §3):** el tipo `EstudianteResumenResponse` obliga al compilador a impedir que vuelvan las columnas.
  Funciona también con el backend anterior, que envía campos de más.
- **Tipo de sangre (CE-11):** es un dato crítico, así que se ve en «Historia clínica», pero **se edita solo en
  «Identificación»**, donde ya está (`EstudianteForm.tsx:160-182`). Nada de dos formularios para el mismo campo.
- **A quién avisar:** «la persona encargada del sistema» para fallos técnicos; «administración» para permisos y cuentas
  (ya es así en `MENSAJES_ERROR.prohibido`). Los mensajes del servidor son del backend: no los toques.
- **Contactos propios (B01, contratos §3):** `POST /contactos` ya no rechaza un teléfono repetido; el 409 llega en la segunda
  llamada y solo si el teléfono está en **esa** historia. La rama «reutilizar» de `use-contactos-estudiante.ts:63-85` sobra, y es
  la única que lee los contactos de todos los estudiantes (`GET /contactos`) y dice de quién es un teléfono: se quita.
- La búsqueda con teclado (parte de CT-08) va en C03, que rehace ese componente.

## Archivos

- Crear: `src/components/shared/ErrorCarga.tsx`, `src/app/ErrorBoundary.tsx`
- Crear pruebas: `src/app/ErrorBoundary.test.tsx`, `src/test/textos.test.ts` y, en `src/features/estudiantes/components/`,
  `HistoriaClinicaTab.test.tsx`, `EstudianteFormPage.test.tsx`, `EstudianteListPage.test.tsx`, `ContactosSection.test.tsx`; en
  `src/features/catalogos/components/`, `UnidadMedidaListPage.test.tsx`
- Modificar: `src/components/shared/index.ts`, `ConfirmDeleteDialog.tsx`; `src/components/ui/{sidebar,dialog,sheet,pagination,combobox}.tsx`;
  `src/app/App.tsx`; `src/lib/api-client.ts`, `src/lib/form-errors.ts`; en `src/features/estudiantes/`: `types.ts`,
  `api/estudiantes-api.ts`, `api/contactos-api.ts`, `hooks/use-estudiantes.ts`, `hooks/use-contactos-estudiante.ts`
  y los componentes `AlergiasSection`, `AlergiaForm`,
  `CondicionesPreexistentesSection`, `CondicionPreexistenteForm`, `ContactosSection`, `ContactoForm`,
  `MedicamentosHabitualesSection`, `MedicamentoHabitualForm`, `MedicoReferenciaSection`, `MedicoReferenciaForm`,
  `EstudianteForm`, `EstudianteFormPage`, `EstudianteListPage`, `HistoriaClinicaTab`; `src/features/dashboard/api/dashboard-api.ts`,
  `src/features/dashboard/components/StudentQuickSearch.tsx`; `src/features/catalogos/components/{UnidadMedida,TipoMedicamento}ListPage.tsx`;
  `src/features/inventario/components/{ArticuloInventarioForm,MovimientoForm,ExistenciaMinimaForm,MovimientoInventarioListPage}.tsx`;
  `LINEAMIENTOS_SOFTWARE.md` §10 (dos copias), `CLAUDE.md`

## Tareas

### Tarea 1: las secciones de la historia distinguen fallo y vacío

- [ ] Crea `HistoriaClinicaTab.test.tsx`. Usa `simularApi` y `renderConRol` de C01; declara todas las lecturas de la pestaña:

```tsx
const RUTAS = {
  'GET /estudiantes/7/alergias': { body: [] },
  'GET /alergias': { body: [] },
  'GET /estudiantes/7/condiciones-preexistentes': { body: [] },
  'GET /condiciones-preexistentes': { body: [] },
  'GET /estudiantes/7/contactos': { body: [] },
  'GET /estudiantes/7/medicamentos': { body: [] },
  'GET /estudiantes/7/medico-referencia': { status: 404 },
  'GET /medicamentos': { body: [] },
}
it.each([
  ['alergias', /^No se pudieron cargar las alergias/, 'Sin alergias registradas.', 'Agregar alergia'],
  ['condiciones-preexistentes', /^No se pudieron cargar las condiciones preexistentes/,
    'Sin condiciones preexistentes registradas.', 'Agregar condición'],
  ['contactos', /^No se pudieron cargar los contactos de emergencia/,
    'Sin contactos de emergencia. Agregue al menos uno.', 'Agregar contacto'],
  ['medicamentos', /^No se pudieron cargar los medicamentos habituales/,
    'Sin medicamentos habituales registrados.', 'Agregar medicamento'],
])('si falla %s, lo dice, no afirma que no hay y no deja agregar', async (recurso, error, vacio, boton) => {
  simularApi({ ...RUTAS, [`GET /estudiantes/7/${recurso}`]: { status: 500 } })
  renderConRol(<HistoriaClinicaTab estudianteId={7} />)
  expect(await screen.findByText(error)).toBeInTheDocument()
  expect(screen.queryByText(vacio)).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: boton })).not.toBeInTheDocument()
})
it('si falla el médico de referencia, no ofrece un formulario vacío que lo sustituya', async () => {
  simularApi({ ...RUTAS, 'GET /estudiantes/7/medico-referencia': { status: 500 } })
  renderConRol(<HistoriaClinicaTab estudianteId={7} />)
  expect(await screen.findByText(/^No se pudo cargar el médico de referencia/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Guardar médico de referencia' })).not.toBeInTheDocument()
})
```

  Añade «vacío de verdad»: con `RUTAS` sin cambios aparecen los cuatro textos de vacío y ningún `alert`. Comprueba las rutas
  de los catálogos en `api/catalogos-clinicos-api.ts` antes de ejecutar.
- [ ] `pnpm test src/features/estudiantes/components/HistoriaClinicaTab.test.tsx` → fallan las cinco de error: hoy se ve el
  texto de vacío.
- [ ] Crea `ErrorCarga.tsx` y expórtalo (con su tipo) en `index.ts`:

```tsx
type ErrorCargaProps = {
  error: unknown
  /** Qué no se pudo cargar, sin punto final: «No se pudieron cargar las alergias». */
  contexto: string
  onReintentar: () => void
  reintentando?: boolean
}

/** Fallo de una consulta (RNF-08, C3). Nunca lo sustituyas por el texto de «no hay datos». */
function ErrorCarga({ error, contexto, onReintentar, reintentando = false }: ErrorCargaProps) {
  return (
    <div role="alert" className="space-y-2 rounded-md border border-destructive/30 p-4">
      <p className="text-sm text-destructive">{getErrorMessage(error, contexto)}</p>
      <Button type="button" variant="outline" size="sm" onClick={onReintentar} disabled={reintentando}>
        Reintentar
      </Button>
    </div>
  )
}
```

- [ ] En `AlergiasSection.tsx` toma también `isError, error, refetch, isFetching` de `useList()` y deja el contenido así;
  repítelo en las otras tres secciones con lista y su contexto (los de la prueba):

```tsx
<CardContent className="space-y-6">
  {isError && (
    <ErrorCarga
      error={error}
      contexto="No se pudieron cargar las alergias"
      onReintentar={() => void refetch()}
      reintentando={isFetching}
    />
  )}
  {(isLoading || data !== undefined) && (
    <>{/* AlergiaForm y DataTable, sin cambios */}</>
  )}
</CardContent>
```

- [ ] `MedicoReferenciaSection.tsx`: igual, con «No se pudo cargar el médico de referencia». `data === null` sigue siendo «no
  tiene» (404) y muestra el formulario; solo `undefined` con error lo oculta.
- [ ] El mismo comando → pasan todas.

### Tarea 2: editar nunca crea otro estudiante

- [ ] Crea `EstudianteFormPage.test.tsx` (`patron: '/estudiantes/:id/editar'`, `ruta: '/estudiantes/7/editar'`):

```tsx
it.each([
  [500, 'No se pudo abrir la historia clínica para editarla'],
  [404, 'No se encontró al estudiante'],
])('con %i no muestra ningún formulario', async (status, titulo) => {
  const api = simularApi({ 'GET /estudiantes/7': { status } })
  abrir()
  expect(await screen.findByText(titulo)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Guardar identificación' })).not.toBeInTheDocument()
  expect(api.peticiones.every((p) => p.method === 'get')).toBe(true)
})
```

  Añade «Reintentar abre el formulario con la matrícula cargada» y «con el estudiante cargado, guardar usa PUT y no POST»
  (declara también `GET /catalogos/carreras` y `GET /seguros-medicos`).
- [ ] `pnpm test src/features/estudiantes/components/EstudianteFormPage.test.tsx` → falla: aparece «Guardar identificación».
- [ ] En `EstudianteFormPage.tsx` toma `error, refetch, isFetching` de `useGetById` y sustituye el bloque de las líneas 64-71:

```tsx
if (estudianteIdFromUrl && !estudianteData) {
  if (isLoading) {
    return (/* el mismo PageHeader + Skeleton de hoy */)
  }
  // Sin los datos no se muestra el formulario: vacío, registraría a otro estudiante.
  const noExiste = isApiError(error) && error.status === 404
  return (
    <div className="space-y-6">
      <PageHeader title={titulo} />
      <MensajePagina
        titulo={noExiste ? 'No se encontró al estudiante' : 'No se pudo abrir la historia clínica para editarla'}
        descripcion={
          noExiste
            ? 'El estudiante no existe o fue desactivado. Búsquelo por nombre o matrícula en Estudiantes.'
            : getErrorMessage(error)
        }
        acciones={/* los mismos dos botones de HistoriaClinicaPage.tsx:69-80 */}
      />
    </div>
  )
}
```

- [ ] El mismo comando → pasa.

### Tarea 3: catálogos y pantalla rota

- [ ] Prueba en `UnidadMedidaListPage.test.tsx` (rol `ALMACEN`): con `GET /unidades-medida` 500 aparece
  `/^No se pudieron cargar las unidades de medida/` y no `/^No hay unidades de medida/`. Prueba en `ErrorBoundary.test.tsx`:
  un hijo que lanza en el render deja ver «No se pudo mostrar esta página» y el botón «Recargar la página» (silencia
  `console.error` con `vi.spyOn` en esa prueba). Las dos fallan.
- [ ] `UnidadMedidaListPage.tsx` y `TipoMedicamentoListPage.tsx`: `ErrorCarga` en lugar de `DataTable` si
  `isError && data === undefined` («No se pudieron cargar las unidades de medida» / «los tipos de medicamento»).
- [ ] Catálogos dentro de formularios: si la consulta falla, el selector queda con `disabled` y debajo va `ErrorCarga`. Lo que
  ya estaba elegido en el formulario no se borra.

| Archivo | Consulta | Contexto |
|---|---|---|
| `AlergiasSection` → `AlergiaForm` (prop nueva `errorCatalogo?: ReactNode`) | `useAlergiasCatalogo` | No se pudo cargar el catálogo de alergias |
| `CondicionesPreexistentesSection` → `CondicionPreexistenteForm` (misma prop) | `useCondicionesPreexistentesCatalogo` | No se pudo cargar el catálogo de condiciones preexistentes |
| `AlergiaForm`, `MedicamentoHabitualForm` | `useMedicamentos` | No se pudieron cargar los medicamentos (desde C04, «No se pudieron actualizar…» si la lista ya estaba) |
| `EstudianteForm` | `useCarreras` | No se pudieron cargar las carreras |
| `EstudianteForm` | `useSegurosMedicos` | No se pudieron cargar los seguros médicos (y el `placeholder` pasa a «Seguro médico sin cargar»: hoy diría «Sin seguro médico») |
| `ArticuloInventarioForm` | `useUnidadesMedida` | No se pudieron cargar las unidades de medida |
| `ArticuloInventarioForm` (en lugar de «No hay tipos…») | `useTiposMedicamento` | No se pudieron cargar los tipos de medicamento |
| `MovimientoForm` (solo el aviso; el servidor valida el saldo) | `useExistenciaArticulo` | No se pudo consultar el saldo disponible |

- [ ] Crea `src/app/ErrorBoundary.tsx` y envuelve con él `<AppRoutes />` en `App.tsx`, **dentro** de `AppProviders`:

```tsx
/** Último recurso: un error de programación no deja la pantalla en blanco. No registra datos en la consola. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false }
  static getDerivedStateFromError() {
    return { fallo: true }
  }
  render() {
    if (!this.state.fallo) return this.props.children
    return (
      <MensajePagina
        titulo="No se pudo mostrar esta página"
        descripcion="Recargue la página para continuar; lo que no haya guardado se perdió. Si el problema se repite, avise a la persona encargada del sistema."
        acciones={
          <>
            <Button onClick={() => window.location.reload()}>Recargar la página</Button>
            <Button variant="outline" asChild>
              <a href="/">Ir al inicio</a>
            </Button>
          </>
        }
      />
    )
  }
}
```

- [ ] `pnpm test` → pasa.

### Tarea 4: listado de estudiantes sin datos de salud (contratos §3)

- [ ] Crea `EstudianteListPage.test.tsx`; la fila es `{ id: 7, matricula: '20990007', nombre: 'Ana', apellido: 'Prueba',
  carreraNombre: 'Enfermería' }` y la página, `{ content: [fila], totalElements: 1, totalPages: 1, number: 0, size: 10 }`:

```tsx
it('identifica al estudiante sin cédula, tipo de sangre ni seguro', async () => {
  abrir()
  await screen.findByRole('link', { name: 'Ana Prueba' })
  expect(screen.getAllByRole('columnheader').map((c) => c.textContent)).toEqual([
    'Matrícula', 'Nombre completo', 'Carrera', 'Acciones',
  ])
})
it('cada acción dice sobre quién actúa y abre la pestaña que anuncia', async () => {
  const { usuario } = abrir()
  await usuario.click(await screen.findByRole('button', { name: 'Editar historia clínica de Ana Prueba' }))
  expect(ubicacion()).toBe('/estudiantes/7/editar?tab=historia-clinica')
})
```

  Añade: «Editar identificación de Ana Prueba» lleva a `/estudiantes/7/editar`; con 500 aparece `/^No se pudo cargar la lista
  de estudiantes/` y no «No hay estudiantes registrados.»; y un `DELETE` con 409 muestra el mensaje del servidor en un toast
  y la fila sigue.
- [ ] `pnpm test src/features/estudiantes/components/EstudianteListPage.test.tsx` → falla por las columnas y los nombres.
- [ ] `types.ts`:

```ts
/** Fila de GET /estudiantes: identifica al estudiante, sin datos de salud, cédula ni contacto (RNF-07). */
export type EstudianteResumenResponse = Pick<
  EstudianteResponse, 'id' | 'matricula' | 'nombre' | 'apellido' | 'carreraNombre'
>
```

- [ ] `estudiantes-api.ts`: `searchEstudiantes` devuelve `PageResponse<EstudianteResumenResponse>` y

```ts
type ParametrosListado = { filtro?: string; page?: number; size?: number }

export const estudiantesCrudApi = {
  ...createResourceApi<EstudianteResponse, CreateEstudianteRequest>('/estudiantes'),
  // El listado trae menos datos que el detalle (contratos §3).
  list: (params: ParametrosListado = {}) =>
    apiClient
      .get<PageResponse<EstudianteResumenResponse>>('/estudiantes', { params })
      .then((r) => r.data),
}
```

  El cuarto parámetro de `createCrudHooks` en `use-estudiantes.ts` y el tipo de `getTotalEstudiantes` (`dashboard-api.ts:29-33`)
  pasan a `PageResponse<EstudianteResumenResponse>`.
- [ ] `EstudianteListPage.tsx`: `Column<EstudianteResumenResponse>[]` sin las tres columnas; `ErrorCarga` en lugar de tabla y
  paginación si falla; nombres `Ver historia clínica de …`, `Editar historia clínica de …` (`?tab=historia-clinica`), `Editar
  identificación de …` (icono `IdCardIcon`) y `Desactivar a …`; en el diálogo añade «Si tiene visitas registradas o figura
  en una campaña de donación, el sistema no lo permitirá.»
- [ ] El mismo comando y `pnpm build` → en verde. Si el compilador marca otro uso de un campo retirado, ese uso debe leer
  `GET /estudiantes/{id}`: no amplíes el tipo.

### Tarea 5: el tipo de sangre se ve en «Historia clínica»

- [ ] Prueba en `EstudianteFormPage.test.tsx`: con `?tab=historia-clinica` y `ESTUDIANTE` se ve la región «Tipo de sangre» con
  «O-»; al pulsar «Cambiar en Identificación», `ubicacion()` es `/estudiantes/7/editar`. Falla: no existe.
- [ ] `HistoriaClinicaTab` recibe además `grupoSanguineo: string` y `onIrAIdentificacion: () => void`, y pinta **antes** de
  `AlergiasSection`:

```tsx
<Card role="region" aria-label="Tipo de sangre">
  <CardHeader>
    <CardTitle>Tipo de sangre</CardTitle>
    <CardDescription>Se registra en la pestaña «Identificación».</CardDescription>
  </CardHeader>
  <CardContent className="flex flex-wrap items-center gap-4">
    <p className="text-2xl font-bold">{etiquetaTipoSangre(grupoSanguineo)}</p>
    <Button type="button" variant="outline" size="sm" onClick={onIrAIdentificacion}>
      Cambiar en Identificación
    </Button>
  </CardContent>
</Card>
```

  `EstudianteFormPage` le pasa `estudiante.grupoSanguineo` y `() => cambiarPestana(PESTANA_IDENTIFICACION)`. Actualiza las
  llamadas de `HistoriaClinicaTab.test.tsx`.
- [ ] `pnpm test src/features/estudiantes` → pasa.

### Tarea 6: textos

- [ ] Crea `src/test/textos.test.ts`:

```ts
const FUENTES = import.meta.glob<string>(
  ['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}', '!/src/test/**'],
  { query: '?raw', import: 'default', eager: true },
)
const REGLAS: [string, RegExp][] = [
  ['texto en inglés', /Toggle Sidebar|mobile sidebar|<SheetTitle>Sidebar|>Close<|>Previous<|>Next<|More pages|Go to (previous|next) page|"pagination"\s*\n\s*data-slot/],
  ['tres puntos en lugar de «…»', /\.\.\.["'`]/],
  ['«Opcional» va en la etiqueta, no en el ejemplo', /placeholder="[^"]*[Oo]pcional/],
  ['«Inactivo»: usa «Desactivado»', /['"]Inactivo['"]/],
  ['«administrador del sistema»', /administrador del sistema/],
]
it.each(REGLAS)('ningún archivo tiene: %s', (_regla, patron) => {
  const archivos = Object.entries(FUENTES).filter(([, texto]) => patron.test(texto)).map(([ruta]) => ruta)
  expect(archivos).toEqual([])
})
it('lee los archivos de verdad', () => {
  expect(Object.keys(FUENTES).length).toBeGreaterThan(80)
})
```

- [ ] `pnpm test src/test/textos.test.ts` → fallan las cinco reglas y cada una enumera los archivos que hay que corregir.
- [ ] Corrige:
  - `ui/sidebar.tsx`: «Menú de navegación», «Muestra el menú de navegación en pantallas pequeñas.», «Mostrar u ocultar el
    menú» (283, 295, 298). `ui/dialog.tsx:76, 114` y `ui/sheet.tsx:78`: «Cerrar». `ui/pagination.tsx`: «Paginación», «Página
    anterior», «Anterior», «Página siguiente», «Siguiente», «Más páginas».
  - «...» → «…» en los archivos que lista la prueba.
  - «Opcional» pasa a la etiqueta: «Teléfono (opcional)», «Seguro médico (opcional)», «Correo electrónico (opcional)»,
    «Parentesco (opcional)», «Especialidad (opcional)», «Hospital o clínica (opcional)», «Dosis (opcional)», «Frecuencia
    (opcional)». El ejemplo queda como «Por ejemplo, 809-555-0101» y, donde solo decía «Opcional», sin `placeholder`.
  - `UnidadMedidaListPage.tsx:60` y `TipoMedicamentoListPage.tsx:56`: «Desactivado», como `UsuarioListPage.tsx`. Botón de
    guardar de los dos diálogos: «Guardar cambios» al editar; «Crear unidad» / «Crear tipo» al crear.
  - `api-client.ts:23-24` y `form-errors.ts:5`: «avise a la persona encargada del sistema».
- [ ] El mismo comando y `pnpm test` → pasa.

### Tarea 7: nombres de botones y errores enlazados

- [ ] Pruebas en `UnidadMedidaListPage.test.tsx`: existen los botones «Editar Tableta» y «Desactivar Tableta»; al crear sin
  datos, `getByLabelText(/^Nombre/)` cumple `toHaveAccessibleDescription('Escriba el nombre de la unidad (por ejemplo, «Tableta»).')`.
  En `HistoriaClinicaTab.test.tsx`: al eliminar un medicamento habitual aparece el toast «Medicamento habitual eliminado de la
  historia clínica». Fallan.
- [ ] Añade `aria-label` a los botones de icono de `UnidadMedidaListPage.tsx:113-124` y `TipoMedicamentoListPage.tsx:109-120`
  (`Editar ${row.nombre}`, `Desactivar ${row.nombre}`) y de `MedicamentosHabitualesSection.tsx:109-123` (`Editar el medicamento
  habitual …`, `Eliminar el medicamento habitual …`).
- [ ] Sustituye los `<p className="text-sm text-destructive">` de error de campo por `ErrorCampo`, con
  `aria-describedby={errors.x ? '<id>-error' : undefined}` en el control (patrón `EstudianteForm.tsx:41-71`), en
  `ArticuloInventarioForm.tsx:108, 132, 154, 172, 231`, `MovimientoForm.tsx:102, 125, 140, 153`, `ExistenciaMinimaForm.tsx:65`,
  `UnidadMedidaListPage.tsx:158, 172, 179` y `TipoMedicamentoListPage.tsx:154`. No toques los de `root.servidor`.
- [ ] `MedicamentosHabitualesSection.tsx:127-132`: añade `onSuccess` como en `AlergiasSection.tsx:168-173` (si se estaba
  editando esa fila, `cancelEdit()`; y el toast de la prueba).
- [ ] `pnpm test` → pasa.

### Tarea 8: contactos de emergencia propios (contratos §3)

- [ ] Comprueba que B01 está aplicado: en el backend, `grep -rn "existsByContactoId" src/main/java` encuentra resultados. Si no,
  deja esta tarea sin hacer y dilo en el informe: sin B01, un teléfono repetido todavía falla en `POST /contactos`.
- [ ] Crea `ContactosSection.test.tsx`. La primera prueba ya pasa hoy: protege el alta mientras quitas la rama.

```tsx
const REPETIDO = 'Este estudiante ya tiene un contacto de emergencia con ese teléfono. Edítelo en lugar de agregarlo de ' +
  'nuevo, o escriba otro teléfono.'

it('con el teléfono repetido en esta historia muestra el mensaje del servidor y conserva lo escrito', async () => {
  const api = simularApi({
    'GET /estudiantes/7/contactos': { body: [] },
    'POST /contactos': {
      status: 201, body: { id: 31, nombre: 'Contacto Uno', telefono: '809-555-0101', email: null },
    },
    'POST /estudiantes/7/contactos': errorApi(409, REPETIDO),
  })
  const { usuario } = renderConRol(<ContactosSection estudianteId={7} />)
  await usuario.type(await screen.findByLabelText(/^Nombre/), 'Contacto Uno')
  await usuario.type(screen.getByLabelText(/^Teléfono/), '809-555-0101')
  await usuario.click(screen.getByRole('button', { name: 'Agregar contacto' }))
  expect(await screen.findByText(REPETIDO)).toBeInTheDocument()
  expect(screen.getByLabelText(/^Teléfono/)).toHaveValue('809-555-0101')
  expect(api.peticiones.filter((p) => p.method === 'post').map((p) => p.url)).toEqual([
    '/contactos', '/estudiantes/7/contactos',
  ])
})
```

  Añade «si falla `POST /contactos`, no vincula nada ni pide `GET /contactos`» (409 en esa ruta): falla, porque hoy pide la
  lista de todos los contactos, que la prueba no declara.
- [ ] `pnpm test src/features/estudiantes/components/ContactosSection.test.tsx` → falla solo la segunda.
- [ ] En `use-contactos-estudiante.ts` borra `crearOReutilizarContacto`, `errorDeTelefono`, `normalizarNombre`, `soloDigitos` y
  los imports que queden sin uso; en `contactos-api.ts`, `listContactos`. La mutación queda así:

```ts
mutationFn: async (datos: NuevoContactoEmergencia) => {
  const contacto = await createContacto({
    nombre: datos.nombre.trim(),
    telefono: datos.telefono.trim(),
    email: datos.email,
  })
  return api.create({
    contactoId: contacto.id,
    parentesco: datos.parentesco,
    esPrincipal: datos.esPrincipal,
  })
},
```

- [ ] **Evita contactos sueltos.** Si la segunda llamada responde 409, el contacto de la primera ya quedó guardado sin historia.
  Añade la prueba «con un teléfono que ya está en la lista, avisa sin crear nada» (`GET /estudiantes/7/contactos` devuelve uno
  con `contactoTelefono: '809-555-0101'`; se ve `REPETIDO` y no hay ningún `post`) y, en `ContactosSection.onSubmit`, al empezar la
  rama del alta y antes de `agregarMutation.mutateAsync`:

```ts
if (contactos.some((c) => c.contactoTelefono.trim() === values.telefono.trim())) {
  form.setError('telefono', { message: TELEFONO_REPETIDO }, { shouldFocus: true })
  return
}
```

  `TELEFONO_REPETIDO` es una constante del archivo con el mismo texto que `REPETIDO`. El 409 del servidor se sigue mostrando: cubre
  el caso de que otra persona lo agregue a la vez.
- [ ] El mismo comando y `pnpm build` → en verde. `grep -rn "listContactos\|crearOReutilizar" src` → sin resultados.

### Tarea 9: documentación

- [ ] §10 de `LINEAMIENTOS_SOFTWARE.md`, tabla del cliente, igual en las dos copias: quita los defectos resueltos de «RF-01
  Historia clínica», «Errores (C3)» → Cumple y «Terminología (C4)» → Cumple. No cambies las filas del backend.
- [ ] `CLAUDE.md`, «Errors and forms»: una consulta fallida usa `ErrorCarga`, nunca `emptyMessage`; los listados de estudiantes
  usan `EstudianteResumenResponse`; `src/test/textos.test.ts` vigila los textos.

## No hacer

- No cambies las pantallas que ya distinguen fallo y vacío (`UsuarioListPage`, `ArticuloInventarioListPage`,
  `HistoriaClinicaPage`, tarjetas de Inicio) salvo sus textos.
- No quites cédula ni seguro de la historia ni del formulario: solo del listado.
- No toques «pida que la agreguen» ni la clasificación de medicamentos (C04), ni la búsqueda (C03).
- No añadas reglas nuevas a la §12 de los lineamientos ni cambies mensajes del backend.
- No añadas `componentDidCatch` que escriba en la consola o envíe datos.

## Verificación final

1. `pnpm lint`, `pnpm test`, `pnpm build` → en verde.
2. Con la API de B02 en marcha y datos sintéticos, como enfermería:
   - Estudiantes → cuatro columnas, sin cédula, tipo de sangre ni seguro. En la pestaña de red, la respuesta de
     `GET /estudiantes` tampoco los trae; si los trae, B02 no está integrado: anótalo.
   - Desactivar a un estudiante **con visitas** → mensaje del servidor que explica por qué no se puede; sigue en la lista.
   - Agregar el mismo teléfono en dos estudiantes → se guarda en los dos. Repetirlo en uno de ellos → mensaje del servidor.
   - Editar una historia, detener la API y recargar → «No se pudo abrir la historia clínica para editarla», sin formulario.
     Arrancar la API y «Reintentar» → se abre con sus datos.
   - Con la edición abierta en «Historia clínica», detener la API, cambiar a otro estudiante desde la dirección → ninguna
     sección dice «Sin … registradas».
3. Recorre la edición y los catálogos solo con el teclado: el foco se ve y un lector de pantalla (o el panel de accesibilidad
   del navegador) lee el nombre de cada botón de icono.
4. A 1366×768 y zoom de 100 %, la historia clínica muestra los cuatro datos críticos sin desplazarse (sin contar un número
   inusual de alergias o contactos). Anota el resultado: C03 lo repite con la barra de búsqueda.
