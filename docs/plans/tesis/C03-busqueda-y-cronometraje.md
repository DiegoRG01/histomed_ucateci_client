# C03 · Buscar desde cualquier pantalla y medir los tiempos

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea
> por tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en
> 00-indice.md.

**Objetivo:** que enfermería llegue a los datos críticos desde cualquier pantalla, solo con el teclado si quiere, y que el
sistema registre cuánto tarda cuando se active para la evaluación.
**Atiende:** RF-02, RNF-12, LINEAMIENTOS §7 punto 1 y D-14 · Panel B: C1, C2 · criterio 6 · brechas CE-05 y CE-06, y la
parte de CT-08 sobre la búsqueda con teclado.
**Requiere:** C02 (usa `EstudianteResumenResponse`). C05 reutiliza `BuscadorEstudiante`.

## Por qué

- El buscador (`StudentQuickSearch.tsx`) solo está en «Inicio» (`DashboardPage.tsx:69`): desde otra pantalla hay que volver.
- No se puede elegir un resultado con el teclado: el campo no tiene `onKeyDown` ni nombre accesible (`:43-56`), y los
  `li role="option"` contienen botones (`:101-114`). `EstudianteVinculableSelect.tsx:155-173` tiene el mismo defecto.
- Quien escribe una matrícula completa y pulsa Enter no obtiene nada; espera 300 ms más la respuesta (`:24-27`).
- La tesis mide la mediana hasta ver los cuatro datos críticos (criterio 6, ≤ 5 s) con «las marcas de tiempo que registra el
  sistema» (Anexo 7). No existe ninguna marca.

## Diseño

**Buscador.** Un solo componente, `BuscadorEstudiante`, en la cabecera, en «Inicio» y (con C05) al registrar una visita.
- Enter con una opción marcada la abre. Enter **sin** opción marcada consulta ya, sin esperar la pausa, y abre solo si la
  matrícula coincide exacta o si hay **una** coincidencia. Con dudas no abre a nadie: abrir la historia equivocada es un
  error clínico y deja una fila en la bitácora.
- No se piden datos críticos por adelantado: cada lectura es una fila en la bitácora (RF-08).
- La cabecera aparece solo con `estudiantesBuscarVer` y no en las páginas que ya tienen buscador.

**Cronometraje.** Solo del cliente, **apagado por defecto** (`VITE_CRONOMETRAJE`), aparte de la bitácora, sin backend.
- Guarda: código numérico del participante, número del caso, horas, duración y desde dónde se buscó. **Nunca** matrícula,
  nombre, `id` del estudiante ni texto buscado. Por eso el sistema no sabe si se abrió la historia correcta: lo ve quien
  evalúa y anula la medición.
- Quien evalúa escribe los números de caso **en el orden del sorteo**; cada medición toma el siguiente.

| Evento | Definición exacta | Dónde |
|---|---|---|
| Inicio | El campo de búsqueda pasa de vacío a tener un carácter, con las mediciones en marcha y ninguna empezada. Borrar y volver a escribir **no** reinicia: esa duda es parte de la tarea. | `onChange` de `BuscadorEstudiante` (cabecera, inicio) y de `EstudianteListPage` |
| Fin | `DatosCriticosPanel` está pintado con los datos cargados: dos `requestAnimationFrame` después de que React lo monta. Un error o el esqueleto no cuentan. | `HistoriaClinicaPage` |
| Duración | Diferencia de `performance.now()`: no la altera un cambio de hora del equipo. | `src/lib/cronometraje.ts` |

- Nada se descarta en silencio: una medición interrumpida queda como **anulada**, con motivo fijo (sin texto libre, donde
  cabría un nombre), sale en el CSV y no entra en la mediana. Tras anular, la medición se detiene hasta «Continuar». El caso
  anulado no se repite: la persona ya lo vio.
- Las mediciones viven en `localStorage` de **ese** navegador: se exporta en cada equipo que se use (D-14: lo normal es uno).
- Durante las mediciones, use **una sola pestaña** de HistoMed por equipo: dos pestañas comparten el mismo registro. Recargar
  la página a mitad de una consulta la anula, con su motivo, y pasa al caso siguiente.

**Por confirmar con el asesor** (este plan aplica la propuesta de LINEAMIENTOS §7; no la cambies por tu cuenta y copia
estos puntos en el informe):
1. Que «se inicia la búsqueda» sea el primer carácter y no el clic en el campo.
2. Que «se visualizan» sea el momento en que el panel queda pintado. El tiempo de lectura de la persona no se mide.
3. Qué se hace con las anuladas: se propone informarlas aparte, sin contarlas, y completar con casos de reserva hasta ≥ 10
   válidas y el mismo número por persona.
4. El umbral de 5 s (D-01, abierta). La pantalla muestra la mediana, no si «cumple».

## Archivos

