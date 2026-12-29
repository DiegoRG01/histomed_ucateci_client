# C04 · Clasificar los medicamentos y registrar alergias que no están en el inventario

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea
> por tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en
> 00-indice.md.

**Objetivo:** que almacén indique el principio activo de cada medicamento y que enfermería registre cualquier alergia del
catálogo, sabiendo cuáles no pueden generar una alerta.
**Atiende:** RF-04, RF-01, D-13, D-08 (propuesta sin confirmar) · criterios D4 y C4 · brechas CR-01, CR-02 y el texto de CE-12.
**Requiere:** C01 y C02. **Va con:** B03, a la vez (contratos §12): sin B03 no existe `/principios-activos`; sin este plan, con
B03 ya no se puede crear un medicamento. `sinReglas` llega con B04.

## Por qué

- `ArticuloInventarioForm.tsx:211-234` solo ofrece «Tipos de medicamento (opcional)» y `types.ts:58-67` no conoce el principio
  activo. Con B03, `POST /medicamentos` sin `principiosActivosIds` responde 400: almacén no podría crear medicamentos.
- Los medicamentos que ya existen quedan sin clasificar y no hay pantalla para clasificarlos
  (`ArticuloInventarioListPage.tsx:116-139` solo edita la existencia mínima). Cada uno dará una alerta «no se pudo evaluar» (D-13).
- `AlergiasSection.tsx:30-33` y `AlergiaForm.tsx:132-156` obligan a elegir un medicamento del inventario: una alergia a un
  medicamento que el dispensario no tiene **no se puede registrar** y se pierde el antecedente.
- «No está en el catálogo; pida que la agreguen.» (`AlergiaForm.tsx:101`, `CondicionPreexistenteForm.tsx:65`) no dice a quién.

## Diseño

- Mandan contratos §3 (alergias, `sinReglas`) y §4 (principios activos, clasificación). «Grupo terapéutico» es solo el nombre
  en pantalla de los tipos de medicamento: **no cambian** la ruta `/catalogos/tipos-medicamento`, el endpoint ni los nombres
  de tipos y hooks (`TipoMedicamento`, `useTiposMedicamento`).
- **En el medicamento, obligatorio solo el principio activo.** El grupo es opcional: hereda los de sus principios activos.
- **Al crear un principio activo, sí hay que decir su grupo:** elegir al menos uno o marcar «No pertenece a ningún grupo
  terapéutico» (contratos §4; si no, B03 responde 400). Las reglas de alerta por grupo no ven un principio activo sin el suyo
  y nadie se enteraría. La casilla empieza sin marcar y nunca se marca sola.
- **El sistema no sugiere ni deduce nada** del nombre comercial. Lo escribe almacén a partir del envase o la ficha del producto.
- Un principio activo se crea desde el mismo selector. El contrato no permite corregirlo ni borrarlo después: se avisa antes.
- `PUT …/clasificacion` sustituye los principios activos. `tiposMedicamentoIds` se envía **solo si la persona cambió los
  grupos**: si no llega, B03 conserva los que había; así un fallo al cargar los grupos no los borra.
- La lista une `GET /insumos` y `GET /medicamentos` por `id` (es el mismo: `Medicamento` extiende `Insumo` en el backend).
- `sinReglas` ausente equivale a `false` (contratos §3). La marca informa; no bloquea nada.
- **D-08 sigue abierta.** Se aplica la propuesta (almacén: medicamentos; enfermería: alergias y condiciones), pero este plan no
  crea pantallas para esos dos catálogos: por eso el texto dirige a «la persona responsable del dispensario».

## Archivos

- Crear en `src/features/inventario/`: `hooks/usePrincipiosActivos.ts`, `components/SelectorPrincipiosActivos.tsx`,
  `components/GruposTerapeuticosField.tsx`, `components/ClasificarMedicamentoForm.tsx`
- Crear `src/features/estudiantes/components/SinReglas.tsx`
- Crear pruebas: `SelectorPrincipiosActivos.test.tsx`, `ArticuloInventarioForm.test.tsx`, `inventario-schemas.test.ts`,
  `src/features/estudiantes/components/AlergiasSection.test.tsx`, `CondicionesPreexistentesSection.test.tsx`
- Modificar en `src/features/inventario/`: `types.ts`, `query-keys.ts`, `hooks/useInventario.ts`, `inventario-schemas.ts`,
  `components/ArticuloInventarioForm.tsx`, `components/ArticuloInventarioListPage.tsx` y su prueba (C01)
- Modificar: `src/features/estudiantes/types.ts`, `AlergiaForm.tsx`, `AlergiasSection.tsx`, `CondicionPreexistenteForm.tsx`,
  `CondicionesPreexistentesSection.tsx`, `src/features/catalogos/components/TipoMedicamentoListPage.tsx`,
  `src/app/layout/nav-config.ts`, `src/components/shared/FormDialog.tsx`, `src/test/textos.test.ts`, `CLAUDE.md`,
  `LINEAMIENTOS_SOFTWARE.md` §10 (dos copias)

**Antes de empezar:** en el backend, `grep -rn "principios-activos" src/main/java` debe encontrar el controlador de B03. Si no está,
haz las tareas con la API simulada, deja el plan «En curso» y detente antes del recorrido manual y de integrar.

