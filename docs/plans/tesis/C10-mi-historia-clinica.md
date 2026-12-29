# C10 · El estudiante consulta su historia clínica y actualiza sus contactos

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea por
> tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en 00-indice.md.

**Objetivo:** que la cuenta de estudiante vea sus datos críticos y sus visitas, y pueda cambiar solo sus contactos de emergencia.
**Atiende:** RF-10 · B2, B8, D3 · E10 · CP-05
**Requiere:** C02 (y, por el orden de las olas, C05) · **Va con:** B07

## Por qué

- `/mi-historia` es un marcador: «Su historia clínica estará disponible próximamente» (`src/app/routes.tsx:47-57`). La cuenta de
  estudiante entra al sistema y no puede hacer nada, y RF-10 está en el alcance de la tesis.
- Su menú está vacío (`nav-config.ts:20`: «no tiene entrada en el menú»), y D3 pide un menú adaptado a cada rol.
- `DatosCriticosPanel` ya está preparado para otro lector (`sugerenciaSinContactos`, líneas 89-103) y `ContactoForm` no menciona
  a enfermería. `ContactosSection` **no** sirve: usa `/contactos` y `/estudiantes/{id}/contactos`, que son del personal.

> **Ejecutado el 27-dic-2026.** El código manda donde difiera de este plan: las claves de caché llevan el id que devuelve el servidor
> (nunca se envía); un 409 sustituye la página; las mutaciones no esperan la relectura y también releen tras un 403, 404, 409 o un
> resultado incierto; el formulario se bloquea mientras guarda; «Editar» lleva el foco a «Nombre»; y en un teléfono la columna de
> acciones queda fija a la derecha (`DataTable`). La verificación final se recorrió
> en Chromium con el servidor real y datos sintéticos. **No comprobado:** lector de pantalla y Safari.

## Diseño

- **Contrato:** `contratos.md` §6. El cliente nunca envía ni lee de la URL un id de estudiante: el servidor lo toma de la cuenta.
- **Solo `/mi-historia…`.** Ninguna petición a `/estudiantes`, `/visitas`, `/contactos` ni a catálogos: cada una sería un 403 y
  una fila en la bitácora.
- **Página única**, en este orden: datos críticos (`DatosCriticosPanel`, C1), «Mis contactos de emergencia» (lo único que se
  edita) y «Mis visitas».
- **Datos clínicos en modo consulta:** ni un botón para alergias, condiciones o tipo de sangre. Una línea dice qué hacer si algo
  está mal: «Si algún dato clínico no es correcto, avise al personal de enfermería.».
- **Una cuenta sin vincular recibe un solo 409.** Contactos y visitas se montan cuando los datos críticos ya cargaron. Se muestra
  el mensaje del servidor, sin «Reintentar»: repetir no lo arregla, lo resuelve administración.
- **El único contacto no se puede eliminar.** Con uno solo no hay botón «Eliminar» y se explica por qué. El servidor también lo
  impide (409).
- **Al guardar un contacto** se vuelven a pedir los datos críticos y los contactos, no las visitas: cada lectura es una fila en
  la bitácora. Se usa `POLITICA_LECTURA_CLINICA` (`use-datos-criticos.ts:10-13`).
- El permiso `miHistoria` ya existe (`permissions.ts:47-48`): no añadas claves.

## Archivos

**Crear** en `src/features/mi-historia/`: `types.ts`, `query-keys.ts`, `hooks/use-mi-historia.ts`,
`components/MiHistoriaPage.tsx`, `components/MisContactosSection.tsx`, `components/MisVisitasSection.tsx` y
`components/MiHistoriaPage.test.tsx`.
**Modificar:** `src/app/routes.tsx`, `src/app/layout/nav-config.ts`, `src/app/layout/NavMain.test.tsx` (C01),
`src/app/permissions.ts` y `src/features/estudiantes/contacto-schema.ts` (solo comentarios),
`src/features/estudiantes/components/DatosCriticosPanel.tsx` (solo el comentario), `LINEAMIENTOS_SOFTWARE.md` §10, `CLAUDE.md`.