- Crear: `src/hooks/use-lista-con-teclado.ts`, `src/features/estudiantes/busqueda.ts`,
  `src/features/estudiantes/components/BuscadorEstudiante.tsx`, `src/lib/cronometraje.ts`, `src/hooks/use-cronometraje.ts`,
  `src/features/cronometraje/cronometraje-schemas.ts`, `src/features/cronometraje/components/CronometrajePage.tsx`,
  `src/features/cronometraje/components/IndicadorCronometraje.tsx`, `src/vite-env.d.ts`
- Crear pruebas: `BuscadorEstudiante.test.tsx`, `src/app/layout/AppLayout.test.tsx`, `src/lib/cronometraje.test.ts`,
  `CronometrajePage.test.tsx`, `src/features/usuarios/components/EstudianteVinculableSelect.test.tsx`
- Modificar: `src/features/estudiantes/hooks/use-estudiante-search.ts`, `EstudianteListPage.tsx`, `HistoriaClinicaPage.tsx`
  (y su prueba), `src/features/dashboard/components/DashboardPage.tsx`,
  `src/features/usuarios/components/EstudianteVinculableSelect.tsx`, `src/app/layout/AppLayout.tsx`,
  `src/app/layout/nav-config.ts`, `src/app/permissions.ts`, `src/app/routes.tsx`, `permissions.test.ts`, `routes.test.tsx`,
  `.env.example`, `CLAUDE.md`, `LINEAMIENTOS_SOFTWARE.md` §10 (dos copias)
- Eliminar: `src/features/dashboard/components/StudentQuickSearch.tsx`

## Tareas

### Tarea 1: buscador con teclado

- [ ] Crea `BuscadorEstudiante.test.tsx`. `pagina(...filas)` arma un `PageResponse` y `ANA`/`LUIS` son
  `EstudianteResumenResponse` sintéticos (ids 7 y 8, matrículas `20990007` y `20990008`):

```tsx
const campo = () => screen.getByRole('combobox', { name: 'Buscar estudiante por nombre o matrícula' })

it('se elige con las flechas y Enter', async () => {
  simularApi({ 'GET /estudiantes': { body: pagina(ANA, LUIS) } })
  const { usuario } = renderConRol(<BuscadorEstudiante origen="inicio" />)
  await usuario.type(campo(), 'prueba')
  await screen.findByRole('option', { name: /Luis/ })
  await usuario.keyboard('{ArrowDown}{ArrowDown}')
  expect(screen.getByRole('option', { name: /Luis/ })).toHaveAttribute('aria-selected', 'true')
  expect(campo()).toHaveAttribute('aria-activedescendant', screen.getByRole('option', { name: /Luis/ }).id)
  await usuario.keyboard('{Enter}')
  expect(ubicacion()).toBe('/estudiantes/8')
})
it('matrícula completa y Enter abre la historia con una sola consulta', async () => {
  const api = simularApi({ 'GET /estudiantes': { body: pagina(ANA) } })
  const { usuario } = renderConRol(<BuscadorEstudiante origen="inicio" />)
  await usuario.type(campo(), '20990007{Enter}')
  await waitFor(() => expect(ubicacion()).toBe('/estudiantes/7'))
  expect(api.peticiones).toHaveLength(1)
})
it('con dos coincidencias, Enter no abre ninguna', async () => {
  simularApi({ 'GET /estudiantes': { body: pagina(ANA, LUIS) } })
  const { usuario } = renderConRol(<BuscadorEstudiante origen="inicio" />)
  await usuario.type(campo(), 'prueba{Enter}')
  await screen.findByRole('option', { name: /Ana/ })
  expect(ubicacion()).toBe('/')
})
it('si el texto cambia antes de la respuesta, Enter no abre el resultado anterior', async () => {
  let responder: (r: RespuestaFalsa) => void = () => undefined
  simularApi({
    'GET /estudiantes': ({ params }) =>
      params.filtro === '20990007'
        ? new Promise<RespuestaFalsa>((ok) => { responder = ok })
        : { body: pagina(ANA, LUIS) },
  })
  const { usuario } = renderConRol(<BuscadorEstudiante origen="inicio" />)
  await usuario.type(campo(), '20990007{Enter}')
  await usuario.type(campo(), '{Backspace}')
  await act(async () => { responder({ body: pagina(ANA) }) })
  await screen.findByRole('option', { name: /Luis/ })
  expect(ubicacion()).toBe('/')
})
```

  Añade: «un carácter → "Escriba al menos 2 caracteres para buscar." sin peticiones»; «si falla → `/^No se pudo completar la
  búsqueda/` y no "No se encontraron estudiantes"»; «Escape cierra la lista y conserva lo escrito»; «con `totalElements: 20`
  y 8 filas → "Hay 20 coincidencias. Escriba más para reducirlas."»; «`onSeleccionar` recibe el estudiante y no navega».