## Tareas

### Tarea 1: tipos, consultas y validación

- [ ] Crea `inventario-schemas.test.ts`:

```ts
const MEDICAMENTO: ArticuloInventarioFormValues = {
  nombre: 'Medicamento A', tipo: 'MEDICAMENTO', unidadMedidaId: 1, stockMinimo: 0, controlado: false,
  concentracion: '', viaAdministracion: '', principiosActivosIds: [3], tiposMedicamentoIds: [],
}
const errores = (v: unknown) =>
  articuloInventarioSchema.safeParse(v).error?.issues.map((i) => [i.path.join('.'), i.message]) ?? []

it('un medicamento necesita un principio activo; un material, no', () => {
  expect(errores(MEDICAMENTO)).toEqual([])
  expect(errores({ ...MEDICAMENTO, principiosActivosIds: [] })).toEqual([
    ['principiosActivosIds', 'Seleccione al menos un principio activo.'],
  ])
  expect(errores({ ...MEDICAMENTO, tipo: 'INSUMO', principiosActivosIds: [] })).toEqual([])
})
it('dice todos los errores a la vez, aunque la existencia mínima no sea un número', () => {
  const campos = errores({ ...MEDICAMENTO, stockMinimo: Number.NaN, principiosActivosIds: [] }).map(([campo]) => campo)
  expect(campos).toEqual(expect.arrayContaining(['stockMinimo', 'principiosActivosIds']))
})
```

- [ ] `pnpm test src/features/inventario/inventario-schemas.test.ts` → falla: el esquema no tiene `principiosActivosIds`.
- [ ] `types.ts`:

```ts
/** Referencia corta a una entrada de catálogo. */
export type ReferenciaCatalogo = { id: number; nombre: string }

/** PrincipioActivoResponse (contratos §4). */
export type PrincipioActivo = ReferenciaCatalogo & {
  gruposTerapeuticos: ReferenciaCatalogo[]
  activo: boolean
}
/** Lleva los grupos o `sinGrupoTerapeutico: true`, nunca las dos cosas ni ninguna: el servidor responde 400. */
export type CreatePrincipioActivoRequest = { nombre: string } & (
  | { gruposTerapeuticosIds: number[] }
  | { sinGrupoTerapeutico: true }
)

/** PUT /medicamentos/{id}/clasificacion. Sin `tiposMedicamentoIds`, el medicamento conserva sus grupos. */
export type ClasificacionMedicamentoRequest = { principiosActivosIds: number[]; tiposMedicamentoIds?: number[] }
```

  `Medicamento` gana `principiosActivos: ReferenciaCatalogo[]` y `clasificado: boolean` («Tiene al menos un principio activo;
  si no, sus contraindicaciones no se pueden comprobar (D-13)»). `CreateMedicamentoRequest` gana
  `principiosActivosIds: number[]`. El comentario de `tiposMedicamento` pasa a «Nombres de sus grupos terapéuticos».
- [ ] `inventario-schemas.ts`: añade `principiosActivosIds: z.array(z.number())` al objeto,
  `principioActivo: 'Seleccione al menos un principio activo.'` a `MSG`, y encadena:

```ts
.refine((v) => v.tipo !== 'MEDICAMENTO' || (v.principiosActivosIds?.length ?? 0) > 0, {
  path: ['principiosActivosIds'],
  message: MSG.principioActivo,
  // Sin esto, zod omite la regla cuando otro campo no se pudo leer y la persona corrige en dos vueltas.
  when: () => true,
})
```

  y crea el esquema de la clasificación, con el mismo mensaje:

```ts
export const clasificacionSchema = z.object({
  principiosActivosIds: z.array(z.number()).min(1, MSG.principioActivo),
  /** null = la persona no tocó los grupos: no se envían y el medicamento conserva los suyos. */
  tiposMedicamentoIds: z.array(z.number()).nullable(),
})
export type ClasificacionFormValues = z.infer<typeof clasificacionSchema>
```

- [ ] `query-keys.ts`: `listaPrincipiosActivos: ['principios-activos', 'list'] as const`. Crea `hooks/usePrincipiosActivos.ts`:

```ts
export function usePrincipiosActivos() {
  return useQuery({
    queryKey: CLAVES_INVENTARIO.listaPrincipiosActivos,
    queryFn: () => apiClient.get<PrincipioActivo[]>('/principios-activos').then((r) => r.data),
  })
}

/** Solo almacén. El contrato no tiene edición ni borrado: el nombre no se puede corregir después. */
export function useCrearPrincipioActivo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreatePrincipioActivoRequest) =>
      apiClient.post<PrincipioActivo>('/principios-activos', body).then((r) => r.data),
    onSuccess: (nuevo) => {
      // Se ve al momento en el selector, sin esperar la nueva consulta.
      qc.setQueryData<PrincipioActivo[]>(CLAVES_INVENTARIO.listaPrincipiosActivos, (lista) =>
        lista && [...lista, nuevo].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
      )
      return qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.listaPrincipiosActivos })
    },
  })
}
```