**Antes de empezar:**

- En el backend, `grep -rn "mi-historia" src/main/java` debe encontrar `MiHistoriaController` (B07). Si no está, haz las tareas
  con la API simulada y **detente** antes del recorrido manual.
- Deben existir `src/lib/fechas.ts`, `EstadoVisita` en `src/features/visitas/types.ts` y `ESTADO_VISITA_LABELS` en
  `src/features/visitas/labels.ts`, y `paginaDe` en `src/test/datos-sinteticos.ts` (C05). Si no están, detente y avisa: C05 va
  antes. No los dupliques.

## Tareas

### Tarea 1: datos críticos en modo consulta

- [ ] **Prueba** `MiHistoriaPage.test.tsx`:

```tsx
const contacto = (cambios: Partial<ContactoEstudianteResponse> = {}): ContactoEstudianteResponse => ({
  id: 1, estudianteId: 7, contactoId: 1, contactoNombre: 'Contacto Uno', contactoTelefono: '809-555-0101',
  contactoEmail: null, parentesco: 'Madre', esPrincipal: true, ...cambios,
})
const DOS = [contacto(), contacto({ id: 2, contactoId: 2, contactoNombre: 'Contacto Dos', contactoTelefono: '809-555-0102', esPrincipal: false })]
const VISITA_PROPIA: VisitaPropia = {
  id: 3, fechaHora: '2027-01-11T14:00:00Z', motivoConsulta: 'Dolor de cabeza', atencionBrindada: 'Reposo', estadoVisita: 'ATENDIDO',
}
const rutas = (cambios: Record<string, RutaFalsa> = {}): Record<string, RutaFalsa> => ({
  'GET /mi-historia': { body: DATOS_CRITICOS },
  'GET /mi-historia/contactos': { body: DOS },
  'GET /mi-historia/visitas': { body: paginaDe([VISITA_PROPIA]) },
  ...cambios,
})
const abrir = () => renderConRol(<MiHistoriaPage />, { rol: 'ESTUDIANTE', ruta: '/mi-historia' })

it('muestra los datos críticos y solo pide /mi-historia, sin ningún id de estudiante', async () => {
  const api = simularApi(rutas())
  abrir()
  expect(within(await screen.findByRole('region', { name: 'Alergias' })).getByText('Penicilina')).toBeVisible()
  expect(screen.getByRole('region', { name: 'Tipo de sangre' })).toBeVisible()
  expect(screen.getByRole('region', { name: 'Condiciones preexistentes' })).toBeVisible()
  await screen.findByText('Dolor de cabeza')
  expect(api.peticiones.map((p) => p.url).sort()).toEqual(
    ['/mi-historia', '/mi-historia/contactos', '/mi-historia/visitas'],
  )
  expect(JSON.stringify(api.peticiones)).not.toContain('estudianteId')
})
it('no ofrece cambiar ningún dato clínico ni salir a la historia del personal', async () => {
  simularApi(rutas())
  const { container } = abrir()
  await screen.findByText('Dolor de cabeza')
  expect(screen.queryByRole('button', { name: /alergia|condici|sangre|visita|historia/i })).not.toBeInTheDocument()
  expect(container.querySelector('a[href^="/estudiantes"], a[href^="/visitas"]')).toBeNull()
})
it('con la cuenta sin vincular, dice qué hacer y no pide nada más', async () => {
  const mensaje = 'Su cuenta no está vinculada a un registro de estudiante. Solicite a administración que la vincule.'
  const api = simularApi({ 'GET /mi-historia': errorApi(409, mensaje) })
  abrir()
  expect(await screen.findByText(mensaje)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
  expect(api.peticiones).toHaveLength(1)
})
it('si falla la lectura, no afirma que no hay alergias', async () => {
  const api = simularApi(rutas({ 'GET /mi-historia': { status: 500 } }))
  const { usuario } = abrir()
  expect(await screen.findByText('No se pudo abrir su historia clínica')).toBeVisible()
  expect(screen.queryByText('Sin alergias registradas.')).not.toBeInTheDocument()
  api.rutas['GET /mi-historia'] = { body: DATOS_CRITICOS }
  await usuario.click(screen.getByRole('button', { name: 'Reintentar' }))
  expect(await screen.findByRole('region', { name: 'Alergias' })).toBeVisible()
})
```