- [ ] `pnpm test src/features/estudiantes/components/BuscadorEstudiante.test.tsx` → falla: el módulo no existe.
- [ ] Crea `src/hooks/use-lista-con-teclado.ts`:

```ts
type Opciones<T> = {
  /** Prefijo único (useId) para los id de la lista y de sus opciones. */
  id: string
  opciones: readonly T[]
  abierta: boolean
  elegible?: (opcion: T) => boolean
  onElegir: (opcion: T) => void
  onAbrir: () => void
  /** Enter sin ninguna opción marcada. */
  onEnterSinOpcion?: () => void
}

/**
 * Teclado de un campo con lista de resultados: flechas para marcar y Enter para elegir. El foco no sale
 * del campo (aria-activedescendant). Escape lo atiende el Popover de radix-ui, que cierra solo la lista.
 */
export function useListaConTeclado<T extends { id: number }>({
  id, opciones, abierta, elegible = () => true, onElegir, onAbrir, onEnterSinOpcion,
}: Opciones<T>) {
  const clave = opciones.map((o) => o.id).join()
  const [marcada, setMarcada] = useState({ clave, indice: -1 })
  // Con otros resultados no queda nada marcado: Enter no puede abrir a quien ya no está en esa posición.
  const indice = marcada.clave === clave ? marcada.indice : -1
  const idLista = `${id}-lista`
  const idOpcion = (i: number) => `${id}-opcion-${i}`

  function mover(paso: 1 | -1) {
    const posibles = opciones.flatMap((o, i) => (elegible(o) ? [i] : []))
    if (posibles.length === 0) return
    const actual = posibles.indexOf(indice)
    const siguiente =
      actual === -1 ? (paso === 1 ? 0 : posibles.length - 1) : (actual + paso + posibles.length) % posibles.length
    setMarcada({ clave, indice: posibles[siguiente] })
    document.getElementById(idOpcion(posibles[siguiente]))?.scrollIntoView({ block: 'nearest' })
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      onAbrir()
      mover(event.key === 'ArrowDown' ? 1 : -1)
    } else if (event.key === 'Enter') {
      // Nunca envía el formulario que contenga el campo.
      event.preventDefault()
      const opcion: T | undefined = abierta ? opciones[indice] : undefined
      if (opcion && elegible(opcion)) onElegir(opcion)
      else onEnterSinOpcion?.()
    }
  }

  return {
    indice,
    idLista,
    propsCampo: {
      role: 'combobox' as const,
      'aria-autocomplete': 'list' as const,
      'aria-expanded': abierta,
      'aria-controls': abierta && opciones.length > 0 ? idLista : undefined,
      'aria-activedescendant': abierta && indice >= 0 ? idOpcion(indice) : undefined,
      onKeyDown,
    },
    propsOpcion: (i: number) => ({
      id: idOpcion(i),
      role: 'option' as const,
      'aria-selected': i === indice,
      'aria-disabled': !elegible(opciones[i]) || undefined,
      // El foco se queda en el campo al pulsar con el ratón.
      onMouseDown: (event: MouseEvent) => event.preventDefault(),
    }),
  }
}
```

- [ ] Crea `src/features/estudiantes/busqueda.ts` (mueve aquí `normalizarFiltro` de `EstudianteListPage.tsx:18-21`):

```ts
export const MIN_CARACTERES = 2
export type OrigenBusqueda = 'cabecera' | 'inicio' | 'lista' | 'visita'

/** Quita los espacios de los extremos y junta los internos: «Ana   Prueba» → «Ana Prueba». */
export function normalizarFiltro(valor: string) {
  return valor.trim().replace(/\s+/g, ' ')
}

/** A quién abre Enter sin elegir en la lista: la matrícula exacta o la única coincidencia. Con dudas, a nadie. */
export function coincidenciaUnica(pagina: PageResponse<EstudianteResumenResponse>, filtro: string) {
  const exacta = pagina.content.find((e) => e.matricula.toLowerCase() === filtro.toLowerCase())
  return exacta ?? (pagina.totalElements === 1 ? pagina.content[0] : undefined)
}
```

- [ ] `use-estudiante-search.ts`: exporta también `opcionesBusqueda(filtro)`, con `queryOptions` de TanStack Query y la misma
  clave y función de hoy; `useEstudianteSearch` la reutiliza con `enabled: trimmed.length >= MIN_CARACTERES`.
- [ ] Crea `BuscadorEstudiante.tsx`. Conserva el `Popover`, el error con «Reintentar», los esqueletos y los textos de
  `StudentQuickSearch.tsx:38-119`; la lógica nueva es esta:

```tsx
type BuscadorEstudianteProps = {
  /** Desde dónde se busca. Solo lo usa el cronometraje; «visita» no se mide. */
  origen: OrigenBusqueda
  autoFocus?: boolean
  className?: string
  /** Sin esto, elegir abre la historia clínica. */
  onSeleccionar?: (estudiante: EstudianteResumenResponse) => void
}

const ESPERA_MS = 200

export function BuscadorEstudiante({ origen, autoFocus = false, className, onSeleccionar }: BuscadorEstudianteProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const id = useId()
  const [texto, setTexto] = useState('')
  const [filtro, setFiltro] = useState('')
  const [abierta, setAbierta] = useState(false)
  /** Búsqueda confirmada con Enter que aún espera respuesta. Escribir, salir del campo o elegir la cancela. */
  const pendiente = useRef<string | null>(null)
  const normalizado = normalizarFiltro(texto)

  useEffect(() => {
    const espera = setTimeout(() => setFiltro(normalizado), ESPERA_MS)
    return () => clearTimeout(espera)
  }, [normalizado])
  useEffect(() => () => { pendiente.current = null }, [])

  const { data, isLoading, isFetching, isError, error, refetch } = useEstudianteSearch(filtro)
  const resultados = normalizado.length >= MIN_CARACTERES ? (data?.content ?? []) : []

  function elegir(estudiante: EstudianteResumenResponse) {
    pendiente.current = null
    setAbierta(false)
    setTexto('')
    setFiltro('')
    if (onSeleccionar) onSeleccionar(estudiante)
    else navigate(`/estudiantes/${estudiante.id}`)
  }

  async function abrirCoincidencia() {
    if (normalizado.length < MIN_CARACTERES) return
    pendiente.current = normalizado
    setFiltro(normalizado)
    setAbierta(true)
    try {
      const pagina = await queryClient.fetchQuery(opcionesBusqueda(normalizado))
      if (pendiente.current !== normalizado) return
      pendiente.current = null
      const unica = coincidenciaUnica(pagina, normalizado)
      if (unica) elegir(unica)
    } catch {
      // El fallo ya se muestra en la lista, con «Reintentar».
    }
  }

  const lista = useListaConTeclado({
    id, opciones: resultados, abierta, onElegir: elegir,
    onAbrir: () => setAbierta(true),
    onEnterSinOpcion: () => void abrirCoincidencia(),
  })
```

  El campo: `{...lista.propsCampo}`, `aria-label="Buscar estudiante por nombre o matrícula"`,
  `placeholder="Nombre o matrícula"`, `autoFocus`, `onChange` (pone `pendiente.current = null`, `setTexto`,
  `setAbierta(true)`), `onBlur` (`pendiente.current = null`) y `onFocus` (abre solo si `texto !== ''`: con `autoFocus` no debe
  salir un panel vacío). `Popover open={abierta && normalizado.length > 0}`. Orden del contenido: menos de 2 caracteres según
  `normalizado` (no el filtro diferido, como hoy en `:71`); error; cargando (`isLoading || normalizado !== filtro` sin
  resultados); vacío; lista. Cada `li` lleva `{...lista.propsOpcion(i)}` y `onClick={() => elegir(e)}`, **sin** botón dentro;
  muestra nombre y «Matrícula … · carrera», con `bg-accent` si `i === lista.indice`. Debajo, el aviso de más coincidencias y un
  `<p role="status" className="sr-only">` con el número de resultados.
- [ ] El mismo comando → pasa.
- [ ] `EstudianteVinculableSelect`: escribe su prueba (flechas y Enter eligen; una opción con `tieneCuenta: true` se salta y
  no se puede pulsar) y verla fallar; después usa `useListaConTeclado` con
  `elegible: (e) => !e.tieneCuenta || e.id === estudiantePropioId` y quita el botón interno. No cambies sus textos.
- [ ] `pnpm test && pnpm lint` → en verde.

### Tarea 2: en todas las pantallas de enfermería

- [ ] Crea `AppLayout.test.tsx`: `ENFERMERIA` en `/visitas` y en `/estudiantes/7` ve el buscador; en `/inicio`,
  `/estudiantes` y `/visitas/nueva`, no; `ADMIN`, `ALMACEN` y `ESTUDIANTE` no lo ven en ninguna; ningún caso hace peticiones.
  Falla: no hay cabecera de escritorio.
- [ ] `AppLayout.tsx`:

```tsx
/** Estas páginas ya tienen su propio buscador: dos campos iguales confunden. */
const RUTAS_CON_BUSCADOR = ['/inicio', '/estudiantes', '/visitas/nueva']
// …
const { pathname } = useLocation()
const conBuscador = usePermiso('estudiantesBuscarVer') && !RUTAS_CON_BUSCADOR.includes(pathname)
// …
<header className={cn('flex h-14 shrink-0 items-center gap-3 border-b px-4', !conBuscador && 'md:hidden')}>
  <SidebarTrigger className="md:hidden" />
  <span className="text-lg font-bold text-primary md:hidden">HistoMed</span>
  {conBuscador && <BuscadorEstudiante origen="cabecera" className="min-w-0 flex-1 md:max-w-sm" />}
</header>
```