- [ ] `useInventario.ts`: `useClasificarMedicamento()`, como `useActualizarExistenciaMinima` (`:74-88`) pero con
  `networkMode: 'always'` (lo mismo que `useCrearPrincipioActivo`: sin red falla y avisa, no se envía después), con
  `PUT /medicamentos/${id}/clasificacion`, cuerpo `ClasificacionMedicamentoRequest`, respuesta `Medicamento` e invalidando solo
  `CLAVES_INVENTARIO.medicamentos`. Corrige el comentario de `:13-17`: de un medicamento se edita también su clasificación.
- [ ] `VALORES_INICIALES` y `CAMPOS` de `ArticuloInventarioForm.tsx` incluyen `principiosActivosIds` (`[]`) y
  `ArticuloInventarioListPage.tsx:49-61` lo envía. El mismo comando y `pnpm build` → en verde.

### Tarea 2: selector de principios activos

- [ ] Crea `SelectorPrincipiosActivos.test.tsx` (rol `ALMACEN`) con un envoltorio que guarda `value` en `useState` dentro de un
  `<form onSubmit={onSubmit}>`; el catálogo son dos entradas sintéticas, «Principio A» (id 1, grupo «Grupo X», id 20) y
  «Principio B» (id 2):

```tsx
const casilla = (nombre: string) => screen.getByRole('checkbox', { name: nombre })
const SIN_GRUPO = 'No pertenece a ningún grupo terapéutico'
const campoNombre = () => screen.getByLabelText(/^Nombre del principio activo/)
const alta = (api: ReturnType<typeof simularApi>) => api.peticiones.find((p) => p.method === 'post')?.cuerpo
/** Abre «No está en la lista» y espera a que carguen los grupos. */
async function abrirAlta() {
  const r = await abrir()
  await r.usuario.click(await screen.findByRole('button', { name: 'No está en la lista' }))
  await waitFor(() => expect(casilla(SIN_GRUPO)).toBeEnabled())
  return r
}

it('elige y quita principios activos', async () => {
  const { usuario } = await abrir()
  await usuario.click(screen.getByRole('combobox', { name: /Principio activo/ }))
  await usuario.click(await screen.findByRole('option', { name: 'Principio A' }))
  expect(screen.getByRole('button', { name: 'Quitar Principio A' })).toBeInTheDocument()
  await usuario.click(screen.getByRole('button', { name: 'Quitar Principio A' }))
  expect(screen.queryByRole('button', { name: 'Quitar Principio A' })).not.toBeInTheDocument()
})
it('crea uno nuevo, lo deja elegido y no envía el formulario del medicamento', async () => {
  const nuevo = { id: 9, nombre: 'Principio C', gruposTerapeuticos: [], activo: true }
  const api = simularApi({ ...RUTAS, 'POST /principios-activos': () => {
    api.rutas['GET /principios-activos'] = { body: [...CATALOGO, nuevo] }
    return { status: 201, body: nuevo }
  } })
  const { usuario, onSubmit } = await abrirAlta()
  await usuario.click(casilla(SIN_GRUPO))
  await usuario.type(campoNombre(), ' Principio C {Enter}')
  expect(await screen.findByRole('button', { name: 'Quitar Principio C' })).toBeInTheDocument()
  expect(alta(api)).toEqual({ nombre: 'Principio C', sinGrupoTerapeutico: true })
  expect(onSubmit).not.toHaveBeenCalled()
})
it('sin grupo y sin declararlo, dice qué falta y no envía nada', async () => {
  const api = simularApi(RUTAS)
  const { usuario } = await abrirAlta()
  expect(casilla(SIN_GRUPO)).not.toBeChecked()
  await usuario.type(campoNombre(), 'Principio C{Enter}')
  expect(await screen.findByText(/^Elija al menos un grupo terapéutico o marque que/)).toBeInTheDocument()
  expect(alta(api)).toBeUndefined()
  expect(campoNombre()).toHaveValue('Principio C')
})
it('un grupo y «no pertenece a ninguno» no quedan marcados a la vez', async () => {
  const nuevo = { id: 9, nombre: 'Principio C', gruposTerapeuticos: [{ id: 20, nombre: 'Grupo X' }], activo: true }
  const api = simularApi({ ...RUTAS, 'POST /principios-activos': { status: 201, body: nuevo } })
  const { usuario } = await abrirAlta()
  await usuario.click(casilla('Grupo X'))
  await usuario.click(casilla(SIN_GRUPO))
  expect(casilla('Grupo X')).not.toBeChecked()
  await usuario.click(casilla('Grupo X'))
  expect(casilla(SIN_GRUPO)).not.toBeChecked()
  await usuario.type(campoNombre(), 'Principio C{Enter}')
  await waitFor(() => expect(alta(api)).toEqual({ nombre: 'Principio C', gruposTerapeuticosIds: [20] }))
})
it('si el nombre ya existe, lo dice junto al campo y conserva lo escrito', async () => {
  const mensaje = 'Ya existe un principio activo con el nombre «Principio A». Selecciónelo en la lista o escriba un nombre distinto.'
  simularApi({ ...RUTAS, 'POST /principios-activos': errorApi(409, mensaje) })
  const { usuario } = await abrirAlta()
  await usuario.click(casilla(SIN_GRUPO))
  await usuario.type(campoNombre(), 'principio a{Enter}')
  await waitFor(() => expect(campoNombre()).toHaveAccessibleDescription(mensaje))
  expect(campoNombre()).toHaveValue('principio a')
  expect(casilla(SIN_GRUPO)).toBeChecked()
})
```

  `RUTAS` declara `GET /principios-activos` y `GET /tipos-medicamento` (con «Grupo X», id 20); `abrir()` llama a
  `simularApi(RUTAS)` si la prueba no lo hizo y espera a que el selector esté activo
  (`await waitFor(() => expect(selector).toBeEnabled())`). Añade, sin esa espera:
  - «si el catálogo falla → `/^No se pudieron cargar los principios activos/`, el selector sigue desactivado y «No está en la
    lista» también»;
  - «si fallan los grupos (`GET /tipos-medicamento` → 500) → aparece `/^No se pudieron cargar los grupos terapéuticos/`, la
    casilla `SIN_GRUPO` sigue desactivada y Enter en el nombre no envía nada»: que la lista no cargue no prueba que no tenga grupo.