- [ ] `pnpm test src/features/mi-historia` → falla: el módulo no existe.
- [ ] **Implementa** `types.ts` y `query-keys.ts`:

```ts
/** GET /mi-historia/visitas: lo que el estudiante ve de cada visita suya (contratos §6). */
export type VisitaPropia = {
  id: number
  fechaHora: string
  motivoConsulta: string
  atencionBrindada: string | null
  estadoVisita: EstadoVisita
}
```

```ts
export const CLAVES_MI_HISTORIA = {
  datosCriticos: ['mi-historia', 'datos-criticos'] as const,
  contactos: ['mi-historia', 'contactos'] as const,
  visitas: (pagina: number) => ['mi-historia', 'visitas', pagina] as const,
}
```

- [ ] **Implementa** `hooks/use-mi-historia.ts` (`BASE = '/mi-historia'`):

```ts
/** Datos críticos de quien inició sesión. Ningún endpoint de este archivo recibe el id del estudiante (B2, CP-05). */
export function useMiHistoria() {
  return useQuery({
    queryKey: CLAVES_MI_HISTORIA.datosCriticos,
    queryFn: () => apiClient.get<DatosCriticosResponse>(BASE).then((r) => r.data),
    ...POLITICA_LECTURA_CLINICA,
  })
}

export function useMisContactos() {
  return useQuery({
    queryKey: CLAVES_MI_HISTORIA.contactos,
    queryFn: () => apiClient.get<ContactoEstudianteResponse[]>(`${BASE}/contactos`).then((r) => r.data),
    ...POLITICA_LECTURA_CLINICA,
  })
}

const VISITAS_POR_PAGINA = 10

export function useMisVisitas(pagina: number) {
  return useQuery({
    queryKey: CLAVES_MI_HISTORIA.visitas(pagina),
    queryFn: () =>
      apiClient
        .get<PageResponse<VisitaPropia>>(`${BASE}/visitas`, { params: { page: pagina, size: VISITAS_POR_PAGINA } })
        .then((r) => r.data),
    placeholderData: keepPreviousData,
    ...POLITICA_LECTURA_CLINICA,
  })
}

/** Un contacto cambia la tabla y los datos críticos, no las visitas: no pidas lo que no cambió (bitácora). */
function refrescarContactos(qc: QueryClient) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: CLAVES_MI_HISTORIA.datosCriticos }),
    qc.invalidateQueries({ queryKey: CLAVES_MI_HISTORIA.contactos }),
  ])
}

/** Sin `id`, agrega; con `id`, edita. Una sola llamada, a diferencia del alta de enfermería. */
export function useGuardarMiContacto() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: ContactoEstudianteUpdateRequest }) =>
      (id === undefined
        ? apiClient.post<ContactoEstudianteResponse>(`${BASE}/contactos`, body)
        : apiClient.put<ContactoEstudianteResponse>(`${BASE}/contactos/${id}`, body)
      ).then((r) => r.data),
    onSuccess: () => refrescarContactos(qc),
  })
}

export function useEliminarMiContacto() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiClient.delete(`${BASE}/contactos/${id}`).then(() => undefined),
    onSuccess: () => refrescarContactos(qc),
  })
}
```

- [ ] **Implementa** `MiHistoriaPage.tsx`:

```tsx
/** Portal del estudiante (RF-10): consulta su historia y solo cambia sus contactos de emergencia (B8). */
export function MiHistoriaPage() {
  const { data, isLoading, error, refetch, isFetching } = useMiHistoria()

  let contenido: ReactNode
  if (data) {
    contenido = (
      <>
        <DatosCriticosPanel datos={data} sugerenciaSinContactos="Agregue al menos uno más abajo." />
        <p className="text-sm text-muted-foreground">
          Si algún dato clínico no es correcto, avise al personal de enfermería.
        </p>
        <MisContactosSection />
        <MisVisitasSection />
      </>
    )
  } else if (isLoading) {
    contenido = <DatosCriticosSkeleton />
  } else {
    // 409: la cuenta no está vinculada. Repetir la petición no lo arregla.
    const sinVincular = isApiError(error) && error.status === 409
    contenido = (
      <MensajePagina
        titulo={sinVincular ? 'Su historia clínica no está disponible' : 'No se pudo abrir su historia clínica'}
        descripcion={getErrorMessage(error)}
        acciones={
          sinVincular ? undefined : (
            <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
              Reintentar
            </Button>
          )
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Mi historia clínica" />
      {contenido}
    </div>
  )
}
```

  Para que compile, crea `MisContactosSection` y `MisVisitasSection` con la tarjeta, su título («Mis contactos de emergencia»,
  «Mis visitas») y su consulta; las tareas 2 y 3 completan el contenido.
- [ ] `pnpm test src/features/mi-historia` → pasan las que no dependen de la tabla de visitas; las dos que esperan «Dolor de
  cabeza» pasan al terminar la tarea 3. `pnpm lint && pnpm build` → en verde.

### Tarea 2: contactos de emergencia

- [ ] **Prueba**, en el mismo archivo:

```tsx
it('agrega un contacto con una sola llamada y actualiza los datos críticos, no las visitas', async () => {
  const api = simularApi(rutas({ 'POST /mi-historia/contactos': { status: 201, body: contacto({ id: 3 }) } }))
  const { usuario } = abrir()
  await usuario.type(await screen.findByRole('textbox', { name: /^Nombre/ }), 'Contacto Tres')
  await usuario.type(screen.getByRole('textbox', { name: /^Teléfono/ }), '809-555-0103')
  await usuario.click(screen.getByRole('button', { name: 'Agregar contacto' }))
  expect(await screen.findByText('Contacto de emergencia agregado')).toBeVisible()
  expect(api.peticiones.find((p) => p.method === 'post')?.cuerpo).toEqual({
    nombre: 'Contacto Tres', telefono: '809-555-0103', esPrincipal: false,
  })
  const veces = (url: string) => api.peticiones.filter((p) => p.method === 'get' && p.url === url).length
  await waitFor(() => expect([veces('/mi-historia'), veces('/mi-historia/contactos')]).toEqual([2, 2]))
  expect(veces('/mi-historia/visitas')).toBe(1)
})
it('edita con PUT al contacto elegido y con sus datos cargados', async () => {
  // «Editar el contacto Contacto Dos» → el campo Teléfono vale '809-555-0102' → «Guardar cambios».
  expect(api.peticiones.find((p) => p.method === 'put')?.url).toBe('/mi-historia/contactos/2')
})
it('el único contacto no se puede eliminar y se explica', async () => {
  simularApi(rutas({ 'GET /mi-historia/contactos': { body: [contacto()] } }))
  abrir()
  expect(await screen.findByText(/^Este es su único contacto de emergencia/)).toBeVisible()
  expect(screen.queryByRole('button', { name: /^Eliminar el contacto/ })).not.toBeInTheDocument()
})
it('un rechazo del servidor se muestra tal cual y conserva lo escrito', async () => {
  const mensaje = 'Ya tiene un contacto con ese teléfono. Edítelo o escriba otro teléfono.'
  // POST → errorApi(409, mensaje); escribe nombre y teléfono y envía.
  expect(await screen.findByText(mensaje)).toBeVisible()
  expect(screen.getByRole('textbox', { name: /^Nombre/ })).toHaveValue('Contacto Tres')
})
it('si fallan los contactos, lo dice y no deja agregar', async () => {
  // GET /mi-historia/contactos → 500
  expect(await screen.findByText(/^No se pudieron cargar sus contactos de emergencia/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Agregar contacto' })).not.toBeInTheDocument()
})
```

  Además `'eliminar pide confirmación y usa DELETE'` (con dos contactos: «Eliminar el contacto Contacto Dos» → en el diálogo,
  «Eliminar» → `DELETE /mi-historia/contactos/2`, `{ status: 204 }`).