- [ ] `DashboardPage.tsx`: `<BuscadorEstudiante origen="inicio" autoFocus />`. Borra `StudentQuickSearch.tsx`.
- [ ] `pnpm test` → pasa.

### Tarea 3: registro de tiempos

- [ ] Crea `src/lib/cronometraje.test.ts` (reloj falso; `vi.stubEnv('VITE_CRONOMETRAJE', 'true')` en `beforeEach`;
  `borrarCronometraje()` y `vi.unstubAllEnvs()` en `afterEach`):

```ts
it('mide desde el inicio hasta el fin y pasa al siguiente caso', () => {
  prepararSesion('4', ['12', '5'])
  continuarMediciones()
  iniciarMedicion('inicio')
  vi.advanceTimersByTime(1000)
  iniciarMedicion('inicio') // volver a escribir no reinicia
  vi.advanceTimersByTime(2420)
  finalizarMedicion()
  finalizarMedicion() // StrictMode o un segundo pintado no duplican
  const { mediciones, pendientes } = leerCronometraje()
  expect(mediciones).toHaveLength(1)
  expect(mediciones[0]).toMatchObject({ participante: '4', caso: '12', origen: 'inicio', tiempoMs: 3420, anulada: null })
  expect(pendientes).toEqual(['5'])
})
it('la práctica no se mide', () => {
  prepararSesion('4', ['12'])
  iniciarMedicion('inicio')
  finalizarMedicion()
  expect(leerCronometraje().mediciones).toEqual([])
})
it('anular deja constancia, gasta el caso y detiene la medición', () => {
  prepararSesion('4', ['12', '5'])
  continuarMediciones()
  iniciarMedicion('cabecera')
  anularEnCurso('Interrupción')
  iniciarMedicion('cabecera')
  expect(leerCronometraje()).toMatchObject({ armada: false, enCurso: null, pendientes: ['5'] })
  expect(leerCronometraje().mediciones[0]).toMatchObject({ caso: '12', tiempoMs: null, anulada: 'Interrupción' })
})
it('apagado no guarda nada', () => {
  vi.stubEnv('VITE_CRONOMETRAJE', 'false')
  prepararSesion('4', ['12'])
  continuarMediciones()
  iniciarMedicion('inicio')
  finalizarMedicion()
  expect(window.localStorage.getItem('histomed_cronometraje')).toBeNull()
})
it('una recarga anula la medición empezada, no la pierde', async () => {
  prepararSesion('4', ['12'])
  continuarMediciones()
  iniciarMedicion('inicio')
  vi.resetModules() // como al cargar la página de nuevo: queda lo guardado, no la memoria
  const recargado = await import('./cronometraje')
  expect(recargado.leerCronometraje().mediciones[0]).toMatchObject({ caso: '12', anulada: 'Se recargó la página' })
})
it('CSV del Anexo 7, con BOM y punto decimal; la mediana ignora las anuladas', () => {
  const base = { participante: '4', origen: 'inicio' as const, inicio: '2027-02-01T14:00:00.000Z', fin: '2027-02-01T14:00:03.420Z' }
  const mediciones = [
    { ...base, caso: '12', tiempoMs: 3420, anulada: null },
    { ...base, caso: '5', tiempoMs: 9000, anulada: 'Abrió otra historia' as const },
    { ...base, caso: '8', tiempoMs: 4000, anulada: null },
  ]
  expect(aCsv(mediciones).split('\r\n').slice(0, 3)).toEqual([
    '\uFEFFn,participante,caso_sintetico,tiempo_s,observaciones,inicio,fin,origen',
    '1,4,12,3.42,,2027-02-01T14:00:00.000Z,2027-02-01T14:00:03.420Z,inicio',
    '2,4,5,9.00,Anulada: Abrió otra historia,2027-02-01T14:00:00.000Z,2027-02-01T14:00:03.420Z,inicio',
  ])
  expect(medianaMs(mediciones)).toBe(3710)
  expect(medianaMs([])).toBeNull()
})
```

- [ ] `pnpm test src/lib/cronometraje.test.ts` → falla: no existe.
- [ ] Crea `src/lib/cronometraje.ts`:

```ts
/**
 * Tiempos de la consulta de datos críticos (LINEAMIENTOS §7, punto 1; Anexo 7). Solo para la evaluación y
 * apagado por defecto. No guarda datos del estudiante y no es la bitácora (RF-08).
 */
export type OrigenMedible = 'cabecera' | 'inicio' | 'lista'
export const MOTIVOS_ANULACION = ['Abrió otra historia', 'Interrupción', 'Fallo del sistema'] as const
export type MotivoAnulacion = (typeof MOTIVOS_ANULACION)[number] | 'Se recargó la página'

export type Medicion = {
  /** Código numérico de la persona; nunca su nombre ni su usuario. */
  participante: string
  /** Número del caso sintético en la matriz de pruebas; nunca la matrícula. */
  caso: string
  origen: OrigenMedible
  inicio: string
  fin: string | null
  tiempoMs: number | null
  anulada: MotivoAnulacion | null
}
export type EstadoCronometraje = {
  participante: string | null
  /** Casos que faltan, en el orden del sorteo. Se mide el primero. */
  pendientes: string[]
  /** false durante la práctica y después de anular. */
  armada: boolean
  enCurso: { inicio: string; origen: OrigenMedible } | null
  mediciones: Medicion[]
}

const CLAVE = 'histomed_cronometraje'
const VACIO: EstadoCronometraje = { participante: null, pendientes: [], armada: false, enCurso: null, mediciones: [] }

let crudo: string | null = null
let estado = VACIO
/** performance.now() del inicio. Solo vale en este documento: una recarga lo pierde. */
let t0: number | null = null
const oyentes = new Set<() => void>()

export function cronometrajeActivo(): boolean {
  return import.meta.env.VITE_CRONOMETRAJE === 'true'
}

function leerCrudo(): string | null {
  try {
    return window.localStorage.getItem(CLAVE)
  } catch {
    return null
  }
}

/** Devuelve el mismo objeto mientras no cambie lo guardado (lo exige useSyncExternalStore). */
export function leerCronometraje(): EstadoCronometraje {
  const actual = leerCrudo()
  if (actual !== crudo) {
    crudo = actual
    try {
      estado = actual ? { ...VACIO, ...(JSON.parse(actual) as Partial<EstadoCronometraje>) } : VACIO
    } catch {
      estado = VACIO
    }
  }
  return estado
}

function guardar(nuevo: EstadoCronometraje) {
  if (!cronometrajeActivo()) return
  estado = nuevo
  crudo = JSON.stringify(nuevo)
  try {
    window.localStorage.setItem(CLAVE, crudo)
  } catch {
    // Sin almacenamiento: los datos siguen en memoria hasta cerrar la pestaña.
    crudo = leerCrudo()
  }
  oyentes.forEach((avisar) => avisar())
}

export function suscribirCronometraje(avisar: () => void) {
  oyentes.add(avisar)
  return () => { oyentes.delete(avisar) }
}

function cerrar(e: EstadoCronometraje, fin: Pick<Medicion, 'fin' | 'tiempoMs' | 'anulada'>) {
  t0 = null
  const [caso, ...pendientes] = e.pendientes
  if (!e.enCurso || !e.participante || caso === undefined) return
  guardar({
    ...e,
    pendientes,
    enCurso: null,
    armada: e.armada && fin.anulada === null && pendientes.length > 0,
    mediciones: [...e.mediciones, { participante: e.participante, caso, ...e.enCurso, ...fin }],
  })
}

export function prepararSesion(participante: string, pendientes: string[]) {
  t0 = null
  guardar({ ...leerCronometraje(), participante, pendientes, armada: false, enCurso: null })
}

export function continuarMediciones() {
  const e = leerCronometraje()
  if (e.participante && e.pendientes.length > 0) guardar({ ...e, armada: true })
}

/** El campo de búsqueda pasó de vacío a tener texto. */
export function iniciarMedicion(origen: OrigenMedible) {
  if (!cronometrajeActivo()) return
  const e = leerCronometraje()
  if (!e.armada || e.enCurso) return
  t0 = performance.now()
  guardar({ ...e, enCurso: { inicio: new Date().toISOString(), origen } })
}

/** Los cuatro datos críticos quedaron pintados. */
export function finalizarMedicion() {
  const ahora = performance.now()
  if (!cronometrajeActivo() || t0 === null) return
  cerrar(leerCronometraje(), { fin: new Date().toISOString(), tiempoMs: Math.round(ahora - t0), anulada: null })
}

export function anularEnCurso(motivo: MotivoAnulacion) {
  cerrar(leerCronometraje(), { fin: null, tiempoMs: null, anulada: motivo })
}

/** Anula una medición ya terminada (por ejemplo, se abrió otra historia). Conserva su tiempo en el CSV. */
export function anularMedicion(indice: number, motivo: MotivoAnulacion) {
  const e = leerCronometraje()
  guardar({ ...e, mediciones: e.mediciones.map((m, i) => (i === indice ? { ...m, anulada: motivo } : m)) })
}

export function borrarCronometraje() {
  t0 = null
  guardar(VACIO)
}

export function medianaMs(mediciones: Medicion[]): number | null {
  const tiempos = mediciones
    .flatMap((m) => (m.anulada === null && m.tiempoMs !== null ? [m.tiempoMs] : []))
    .sort((a, b) => a - b)
  if (tiempos.length === 0) return null
  const mitad = Math.floor(tiempos.length / 2)
  return tiempos.length % 2 ? tiempos[mitad] : (tiempos[mitad - 1] + tiempos[mitad]) / 2
}

/** Columnas de la hoja de registro del Anexo 7 y, después, las marcas de tiempo. Ningún valor lleva comas. */
export function aCsv(mediciones: Medicion[]): string {
  const filas = mediciones.map((m, i) => [
    i + 1, m.participante, m.caso,
    m.tiempoMs === null ? '' : (m.tiempoMs / 1000).toFixed(2),
    m.anulada ? `Anulada: ${m.anulada}` : '',
    m.inicio, m.fin ?? '', m.origen,
  ])
  const cabecera = ['n', 'participante', 'caso_sintetico', 'tiempo_s', 'observaciones', 'inicio', 'fin', 'origen']
  return '\uFEFF' + [cabecera, ...filas].map((f) => f.join(',')).join('\r\n') + '\r\n'
}

// Una medición empezada antes de recargar no tiene t0: se anula, no se pierde.
if (cronometrajeActivo() && leerCronometraje().enCurso) anularEnCurso('Se recargó la página')
```

  Ojo con la prueba «apagado no guarda nada»: `guardar` no escribe si está apagado, y `borrarCronometraje` del `afterEach`
  debe ejecutarse **antes** de `vi.unstubAllEnvs()`.