- [ ] `pnpm test src/features/inventario/components/SelectorPrincipiosActivos.test.tsx` → falla: no existe.
- [ ] Crea `GruposTerapeuticosField.tsx`: mueve ahí el `fieldset` de `ArticuloInventarioForm.tsx:211-234` (con el `ErrorCarga`
  que añadió C02, contexto «No se pudieron cargar los grupos terapéuticos»), con las props
  `{ legend?: string; value: number[]; onChange: (ids: number[]) => void; heredados?: string[]; error?: string }`. Leyenda por
  defecto «Grupos terapéuticos (opcional)»; `error` va en un `ErrorCampo` con id de `useId()`, enlazado con `aria-describedby`
  en el `fieldset`; vacío «No hay grupos terapéuticos registrados. Puede crearlos en Catálogos > Grupos terapéuticos.»; con
  `heredados`, debajo: «Por su principio activo ya pertenece a: Grupo X.»
- [ ] Crea `SelectorPrincipiosActivos.tsx`:

```tsx
type SelectorPrincipiosActivosProps = {
  id: string
  value: number[]
  onChange: (ids: number[]) => void
  /** Los que el medicamento ya tiene: se ven con su nombre aunque el catálogo no haya cargado. */
  iniciales?: ReferenciaCatalogo[]
  error?: string
}

/** Mismo texto que el 400 de B03. */
const FALTA_GRUPO =
  'Elija al menos un grupo terapéutico o marque que el principio activo no pertenece a ninguno. Si falta un grupo, el sistema no podrá alertar de sus contraindicaciones.'

/** Principios activos de un medicamento (RF-04, D-13). No propone ninguno: los indica almacén según el envase. */
export function SelectorPrincipiosActivos({ id, value, onChange, iniciales = [], error }: SelectorPrincipiosActivosProps) {
  const { data, isLoading, isError, error: errorCarga, refetch, isFetching } = usePrincipiosActivos()
  const crearMutation = useCrearPrincipioActivo()
  // Misma consulta que GruposTerapeuticosField: sin la lista a la vista no se puede declarar que no hay grupo.
  const { data: gruposDelCatalogo } = useTiposMedicamento()
  const [creando, setCreando] = useState(false)
  const [nombre, setNombre] = useState('')
  const [grupos, setGrupos] = useState<number[]>([])
  const [sinGrupo, setSinGrupo] = useState(false)
  const [errorNombre, setErrorNombre] = useState<string>()
  const [errorGrupos, setErrorGrupos] = useState<string>()

  const catalogo = data ?? []
  const nombres = new Map([...iniciales, ...catalogo].map((p) => [p.id, p.nombre]))

  function cerrar() {
    setCreando(false)
    setNombre('')
    setGrupos([])
    setSinGrupo(false)
    setErrorNombre(undefined)
    setErrorGrupos(undefined)
  }

  function elegirGrupos(ids: number[]) {
    setGrupos(ids)
    if (ids.length > 0) setSinGrupo(false)
    setErrorGrupos(undefined)
  }

  function declararSinGrupo(marcado: boolean) {
    setSinGrupo(marcado)
    if (marcado) setGrupos([])
    setErrorGrupos(undefined)
  }

  async function crear() {
    const limpio = nombre.trim()
    const falloNombre =
      limpio === '' ? 'Escriba el nombre del principio activo.'
      : limpio.length > 150 ? 'El nombre admite como máximo 150 caracteres; acórtelo.'
      : undefined
    const falloGrupos = sinGrupo || grupos.length > 0 ? undefined : FALTA_GRUPO
    setErrorNombre(falloNombre)
    setErrorGrupos(falloGrupos)
    if (falloNombre || falloGrupos) return
    try {
      const nuevo = await crearMutation.mutateAsync(
        sinGrupo ? { nombre: limpio, sinGrupoTerapeutico: true } : { nombre: limpio, gruposTerapeuticosIds: grupos },
      )
      onChange([...value, nuevo.id])
      cerrar()
    } catch (e) {
      // Sin errores de campo, el 400 y el 404 son de los grupos (contratos §4). El 409 y lo demás, junto al nombre.
      const esDeGrupos = isApiError(e) && !e.fieldErrors?.length && (e.status === 400 || e.status === 404)
      if (esDeGrupos) setErrorGrupos(getErrorMessage(e))
      else setErrorNombre(getErrorMessage(e))
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id} required>Principio activo</Label>
      <Combobox
        id={id}
        options={catalogo.filter((p) => !value.includes(p.id)).map((p) => ({ value: String(p.id), label: p.nombre }))}
        value=""
        onChange={(v) => onChange([...value, Number(v)])}
        placeholder={value.length > 0 ? 'Agregar otro principio activo' : 'Seleccione el principio activo'}
        searchPlaceholder="Buscar principio activo…"
        emptyText="No está en la lista. Ciérrela y pulse «No está en la lista»."
        disabled={isLoading || isError}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : `${id}-ayuda`}
      />
      <p id={`${id}-ayuda`} className="text-xs text-muted-foreground">
        Cópielo del envase o de la ficha del medicamento. El sistema lo usa para comprobar alergias y contraindicaciones.
      </p>
      {isError && (
        <ErrorCarga error={errorCarga} contexto="No se pudieron cargar los principios activos"
          onReintentar={() => void refetch()} reintentando={isFetching} />
      )}
      {value.length > 0 && (
        <ul aria-label="Principios activos elegidos" className="flex flex-wrap gap-2">
          {value.map((p) => (
            <li key={p}>
              <Badge variant="secondary" className="gap-1">
                {nombres.get(p) ?? 'Sin nombre'}
                <button type="button" aria-label={`Quitar ${nombres.get(p) ?? 'principio activo'}`}
                  onClick={() => onChange(value.filter((otro) => otro !== p))}>
                  <XIcon className="size-3" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <ErrorCampo id={`${id}-error`} mensaje={error} />
      {/* bloque «No está en la lista» */}
    </div>
  )
}
```

  El último bloque: con `creando` en `false`, un `Button variant="link" size="sm"` «No está en la lista» (desactivado si
  `data === undefined`: podría existir ya). En `true`, un `div role="group" aria-label="Nuevo principio activo"` con borde: `Label`
  requerido «Nombre del principio activo», `Input` (`aria-invalid`, `aria-describedby` con el error; Enter llama a `crear()` con
  `preventDefault`), «Revise el nombre y los grupos: después no se pueden corregir aquí.», y luego, en este orden:
  - `GruposTerapeuticosField` con leyenda «Grupos terapéuticos a los que pertenece», `value={grupos}`,
    `onChange={elegirGrupos}` y `error={errorGrupos}`;
  - `Checkbox` con su `Label` «No pertenece a ningún grupo terapéutico», `checked={sinGrupo}`,
    `onCheckedChange={(marcado) => declararSinGrupo(marcado === true)}` y `disabled={gruposDelCatalogo === undefined}`;
  - por qué importa, en `text-xs text-muted-foreground`: «Muchas alertas clínicas se definen por grupo. Si falta uno, el sistema
    no avisará de lo que ese grupo contraindica. Si el grupo no está en la lista, cancele y créelo antes en Catálogos > Grupos
    terapéuticos. Marque que no pertenece a ninguno solo si lo comprobó.»;
  - los botones `type="button"` «Cancelar» y «Crear y elegir» («Guardando…»).

  No uses `<form>`: iría dentro del formulario del medicamento.