- [ ] `pnpm test src/features/mi-historia` → fallan las seis.
- [ ] **Implementa** `MisContactosSection.tsx` a partir de `ContactosSection.tsx:21-178` (copia las columnas, los valores
  iniciales, `CAMPOS`, la edición y `mapApiErrorToForm`; **no** importes sus hooks ni copies su `sort`: el servidor ya los
  manda con el principal primero y luego por nombre, `contratos.md` §6). Cambia:
  - datos: `useMisContactos()`; guardar: `useGuardarMiContacto()` con `{ id: editing?.id, body: { nombre, telefono, email,
    parentesco, esPrincipal } }` (`email` y `parentesco` sin espacios, o `undefined` si están vacíos: así no viajan);
  - toasts «Contacto de emergencia agregado», «… actualizado» y «… eliminado»; al fallar la eliminación,
    `getErrorMessage(error, 'No se pudo eliminar el contacto de emergencia')`;
  - título «Mis contactos de emergencia» (al editar, «Editar contacto: {nombre}») y descripción «El dispensario los llamará si usted
    tiene una emergencia. El principal es al que se llama primero; solo puede haber uno.»;
  - `ErrorCarga` («No se pudieron cargar sus contactos de emergencia») en lugar del formulario y la tabla si
    `isError && data === undefined`, y encima de ellos si hay datos anteriores (patrón de C02);
  - «Eliminar» solo si hay más de un contacto. Con uno, bajo la tabla: «Este es su único contacto de emergencia. Para
    eliminarlo, agregue otro primero.»;
  - diálogo de eliminar: «¿Desea quitar a «{nombre}» de sus contactos de emergencia?», `confirmLabel="Eliminar"`,
    `pendingLabel="Eliminando…"`.
- [ ] `pnpm test src/features/mi-historia && pnpm lint && pnpm build` → pasan las pruebas de contactos.

### Tarea 3: visitas

- [ ] **Prueba:**

```tsx
it('lista sus visitas con la etiqueta del estado', async () => {
  simularApi(rutas())
  abrir()
  const fila = (await screen.findByText('Dolor de cabeza')).closest('tr')!
  expect(within(fila).getByText('Reposo')).toBeVisible()
  expect(within(fila).getByText('Finalizada')).toBeVisible()
})
it.each([
  ['sin visitas', { body: paginaDe([]) }, 'Todavía no tiene visitas registradas.', /^No se pudieron cargar sus visitas/],
  ['con un fallo', { status: 500 }, /^No se pudieron cargar sus visitas/, 'Todavía no tiene visitas registradas.'],
])('%s, dice solo lo que corresponde', async (_, respuesta, presente, ausente) => {
  simularApi(rutas({ 'GET /mi-historia/visitas': respuesta }))
  abrir()
  expect(await screen.findByText(presente)).toBeVisible()
  expect(screen.queryByText(ausente)).not.toBeInTheDocument()
})
```

  Además `'la segunda página pide page 1'` (`{ ...paginaDe([VISITA_PROPIA]), totalPages: 2, totalElements: 11 }`; clic en
  «Siguiente →»; la última petición a `/mi-historia/visitas` lleva `params` `{ page: 1, size: 10 }`).
- [ ] `pnpm test src/features/mi-historia` → fallan.
- [ ] **Implementa** `MisVisitasSection.tsx`: `useState(0)` para la página; `ErrorCarga` («No se pudieron cargar sus visitas») o
  `DataTable` con «Fecha» (`formatFechaHora`), «Motivo de la visita», «Atención brindada» (`null` → «—») y «Estado» (`Badge
  variant="outline"` con `ESTADO_VISITA_LABELS`), y `PaginationBar` de `src/components/shared/Pagination.tsx`. Las filas no
  enlazan a nada: el detalle de la visita es del personal.