- [ ] Crea `src/vite-env.d.ts` con `interface ImportMetaEnv { readonly VITE_CRONOMETRAJE?: string }` (sin `import` ni `export`) y añade a `.env.example`:
  `VITE_CRONOMETRAJE=false`, con un comentario: solo para la evaluación; se fija al compilar.
- [ ] El mismo comando → pasa.
- [ ] Crea `src/hooks/use-cronometraje.ts`:

```ts
export function useCronometraje() {
  return useSyncExternalStore(suscribirCronometraje, leerCronometraje)
}

/** Marca el fin cuando los datos críticos de `estudianteId` ya se pintaron. `undefined` = todavía no hay datos. */
export function useMarcaDatosCriticos(estudianteId: number | undefined) {
  // La clave cambia en cada navegación: buscar otra vez al estudiante abierto también termina la medición.
  const { key } = useLocation()
  useEffect(() => {
    if (estudianteId === undefined || !cronometrajeActivo()) return
    let segundo = 0
    const primero = requestAnimationFrame(() => {
      segundo = requestAnimationFrame(finalizarMedicion)
    })
    return () => {
      cancelAnimationFrame(primero)
      cancelAnimationFrame(segundo)
    }
  }, [estudianteId, key])
}
```

- [ ] Pruebas en `HistoriaClinicaPage.test.tsx`, con el cronometraje activo, una sesión preparada, `continuarMediciones()` e
  `iniciarMedicion('inicio')`: con datos, `waitFor` una medición válida de `caso` correcto; con 500 en `datos-criticos`,
  `mediciones` sigue vacío y `enCurso` no es nulo; tras «Reintentar» con éxito, termina. Fallan.
- [ ] Conecta los eventos: en `HistoriaClinicaPage.tsx`, antes de los `return` tempranos,
  `useMarcaDatosCriticos(data && !isError ? estudianteId : undefined)`; en `BuscadorEstudiante`, al principio de `onChange`,
  `if (origen !== 'visita' && texto === '' && valor !== '') iniciarMedicion(origen)`; en `EstudianteListPage.tsx:109`, lo mismo
  con `'lista'`.
- [ ] `pnpm test` → pasa.

### Tarea 4: pantalla de quien evalúa

- [ ] `permissions.ts`: `/** Instrumentación de la evaluación (§7); la ruta solo existe con VITE_CRONOMETRAJE. */
  cronometraje: ['ENFERMERIA']` (se usa la cuenta seudónima de la persona evaluada). Añádelo a `ESPERADO` en
  `permissions.test.ts` y `['/cronometraje', ['ENFERMERIA']]` a `RUTAS` en `routes.test.tsx`, donde ahora hace falta
  `vi.stubEnv('VITE_CRONOMETRAJE', 'true')`. Añade: «apagado, `/cronometraje` es una página no encontrada y no sale en el menú».
- [ ] `routes.tsx`: `{cronometrajeActivo() && <Route path="/cronometraje" element={<RoleGuard permiso="cronometraje">…} />}`.
  `nav-config.ts`: al final de «Clínico», `...(cronometrajeActivo() ? [{ label: 'Cronometraje', path: '/cronometraje', icon:
  TimerIcon, permiso: 'cronometraje' as const }] : [])`.
- [ ] `cronometraje-schemas.ts`: el participante cumple `/^\d{1,3}$/` («Escriba el código numérico de la persona, sin su
  nombre.»). Los casos se separan por comas o espacios; cada uno cumple `/^\d{1,3}$/` (así no cabe una matrícula), sin repetir
  y sin ninguno ya medido en este navegador: «Escriba los números de caso en el orden del sorteo, separados por comas (por
  ejemplo, 12, 5, 8).» y «El caso N ya se usó: cada consulta lleva un caso nuevo.» Escribe primero su prueba, con
  `'20990007'` rechazado.