- [ ] El mismo comando → pasa.

### Tarea 3: crear un medicamento

- [ ] Crea `ArticuloInventarioForm.test.tsx`: sin principio activo, «Crear artículo» muestra «Seleccione al menos un principio
  activo.» y no llama a `onSubmit`; con uno, `onSubmit` recibe `principiosActivosIds: [1]`; con tipo «Material» el campo no
  aparece y no se exige; un `onSubmit` que rechaza con `fieldErrors: [{ field: 'principiosActivosIds', message: 'X' }]` muestra
  «X» junto al selector. Fallan.
- [ ] `ArticuloInventarioForm.tsx`: pon `SelectorPrincipiosActivos` (`id="articulo-principios"`) **justo después** de «Tipo de
  artículo» y `GruposTerapeuticosField` donde estaba el `fieldset`, los dos con `useWatch` y
  `form.setValue(…, { shouldDirty: true, shouldValidate: isSubmitted })`. `heredados` son los grupos de los principios elegidos.
- [ ] `FormDialog.tsx`: `<DialogContent className="max-h-[85vh] overflow-y-auto">`. El formulario ya no cabe a 1366×768 y hoy los
  botones quedarían fuera de la pantalla.
- [ ] `pnpm test src/features/inventario` → pasa.

### Tarea 4: clasificar los que ya existen

- [ ] En `ArticuloInventarioListPage.test.tsx` declara `GET /medicamentos`, `GET /principios-activos` y `GET /tipos-medicamento`
  en todos los casos, y añade (artículos 5 «Medicamento A», 6 «Medicamento B» y 8 «Guantes», `INSUMO`; el medicamento 5 está
  clasificado; el 6 tiene `clasificado: false`, `principiosActivos: []` y `tiposMedicamento: ['Grupo X']`):