- [ ] `pnpm test src/features/mi-historia && pnpm lint && pnpm build` → todas en verde.

### Tarea 4: ruta, menú y cierre

- [ ] **Prueba.** En `NavMain.test.tsx`, la fila `ESTUDIANTE` pasa de vacía a un enlace: `['Mi historia clínica']`, sin botones.
- [ ] `pnpm test src/app/layout` → falla: no hay enlaces.
- [ ] **Implementa.** `routes.tsx:47-57`: `<MiHistoriaPage />` en lugar de `PlaceholderPage`, con el mismo `RoleGuard`. En
  `nav-config.ts`, primera sección de `navSections`: `{ label: 'Mi historia', items: [{ label: 'Mi historia clínica', path:
  '/mi-historia', icon: FileHeart, permiso: 'miHistoria' }] }` (icono de `lucide-react`), y quita la línea 20 del comentario.
- [ ] Corrige los comentarios que dicen que el portal está diferido: `permissions.ts:47`, `contacto-schema.ts:11-14` y, en
  `DatosCriticosPanel.tsx:95-99`, añade que también lo usa el portal. `grep -rni "diferid" src` no debe encontrar nada del portal.
- [ ] `CLAUDE.md`: el estudiante consulta su historia y edita sus contactos en `/mi-historia` («Lee primero» y «Project state»), y
  «API paths» gana `/mi-historia`, `/mi-historia/visitas` y `/mi-historia/contactos`.
- [ ] §10 de `LINEAMIENTOS_SOFTWARE.md` (misma edición en los dos repositorios), tabla del **cliente**: RF-10 → Cumple, con lo que
  hace la pantalla; en «Menú por rol (D3)», el estudiante ya tiene su entrada.
- [ ] `pnpm lint && pnpm test && pnpm build` → en verde.

## No hacer

- No añadas un id de estudiante a ninguna ruta, parámetro, cuerpo ni dirección de la página.
- No muestres signos vitales, observaciones, medicamentos administrados ni quién atendió: no están en el contrato.
- No reutilices `HistoriaClinicaPage`, `ContactosSection`, `AptitudDonacionCard` ni `OtrosDatosHistoriaCard`: llaman a rutas del
  personal.
- No cambies `ContactoForm` ni el alta de enfermería.
- No añadas descarga, impresión ni carné: no los pide RF-10.

## Verificación final

- [ ] `pnpm lint && pnpm test && pnpm build` en verde; anota la salida.
- [ ] Manual, con B07 en marcha y datos sintéticos, con la cuenta `demo-estudiante` (vinculada a `DEMO-0001`):

| Paso | Resultado esperado |
|---|---|
| Iniciar sesión | Abre `/mi-historia`; el menú tiene «Mi historia clínica»; se ven los datos críticos de `DEMO-0001` |
| Agregar un segundo contacto y marcarlo como principal | Aparece en la tabla y primero en «Datos críticos»; el anterior deja de ser principal |
| Quitarle la marca de principal | Mensaje del servidor: debe marcar otro como principal; nada cambia |
| Eliminar uno de los dos | Pide confirmación; con el que queda desaparece «Eliminar» y se explica por qué |
| Escribir `/estudiantes/1` en la dirección (CP-05) | «No tiene permiso para abrir esta página»; con C08, queda en la bitácora como denegado |
| Entrar como `demo-enfermeria` a `/mi-historia` | «No tiene permiso para abrir esta página» |
| Como administración, consultar la bitácora de `demo-estudiante` | Sus lecturas y sus cambios de contactos, con el resultado correcto |

- [ ] Con la API detenida, la página dice que no se pudo abrir y nunca «Sin alergias registradas».
- [ ] Recorrido completo con teclado y a 375 px de ancho: es la pantalla que se abre desde el teléfono del estudiante.