- [ ] `CronometrajePage.test.tsx` y después la página. Estados y textos:

| Estado | Qué muestra |
|---|---|
| Sin sesión o sin casos pendientes | Formulario «Código de la persona» y «Casos, en el orden del sorteo»; botón «Preparar» |
| Preparada, sin mediciones de esa persona | «Haga ahora la consulta de práctica, con un caso que no esté en la lista. No se mide.» y «Comenzar las mediciones» |
| En marcha | «Listo para el caso N. Vaya a Inicio y entregue el caso a la persona.» |
| Tras anular | «Medición detenida.» y «Continuar con el caso N» |

  Siempre: tabla (N.º, Persona, Caso, Tiempo (s), Estado) con «Anular» por fila (motivo de `MOTIVOS_ANULACION`, sin texto
  libre); «Mediana de N consultas válidas: X s» y el número de válidas por persona; «Exportar CSV»
  (`cronometraje-AAAA-MM-DD.csv`, con `Blob` y `URL.createObjectURL`); «Borrar todo» con `ConfirmDeleteDialog` («Exporte
  antes el CSV: no se puede recuperar.»); y la nota «Las mediciones se guardan solo en este navegador. Exporte el archivo en
  cada equipo.»
- [ ] `IndicadorCronometraje.tsx`, montado en `AppLayout` si `cronometrajeActivo()` y hay `participante` con casos pendientes:
  barra fija abajo a la derecha con «Cronometraje · caso N · listo / midiendo / detenido» y, mientras mide, «Anular» (motivo
  «Interrupción»). No muestra el tiempo a la persona evaluada ni tapa los datos críticos.
- [ ] `pnpm test && pnpm lint && pnpm build` → en verde.

### Tarea 5: documentación

- [ ] §10 de `LINEAMIENTOS_SOFTWARE.md`, tabla del cliente, «RF-02 Datos críticos» → Cumple; di que el tiempo aún no se ha
  medido con personas (criterio 6). En las dos copias.
- [ ] `CLAUDE.md`: `BuscadorEstudiante` y `useListaConTeclado`; `VITE_CRONOMETRAJE`, qué guarda y qué tiene prohibido guardar.

## No hacer

- No guardes ni muestres en el cronometraje matrícula, nombre, `id`, dirección ni texto buscado. No envíes las mediciones a
  ningún servidor ni las escribas en la consola.
- No precargues `datos-criticos` al pasar por un resultado ni al marcarlo. No abras un resultado dudoso con Enter.
- No descartes mediciones largas ni pongas un límite de tiempo: falsearía la mediana. No digas si se «cumple» el criterio.
- No cambies la definición de inicio o fin sin la respuesta del asesor. No resuelvas D-01.
- No inventes tiempos: este plan no produce resultados de la evaluación.

## Verificación final

1. `pnpm lint`, `pnpm test`, `pnpm build` → en verde. Con la compilación normal, `/cronometraje` dice que la página no existe.
2. `VITE_CRONOMETRAJE=true pnpm build && pnpm preview --port 5173` (nunca `pnpm dev`: StrictMode y el modo de desarrollo
   alteran los tiempos; detén antes el tuyo si ocupa el puerto). Entra por `http://localhost:5173`: la API solo acepta ese origen
   (`APP_CORS_ALLOWED_ORIGINS`) y, hasta C12, la sesión no se guarda por http en otra dirección. Como enfermería, con la API y
   datos sintéticos:
   - Prepara la persona 1 con los casos «1, 2, 3». Haz una consulta de práctica → la tabla sigue vacía.
   - «Comenzar las mediciones»; en Inicio, escribe una matrícula y Enter → historia abierta; en Cronometraje, una fila con el
     caso 1 y un tiempo parecido al de un cronómetro a mano.
   - Desde esa historia, busca a otra persona en la cabecera con las flechas → caso 2.
   - Empieza a escribir y recarga → caso 3 «Anulada: Se recargó la página».
   - Exporta y abre el CSV en una hoja de cálculo → tildes correctas y ningún dato del estudiante. Revisa también la clave
     `histomed_cronometraje` del almacenamiento del navegador.
3. Bitácora (como administración, `GET /api/v1/auditoria`) → una lectura de datos críticos por historia abierta, ninguna por
   resultados solo vistos.
4. A 1366×768 y zoom de 100 %, `/estudiantes/:id` muestra los cuatro bloques sin desplazarse con la cabecera puesta. Si no
   caben, cambia `md:grid-cols-2` por `md:grid-cols-2 xl:grid-cols-4` en `DatosCriticosPanel.tsx:117` y `:182`, y repite.