```tsx
it('señala los medicamentos sin clasificar, no los materiales', async () => {
  abrir()
  const fila = (nombre: string) => screen.getByRole('row', { name: new RegExp(nombre) })
  await screen.findByText('Sin clasificar')
  expect(within(fila('Medicamento B')).getByText('Sin clasificar')).toBeInTheDocument()
  expect(within(fila('Medicamento A')).getByText('Principio A')).toBeInTheDocument()
  expect(within(fila('Guantes')).queryByRole('button', { name: /^Clasificar/ })).not.toBeInTheDocument()
  expect(screen.getByText(/^1 medicamento no tiene principio activo/)).toBeInTheDocument()
})
it('clasificar sin tocar los grupos no los envía', async () => {
  // … «Clasificar Medicamento B» → elegir «Principio A» → «Guardar clasificación»
  const envio = api.peticiones.find((p) => p.method === 'put')
  expect(envio?.url).toBe('/medicamentos/6/clasificacion')
  expect(envio?.cuerpo).toEqual({ principiosActivosIds: [1] }) // `toMatchObject` no vería unos grupos de más
})
it('si cambia los grupos, envía todos los que quedan', async () => {
  // … además marca «Grupo Y»; «Grupo X» ya sale marcado
  expect(cuerpo).toEqual({ principiosActivosIds: [1], tiposMedicamentoIds: expect.arrayContaining([20, 21]) })
})
```

  Añade: «si falla `GET /medicamentos`, la tabla sigue y aparece `/^No se pudo consultar la clasificación/`; ninguna fila dice
  "Sin clasificar"».
- [ ] `pnpm test src/features/inventario/components/ArticuloInventarioListPage.test.tsx` → falla.
- [ ] Crea `ClasificarMedicamentoForm.tsx` (props `medicamento: Medicamento`, `onSubmit: (body: ClasificacionMedicamentoRequest)
  => Promise<void>`, `onCancel`) con `useForm<ClasificacionFormValues>`, `mostrarErrorServidor` y la estructura de
  `ArticuloInventarioForm`. Lo que no es repetición:

```tsx
const { data: grupos } = useTiposMedicamento()
const form = useForm<ClasificacionFormValues>({
  resolver: zodResolver(clasificacionSchema),
  defaultValues: {
    principiosActivosIds: medicamento.principiosActivos.map((p) => p.id),
    tiposMedicamentoIds: null,
  },
})
// La API devuelve los grupos del medicamento por nombre, que es único en el catálogo.
const actuales = (grupos ?? []).filter((g) => medicamento.tiposMedicamento.includes(g.nombre)).map((g) => g.id)
const gruposMarcados = useWatch({ control: form.control, name: 'tiposMedicamentoIds' }) ?? actuales

const enviar = ({ principiosActivosIds, tiposMedicamentoIds }: ClasificacionFormValues) =>
  onSubmit({ principiosActivosIds, ...(tiposMedicamentoIds !== null ? { tiposMedicamentoIds } : {}) })
```

- [ ] `ArticuloInventarioListPage.tsx`:

```tsx
const medicamentos = useMedicamentos()
const medicamentoPorId = new Map((medicamentos.data ?? []).map((m) => [m.id, m]))
const sinClasificar = (medicamentos.data ?? []).filter((m) => !m.clasificado).length
// columna, después de «Tipo»
{
  header: 'Principio activo',
  cell: (row) => {
    if (row.tipo !== 'MEDICAMENTO') return '—'
    const medicamento = medicamentoPorId.get(row.id)
    // Sin respuesta todavía (o con error) no se afirma nada.
    if (!medicamento) return null
    return medicamento.clasificado ? (
      medicamento.principiosActivos.map((p) => p.nombre).join(', ')
    ) : (
      <Badge variant="outline" className="border-warning bg-warning/10 text-foreground">Sin clasificar</Badge>
    )
  },
},
```

  Acción `TagsIcon` con `aria-label={`Clasificar ${row.nombre}`}`, solo si `medicamentoPorId.has(row.id)`; abre un `FormDialog`
  «Clasificar medicamento» con el nombre como descripción; al guardar, toast «Medicamento clasificado». Sobre la tabla, si
  `sinClasificar > 0`: «1 medicamento no tiene principio activo. / N medicamentos no tienen principio activo. El sistema no puede
  comprobar sus contraindicaciones y lo advertirá cada vez que se administren. Clasifíquelos con el botón de la etiqueta.» y, si
  `medicamentos.isError`, `ErrorCarga` con «No se pudo consultar la clasificación de los medicamentos». Actualiza el comentario de
  la página (`:19-23`).
- [ ] `pnpm test src/features/inventario` → pasa.

### Tarea 5: «grupo terapéutico» en pantalla

- [ ] Añade a `REGLAS` de `src/test/textos.test.ts`:
  `['«tipo de medicamento»: usa «grupo terapéutico»', /tipos?\s+de\s+medicamento/i]`. Falla y enumera los archivos.
- [ ] Corrige los textos (no los identificadores ni las rutas): menú `nav-config.ts:78` «Grupos terapéuticos»; en
  `TipoMedicamentoListPage.tsx`, título «Grupos terapéuticos», «Nuevo grupo terapéutico», «Editar grupo terapéutico»,
  «Desactivar grupo terapéutico», «Crear grupo», vacío «No hay grupos terapéuticos. Pulse «Nuevo grupo terapéutico» para
  registrar el primero.», toasts «Grupo terapéutico creado / actualizado / desactivado», «No se pudo desactivar el grupo
  terapéutico», «No se pudieron cargar los grupos terapéuticos», y «Escriba el nombre del grupo terapéutico (por ejemplo,
  «Analgésico»).»; el diálogo de desactivar: «¿Desactivar «X»? Ya no se podrá elegir al clasificar medicamentos.»
- [ ] `pnpm test` → pasa. Si `NavMain.test.tsx` nombra el elemento del menú, actualízalo.

### Tarea 6: alergias sin artículo de inventario

- [ ] Crea `AlergiasSection.test.tsx` (catálogo: alergia 3 «Alergia M», `MEDICAMENTO`, `medicamentoId: null`; alergia 4
  «Alergia N», `MEDICAMENTO`, `medicamentoId: 5`):

```tsx
it('registra una alergia a un medicamento que no está en el inventario', async () => {
  // … elegir «Alergia M» y «Grave» → «Agregar alergia»
  expect(await screen.findByText('Alergia agregada a la historia clínica')).toBeInTheDocument()
  expect(alta().cuerpo).toEqual({ alergiaId: 3, severidad: 'GRAVE' })
})
it('toma el medicamento del catálogo y permite quitarlo', async () => {
  // … elegir «Alergia N» y «Leve»; en «Medicamento (opcional)» elegir «Sin especificar» → «Agregar alergia»
  expect(alta().cuerpo).toEqual({ alergiaId: 4, severidad: 'LEVE' })
})
it('si el estudiante ya la tiene, lo dice junto a «Alergia» y conserva lo elegido', async () => {
  // POST → errorApi(409, MENSAJE)
  await waitFor(() => expect(screen.getByLabelText(/^Alergia/)).toHaveAccessibleDescription(MENSAJE))
})
it('al editar, si no cargan los medicamentos, no parece que la alergia esté sin medicamento', async () => {
  // GET /medicamentos → 500; fila de «Alergia N» con medicamentoId: 5 → «Editar la alergia Alergia N»
  expect((await screen.findByLabelText(/^Medicamento/)).textContent).toContain('Medicamento indicado')
})
it.each([[undefined, 0], [false, 0], [true, 1]])('con sinReglas %s, la advertencia sale %i veces', async (sinReglas, veces) => {
  // GET /estudiantes/7/alergias → [{ …fila de «Alergia M», sinReglas }]
  await screen.findByRole('cell', { name: /^Alergia M/ })
  expect(screen.queryAllByText('Sin reglas de alerta')).toHaveLength(veces)
  expect(screen.queryAllByText(/^El sistema no avisará por los antecedentes marcados/)).toHaveLength(veces)
})
```

  `MENSAJE` es «El estudiante ya tiene registrada esta alergia. Edite la existente en lugar de agregarla de nuevo.» (B03). En
  `CondicionesPreexistentesSection.test.tsx`, el último caso con una condición. Declara también
  `GET /medicamentos`, con uno de id 5 (en «si no cargan los medicamentos», `{ status: 500 }`).
- [ ] `pnpm test src/features/estudiantes/components/AlergiasSection.test.tsx` → falla: pide el medicamento.
- [ ] `types.ts`: `sinReglas?: boolean` en `AlergiaEstudianteResponse` y `CondicionPreexistenteEstudianteResponse`, con el
  comentario «true: este antecedente no puede generar ninguna alerta. Ausente (API anterior a B04) = false».
- [ ] `AlergiaForm.tsx` y `AlergiasSection.tsx`: elimina `requiereMedicamento` (tipo, esquema con su `refine`, valores iniciales,
  `elegirAlergia` y `form.reset` de `:150-155`). En `AlergiaForm`:

```tsx
// El segundo término conserva el campo a la vista si ya hay un medicamento registrado y el catálogo de alergias no cargó.
const esDeMedicamento = seleccionada?.tipoAlergia === 'MEDICAMENTO' || medicamentoId !== null
const SIN_ESPECIFICAR = '0'
const medicamentoOptions: ComboboxOption[] = [
  { value: SIN_ESPECIFICAR, label: 'Sin especificar' },
  ...medicamentos.map((m) => ({ value: String(m.id), label: m.nombre })),
  // Si no está en la lista (no cargó o se desactivó), se dice que existe: el campo parecería «sin medicamento».
  ...(medicamentoId !== null && !medicamentos.some((m) => m.id === medicamentoId)
    ? [{ value: String(medicamentoId), label: 'Medicamento indicado (nombre no disponible)' }]
    : []),
]
// Combobox: value={medicamentoId ? String(medicamentoId) : SIN_ESPECIFICAR}
//           onChange={(v) => form.setValue('medicamentoId', Number(v) || null, validarAlCambiar)}
```

  Etiqueta «Medicamento (opcional)», sin `required`. Ayuda: con medicamento en el catálogo, la de hoy; sin él, «Elíjalo si está
  en la lista. Si no está, déjelo sin especificar: la alergia se guarda igual.» Saca la constante del componente.
- [ ] `AlergiasSection.tsx:113-115`:

```tsx
} catch (error) {
  // El 409 de este recurso es «ya la tiene»: se corrige cambiando la alergia, no en un aviso que desaparece.
  if (isApiError(error) && error.status === 409 && !error.fieldErrors?.length) {
    form.setError('alergiaId', { message: getErrorMessage(error) })
    return
  }
  mapApiErrorToForm(error, form.setError, CAMPOS)
}
```

- [ ] Crea `SinReglas.tsx` y úsalo en las dos secciones: la insignia, debajo del nombre en la primera columna si
  `row.sinReglas === true`; la nota, debajo de la tabla si alguna fila la tiene:

```tsx
/** Mismo estilo que «Sin clasificar»: es algo que comprobar, no una señal de que no hay riesgo. */
export function InsigniaSinReglas() {
  return <Badge variant="outline" className="border-warning bg-warning/10 text-foreground">Sin reglas de alerta</Badge>
}
export function NotaSinReglas() {
  return (
    <p className="text-sm text-muted-foreground">
      El sistema no avisará por los antecedentes marcados «Sin reglas de alerta». Compruébelos usted antes de administrar un
      medicamento.
    </p>
  )
}
```

- [ ] `pnpm test src/features/estudiantes` → pasa.

### Tarea 7: a quién avisar si algo falta en el catálogo (CE-12)

- [ ] Prueba, en `AlergiasSection.test.tsx` y `CondicionesPreexistentesSection.test.tsx`: al buscar «zzz» en el selector aparece
  «No está en el catálogo. Avise a la persona responsable del dispensario para que se agregue.» Fallan.
- [ ] Usa ese texto en `AlergiaForm.tsx:101` y `CondicionPreexistenteForm.tsx:65`. En los esquemas (`AlergiasSection.tsx:24`,
  `CondicionesPreexistentesSection.tsx:28`): «Seleccione la alergia en la lista. Si no aparece, avise a la persona responsable del
  dispensario para que se agregue.» (y «la condición»). No borres lo ya elegido.
- [ ] **Detente y pregunta** (al final; no bloquea el resto): «D-08: ¿confirma que almacén mantiene los medicamentos y enfermería
  el catálogo de alergias y condiciones? Si es así, falta un plan con esas pantallas; hoy solo se agregan por la API.» Copia la
  pregunta en el informe.

### Tarea 8: documentación

- [ ] `CLAUDE.md`, «API paths»: `/principios-activos` y `/medicamentos/{id}/clasificacion`. Añade: «grupo terapéutico» es el
  nombre en pantalla de `tipos-medicamento`; `sinReglas` ausente = `false`; crear un principio activo exige un grupo o
  `sinGrupoTerapeutico: true`.
- [ ] §10 de `LINEAMIENTOS_SOFTWARE.md`, tabla del cliente, igual en las dos copias: en «RF-01 Historia clínica» añade que una
  alergia no necesita un artículo del inventario; en «RF-05 Inventario» quita «y clasificar los medicamentos (plan C04)». No marques RF-04 ni RF-06 como cumplidos: faltan C05 y C06.

## No hacer

- No sugieras, completes ni deduzcas principios activos o grupos, ni clasifiques los medicamentos existentes en código, pruebas
  o datos: es información farmacológica y la da una persona. En las pruebas usa nombres neutros («Principio A»).
- No crees editar ni borrar principios activos ni pantallas para los catálogos de alergias y condiciones.
- No renombres rutas, endpoints, archivos ni tipos. No hagas obligatorio el grupo terapéutico **del medicamento**.
- No marques por la persona «No pertenece a ningún grupo terapéutico», ni envíes `gruposTerapeuticosIds: []` para saltarte el
  400.
- No calcules `sinReglas` en el cliente ni lo uses para impedir una acción. No escribas la pantalla de administrar (C06).
- No añadas compatibilidad con una API sin B03: se integran a la vez.

## Verificación final

1. `pnpm lint`, `pnpm test`, `pnpm build` → en verde.
2. Con la API de B03 y datos de demostración, como almacén:
   - Artículos → columna «Principio activo»; un medicamento antiguo sale «Sin clasificar» y el aviso cuenta cuántos faltan.
   - Clasificarlo con un principio activo de la lista → desaparece la insignia y baja el número. Sus grupos no cambiaron.
   - Crear un medicamento sin principio activo → mensaje junto al campo. Con uno nuevo creado desde el selector → se guarda.
   - En «No está en la lista», «Crear y elegir» sin grupo ni casilla → mensaje junto a los grupos y ninguna petición en la
     pestaña Red. Con la casilla marcada → 201; con un grupo → 201 y el medicamento dice «Por su principio activo ya
     pertenece a: …».
   - Repetir ese nombre en mayúsculas → mensaje del servidor junto al nombre; nada se pierde.
   - Catálogos → «Grupos terapéuticos», en la misma dirección de antes.
3. Como enfermería, con un estudiante sintético: registrar una alergia a un medicamento con «Sin especificar» → se guarda y sale
   en los datos críticos. Registrarla otra vez con la API (la lista no la ofrece) → 409.
4. Con B04 integrado: una alergia de tipo medicamento sin regla ni medicamento → «Sin reglas de alerta» y la nota. Sin B04 no
   aparece ninguna marca: anótalo en el informe.
5. A 1366×768, el formulario «Nuevo artículo de inventario» se desplaza dentro del diálogo y se alcanza «Crear artículo».
