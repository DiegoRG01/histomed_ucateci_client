# C08 · Consultar la bitácora y registrar los intentos denegados de la interfaz

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea por
> tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en 00-indice.md.

**Objetivo:** que administración encuentre en la bitácora quién consultó, modificó o intentó abrir algo, y que un acceso
denegado desde una pantalla quede registrado igual que uno hecho contra la API.
**Atiende:** RF-08, RNF-04 · alcance 7, E8, B3, B4 · CP-03, CP-05 · criterio 5 · tarea de usabilidad «consultar la bitácora» ·
**Requiere:** C01, C02, B08 (que a su vez requiere B07) · **Va con:** B08

## Por qué

- `/auditoria` es un marcador (`src/app/routes.tsx:130-137`; `proximamente` en `src/app/layout/nav-config.ts:101`), aunque el
  servidor ya entrega la bitácora.
- `RoleGuard.tsx:10-13` muestra `AccesoDenegado` sin pedir nada. Si almacén escribe `/estudiantes/7` en la dirección, el
  sistema se lo niega pero **no queda ninguna fila**: CP-03 y CP-05 hechos desde la pantalla no dan el resultado esperado
  («denegado y registrado»), y RF-08 exige registrar todo intento denegado sobre cualquier función.

> **Ejecutado el 27-dic-2026.** El código manda donde difiera de este plan: el formulario no lleva `key` y sigue la dirección con su
> propio estado; la página anterior solo se conserva con los mismos filtros; el carné que quedó abierto al terminar una sesión
> solo lo recupera la misma cuenta, si no la cerró a mano; y no se descarga nada si la cuenta cambió durante la exportación. Volver con «Atrás» a una
> página denegada no deja otra fila durante unos cinco minutos: para contar intentos, escriba la dirección o recargue. La verificación final se recorrió
> en Chromium con el servidor real y datos sintéticos. **No comprobado:** lector de pantalla y Safari.
> Tampoco se abrió el CSV en una hoja de cálculo: se comprobó su contenido (nombre, codificación con BOM y número de filas).

## Diseño

- **Contrato:** `contratos.md` §7 y §10. El filtro `usuario` compara el nombre de usuario exacto: se elige de una lista, no se
  escribe. La bitácora es de solo lectura (B4): la pantalla no tiene ninguna acción sobre una fila.
- **Intento denegado: una petición al recurso real.** Cuando `RoleGuard` niega una ruta, el cliente hace **un** GET al endpoint
  que esa pantalla protege. El servidor responde 403 y escribe la fila él mismo, con usuario, rol, recurso y estudiante. No se
  crea un endpoint para «avisar» de un intento: el cliente podría omitirlo o falsearlo, y la fila dejaría de ser evidencia.
- **Por qué no contradice «no llames a un endpoint que el rol no puede usar»:** esa regla existe para que cada fila de acceso
  denegado corresponda a algo que **una persona intentó**, y no a un menú o una tarjeta que consulta por su cuenta. Aquí la
  persona sí abrió una dirección prohibida: la petición lleva ese intento, y solo ese, al servidor. Sigue prohibido que menús,
  Inicio, botones u otros componentes llamen a endpoints ajenos a su rol. Es la **única** excepción y vive en `RoleGuard`.
- **Una sola fila por apertura.** TanStack Query comparte la petición aunque StrictMode monte dos veces. La clave lleva
  `location.key`: volver a renderizar no repite; abrir la dirección otra vez, o recargar, es otro intento y sí deja otra fila.
- **La consulta siempre termina con un valor** (`true`), también con 403. Una consulta sin datos se considera vencida aunque
  `staleTime` sea infinito y se repetiría al volver a montar o al recuperar la conexión.
- Usa `ErrorCarga`, que crea C02 (en el índice va antes, ola 2). Si `src/components/shared/ErrorCarga.tsx` no existe, detente y
  avisa: el orden de las olas no se siguió.
- **La respuesta se descarta.** Nada de lo que llegue se guarda ni se muestra, aunque las matrices del cliente y del servidor
  no coincidieran.

## Archivos

**Crear:** `src/app/sondas-denegacion.ts`, `src/hooks/use-registrar-intento-denegado.ts`; en `src/features/bitacora/`:
`types.ts`, `labels.ts`, `query-keys.ts`, `filtros.ts`, `api/bitacora-api.ts`, `hooks/use-bitacora.ts`,
`components/BitacoraPage.tsx`, `components/FiltrosBitacoraForm.tsx`. Solo en la tarea 5: `src/lib/descargar.ts`.
**Crear pruebas:** `src/app/routes/RoleGuard.test.tsx`, `src/features/bitacora/filtros.test.ts`,
`src/features/bitacora/components/BitacoraPage.test.tsx`.
**Modificar:** `src/app/routes/RoleGuard.tsx`, `src/components/shared/AccesoDenegado.tsx` (comentario),
`src/app/routes.test.tsx` (C01), `src/app/routes.tsx`, `src/app/layout/nav-config.ts`, `LINEAMIENTOS_SOFTWARE.md` §10,
`CLAUDE.md`.

## Tareas

### Tarea 1: Un intento denegado, una petición

- [ ] **Prueba** `RoleGuard.test.tsx` (`simularApi`, `errorApi` y `renderConRol` son de C01):

```tsx
const RUTA = 'GET /estudiantes/7/datos-criticos'
const PROHIBIDO = errorApi(403, 'Su rol no permite esta acción.')

function Pantalla() {
  const [n, setN] = useState(0)
  return (
    <>
      <button onClick={() => setN(n + 1)}>Repintar</button>
      {/* Con n impar se desmonta; con n par se vuelve a montar en la misma dirección. */}
      {n % 2 === 0 && <RoleGuard permiso="estudiantesBuscarVer"><p>Contenido protegido</p></RoleGuard>}
    </>
  )
}
const abrir = (rol: Role) =>
  renderConRol(<StrictMode><Pantalla /></StrictMode>, { rol, ruta: '/estudiantes/7', patron: '/estudiantes/:id' })

it('hace exactamente una petición, también con StrictMode, y no muestra el contenido', async () => {
  const api = simularApi({ [RUTA]: PROHIBIDO })
  abrir('ALMACEN')
  expect(screen.getByText('No tiene permiso para abrir esta página')).toBeVisible()
  await waitFor(() => expect(api.peticiones).toHaveLength(1))
  expect(api.peticiones[0]).toMatchObject({ method: 'get', url: '/estudiantes/7/datos-criticos' })
  expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument()
})
it('no la repite al volver a montar, al recuperar el foco ni al volver la conexión', async () => {
  const api = simularApi({ [RUTA]: PROHIBIDO })
  const { usuario, queryClient } = abrir('ALMACEN')
  await waitFor(() => expect(api.peticiones).toHaveLength(1))
  await waitFor(() => expect(queryClient.isFetching()).toBe(0))
  await usuario.click(screen.getByRole('button', { name: 'Repintar' }))
  await usuario.click(screen.getByRole('button', { name: 'Repintar' }))
  act(() => { focusManager.setFocused(false); focusManager.setFocused(true) })
  act(() => { onlineManager.setOnline(false); onlineManager.setOnline(true) })
  await waitFor(() => expect(queryClient.isFetching()).toBe(0))
  expect(api.peticiones).toHaveLength(1)
})
it('con permiso no pide nada', () => {
  const api = simularApi({})
  abrir('ENFERMERIA')
  expect(screen.getByText('Contenido protegido')).toBeVisible()
  expect(api.peticiones).toHaveLength(0)
})
```

  Restaura el foco con `focusManager.setFocused(undefined)` en `afterEach`. Además: `'sin respuesta del servidor muestra el
  mismo mensaje y no reintenta'` (`'SIN_CONEXION'` → una petición); y `'abrir de nuevo la dirección es otro intento'` (navega
  a otra ruta con un `Link` y vuelve con otro `Link` → dos peticiones).
- [ ] En `src/app/routes.test.tsx`, la prueba de C01 «no se pide nada a la API» describía el comportamiento anterior. Sustitúyela:

```tsx
/** Lo que se pide al servidor cuando un rol abre una ruta que no le corresponde. null: no hay nada que pedir. */
const INTENTO: Record<string, string | null> = {
  '/inicio': null,
  '/mi-historia': '/mi-historia',
  '/estudiantes': '/estudiantes', '/estudiantes/nuevo': '/estudiantes',
  '/estudiantes/:id': '/estudiantes/7/datos-criticos', '/estudiantes/:id/editar': '/estudiantes/7/datos-criticos',
  '/carne/:token': '/carne/token-de-prueba',
  '/visitas': '/visitas', '/visitas/nueva': '/visitas', '/visitas/:id': '/visitas/7',
  '/donaciones': '/campanias-donacion', '/requisiciones': '/ordenes-requisicion',
  '/reportes': '/reportes/visitas-por-mes', '/auditoria': '/auditoria', '/usuarios': '/usuarios',
  '/catalogos/tipos-medicamento': '/insumos', '/catalogos/unidades-medida': '/insumos',
  '/inventario/articulos': '/insumos', '/inventario/movimientos': '/insumos',
  '/inventario/alertas': '/insumos', // C09
  '/cronometraje': null, // C03: instrumento de la evaluación; el servidor no tiene nada equivalente que negar
}
it('toda ruta declara qué intento deja', () => {
  expect(Object.keys(INTENTO).sort()).toEqual(RUTAS.map(([ruta]) => ruta).sort())
})
it.each(DENEGADAS)('%s no abre %s y el servidor se entera una sola vez', async (rol, ruta) => {
  const url = INTENTO[ruta]
  const api = simularApi(url ? { [`GET ${url}`]: errorApi(403, 'Prohibido') } : {})
  renderConRol(<AppRoutes />, { rol, ruta: ruta.replace(':id', '7').replace(':token', 'token-de-prueba') })
  expect(screen.getByText('No tiene permiso para abrir esta página')).toBeVisible()
  await waitFor(() => expect(api.peticiones.map((p) => p.url)).toEqual(url ? [url] : []))
})
```

  `INTENTO` debe tener las mismas rutas que `RUTAS`: la primera prueba dice cuáles faltan (de otros planes) o sobran (quita la
  de C09 o C03 si ese plan aún no está hecho). `/cronometraje` solo existe con `vi.stubEnv('VITE_CRONOMETRAJE', 'true')`, que
  C03 ya puso en este archivo: consérvalo en las pruebas nuevas.
- [ ] `pnpm test src/app` → fallan las nuevas: `RoleGuard` no hace ninguna petición.
- [ ] **Implementa** `src/app/sondas-denegacion.ts`:

```ts
import type { Permiso } from './permissions'

type Parametros = Readonly<Partial<Record<string, string>>>

const idDe = (p: Parametros) => (p.id && /^\d+$/.test(p.id) ? p.id : null)
const historia = (p: Parametros) => (idDe(p) ? `/estudiantes/${idDe(p)}/datos-criticos` : '/estudiantes?size=1')

/**
 * GET que protege cada permiso en el servidor. RoleGuard lo pide UNA vez cuando alguien abre una ruta prohibida, para que
 * el servidor registre el intento (RF-08, CP-03, CP-05). null: ningún GET se niega exactamente a los mismos roles.
 * El tipo obliga a decidirlo para cada permiso nuevo.
 */
export const SONDAS_DENEGACION: Record<Permiso, (p: Parametros) => string | null> = {
  inicio: () => null,
  estudiantesBuscarVer: historia,
  estudiantesRegistrar: () => '/estudiantes?size=1',
  estudiantesDesactivar: () => '/estudiantes?size=1',
  historiaEditar: historia,
  catalogosEstudiante: () => '/catalogos/carreras',
  // El servidor enmascara el token del carné en la ruta que guarda.
  carne: (p) => (p.token ? `/carne/${encodeURIComponent(p.token)}` : null),
  visitas: (p) => (idDe(p) ? `/visitas/${idDe(p)}` : '/visitas?size=1'),
  catalogoMedicamentosVer: () => '/medicamentos',
  inventarioGestionar: () => '/insumos',
  // Los GET de tipos y unidades también los usa enfermería: no los niega. /insumos es solo de almacén.
  catalogosInventario: () => '/insumos',
  alertasExistenciaMinima: () => '/insumos',
  donaciones: () => '/campanias-donacion?size=1',
  donacionesGestionar: () => null,
  donacionesAprobar: () => null,
  requisiciones: () => '/ordenes-requisicion?size=1',
  requisicionesAprobar: () => null,
  reportes: () => '/reportes/visitas-por-mes',
  bitacora: () => '/auditoria?size=1',
  usuarios: () => '/usuarios',
  miHistoria: () => '/mi-historia',
  // De C03: página del instrumento de medición, sin endpoint propio.
  cronometraje: () => null,
}
```

  Si otro plan añadió un permiso, `pnpm build` lo pedirá: pon el GET que protege (compruébalo en el `@PreAuthorize` del
  controlador) o `null` si no protege una ruta o ningún GET se niega a los mismos roles.
- [ ] **Implementa** `src/hooks/use-registrar-intento-denegado.ts`:

```ts
/**
 * Lleva al servidor un intento de abrir una pantalla prohibida; el servidor lo niega y lo guarda en la bitácora. No se
 * usa el resultado. Solo lo llama RoleGuard: un menú o una tarjeta nunca deben pedir lo que su rol no puede ver.
 */
export function useRegistrarIntentoDenegado(ruta: string | null) {
  const { key } = useLocation()
  useQuery({
    // `key` cambia en cada navegación: volver a abrir la dirección es otro intento.
    queryKey: ['intento-denegado', ruta, key],
    // Termina con un valor también si falla: una consulta sin datos se repetiría al volver a montar. Sin `signal`: salir
    // de la página no cancela el registro.
    queryFn: ruta === null ? skipToken : () => apiClient.get(ruta).then(() => true, () => true),
    staleTime: 'static',
    retry: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
```

- [ ] `RoleGuard.tsx`:

```tsx
/** Página denegada: deja el intento en la bitácora (una petición, la única excepción a «no pedir lo prohibido»). */
function PaginaDenegada({ permiso }: { permiso: Permiso }) {
  const params = useParams()
  useRegistrarIntentoDenegado(SONDAS_DENEGACION[permiso](params))
  return <AccesoDenegado />
}

export function RoleGuard({ permiso, children }: { permiso: Permiso; children: ReactNode }) {
  const permitido = usePermiso(permiso)
  return permitido ? <>{children}</> : <PaginaDenegada permiso={permiso} />
}
```

  Corrige el comentario de `RoleGuard.tsx:6-9` y el de `AccesoDenegado.tsx:8-12`: la página prohibida sigue sin montarse;
  `RoleGuard` hace una petición para que el servidor registre el intento.
- [ ] `CLAUDE.md:29`: tras «each 403 becomes an audit row», añade la excepción: «The only exception is `RoleGuard`: when a
  person opens a forbidden route it sends one GET (`src/app/sondas-denegacion.ts`) so the server denies and logs that attempt.»
- [ ] `pnpm test src/app && pnpm lint && pnpm build` → en verde.

### Tarea 2: Filtros y consulta

- [ ] **Prueba** `filtros.test.ts`:

```ts
it('no envía los filtros vacíos y conserva los demás', () => {
  const filtros = leerFiltros(new URLSearchParams('usuario=almacen.prueba&accion=ACCESO_DENEGADO&rol=&pagina=3'))
  expect(aParametros(filtros)).toEqual({ usuario: 'almacen.prueba', accion: 'ACCESO_DENEGADO' })
})
it('una página que no es un número es la primera', () => {
  expect(leerPagina(new URLSearchParams('pagina=x'))).toBe(0)
  expect(leerPagina(new URLSearchParams('pagina=-1'))).toBe(0)
  expect(leerPagina(new URLSearchParams('pagina=3'))).toBe(3)
})
```

- [ ] `pnpm test src/features/bitacora` → falla: el módulo no existe.
- [ ] **Implementa** `types.ts`:

```ts
export type AccionAuditoria = 'LECTURA' | 'CREAR' | 'ACTUALIZAR' | 'ELIMINAR' | 'ACCESO_DENEGADO'
export type ResultadoAuditoria = 'PERMITIDO' | 'DENEGADO' | 'FALLIDO'

/** Fila de GET /auditoria. Acción, resultado y recurso son texto: un valor nuevo del servidor se muestra tal cual. */
export type RegistroAuditoria = {
  id: number
  fechaHora: string
  usuario: string | null
  rol: string | null
  accion: string
  resultado: string
  recurso: string
  entidadId: number | null
  estudianteId: number | null
  estudianteMatricula: string | null
  metodoHttp: string | null
  ruta: string | null
  detalle: string | null
}
```

  `labels.ts`: `ACCION_LABELS: Record<AccionAuditoria, string>` (Consulta, Creación, Modificación, Eliminación, Acceso
  denegado), `RESULTADO_LABELS: Record<ResultadoAuditoria, string>` (Permitido, Denegado, Fallido),
  `etiqueta(mapa: Record<string, string>, valor: string) => mapa[valor] ?? valor` y:

```ts
/** Los 23 valores de RecursoAuditoria del servidor, con los términos de la §12. */
export const RECURSO_LABELS = {
  HISTORIA: 'Historia clínica', DATOS_CRITICOS: 'Datos críticos', APTITUD_DONACION: 'Aptitud para donar',
  ALERGIA: 'Alergia', CONDICION_PREEXISTENTE: 'Condición preexistente', CONTACTO_EMERGENCIA: 'Contacto de emergencia',
  MEDICAMENTO_HABITUAL: 'Medicamento habitual', MEDICO_REFERENCIA: 'Médico de referencia', VISITA: 'Visita',
  ADMINISTRACION_MEDICAMENTO: 'Administración de medicamento', REACCION_ADVERSA: 'Reacción adversa',
  EXTRACCION_HOSPITALARIA: 'Extracción hospitalaria', CARNE: 'Carné de emergencia', USUARIO: 'Usuario', SESION: 'Sesión',
  BITACORA: 'Bitácora de auditoría', REPORTE: 'Reporte', INVENTARIO: 'Inventario', MEDICAMENTO: 'Medicamento',
  REQUISICION: 'Requisición', CAMPANIA_DONACION: 'Campaña de donación', CATALOGO: 'Catálogo', OTRO: 'Otro',
} as const
```

  Antes, comprueba los valores en `domain/RecursoAuditoria.java` del backend. `filtros.ts`:

```ts
const CLAVES = ['usuario', 'rol', 'matricula', 'accion', 'resultado', 'recurso', 'desde', 'hasta'] as const
/** '' = sin filtro. */
export type FiltrosBitacora = Record<(typeof CLAVES)[number], string>

export function leerFiltros(params: URLSearchParams): FiltrosBitacora {
  return Object.fromEntries(CLAVES.map((c) => [c, params.get(c)?.trim() ?? ''])) as FiltrosBitacora
}
export function aParametros(filtros: FiltrosBitacora): Partial<FiltrosBitacora> {
  return Object.fromEntries(Object.entries(filtros).filter(([, valor]) => valor !== ''))
}
export function leerPagina(params: URLSearchParams): number {
  const pagina = Number(params.get('pagina'))
  return Number.isInteger(pagina) && pagina > 0 ? pagina : 0
}
```

  `bitacora-api.ts`:

```ts
export function buscarEnBitacora(filtros: FiltrosBitacora, pagina: number) {
  return apiClient
    .get<PageResponse<RegistroAuditoria>>('/auditoria', {
      // El id desempata filas de la misma fecha: sin él, una fila podría repetirse o faltar entre páginas.
      params: { ...aParametros(filtros), page: pagina, size: 20, sort: ['fechaHora,desc', 'id,desc'] },
      // Spring espera sort=…&sort=…; axios enviaría sort[]=…
      paramsSerializer: { indexes: null },
    })
    .then((r) => r.data)
}
```

  `use-bitacora.ts`: `useBitacora(filtros, pagina)`, clave `['bitacora', filtros, pagina]`, `enabled: usePermiso('bitacora')`,
  `staleTime: 0` y `placeholderData: keepPreviousData`.
- [ ] `pnpm test src/features/bitacora && pnpm lint && pnpm build` → en verde.

### Tarea 3: Pantalla «Bitácora de auditoría»

- [ ] **Prueba** `BitacoraPage.test.tsx`, rol ADMIN (`GET /usuarios` con una cuenta sintética):

```tsx
it('muestra un acceso denegado con quién, qué y sobre qué estudiante', async () => {
  // fila: almacen.prueba, ALMACEN, ACCESO_DENEGADO, DENEGADO, DATOS_CRITICOS, matrícula 20990007
  const fila = within((await screen.findByText('almacen.prueba')).closest('tr')!)
  for (const texto of ['Almacén', 'Acceso denegado', 'Datos críticos', '20990007', 'Denegado']) {
    expect(fila.getByText(texto)).toBeVisible()
  }
})
it('filtrar por matrícula consulta la primera página y queda en la dirección', async () => {
  // ruta inicial: /auditoria?pagina=3
  await usuario.type(await screen.findByLabelText('Matrícula del estudiante'), '20990007')
  await usuario.click(screen.getByRole('button', { name: 'Filtrar' }))
  await waitFor(() => expect(api.peticiones.at(-1)?.params).toMatchObject({ matricula: '20990007', page: 0 }))
  expect(ubicacion()).toBe('/auditoria?matricula=20990007')
})
it('una fecha inicial posterior a la final no se envía', async () => {
  // ruta inicial: /auditoria?desde=2026-12-20; escribe 2026-12-10 en «Hasta» y pulsa «Filtrar»
  expect(screen.getByText('«Desde» debe ser igual o anterior a «Hasta».')).toBeVisible()
  expect(api.peticiones.filter((p) => p.url === '/auditoria')).toHaveLength(1)
})
it('no permite modificar ni borrar filas (B4)', async () => {
  await screen.findByText('almacen.prueba')
  expect(screen.queryByRole('button', { name: /Editar|Eliminar|Borrar/ })).not.toBeInTheDocument()
})
```

  Además: `'vacío y error son mensajes distintos'`; `'«Limpiar filtros» vuelve a la lista completa'`; `'un valor desconocido
  de acción o dato se muestra tal cual'`; `'si no carga la lista de usuarios, los demás filtros siguen sirviendo'`.
- [ ] `pnpm test src/features/bitacora/components` → falla: no existe la página.
- [ ] **Implementa `FiltrosBitacoraForm.tsx`** (`inicial: FiltrosBitacora`, `onFiltrar: (f: FiltrosBitacora) => void`,
  `onLimpiar: () => void`), estado local con `useState(inicial)`:
  - «Usuario»: `Combobox` con `useUsuarios()` (`value` el `username`; etiqueta «Nombre (usuario)»; primera opción «Todos»),
    incluidas las cuentas desactivadas; si el valor de la URL no está en la lista, añádelo como opción. Si la lista falla:
    `ErrorCarga` (C02) con «No se pudieron cargar los usuarios», solo en ese campo.
  - «Rol», «Acción», «Resultado» y «Tipo de dato»: `Select` con «Todos» y las etiquetas (`ROL_ETIQUETAS`, `src/types/role.ts:9`).
    `Select` no admite un valor vacío: usa `'TODOS'` en el control y `''` en el filtro.
  - «Matrícula del estudiante» (`Input`, exacta), «Desde» y «Hasta» (`Input type="date"`).
  - Botones «Filtrar» (`submit`) y «Limpiar filtros».
- [ ] **`BitacoraPage.tsx`:** `PageHeader` «Bitácora de auditoría» con el botón «Actualizar» (`refetch`). Los filtros viven en
  la URL: filtrar hace `setSearchParams(aParametros(filtros))` (sin `pagina`, así vuelve a la primera) y pasar de página solo
  cambia `pagina`. Da `key={params.toString()}` al formulario para que «Atrás» del navegador lo sincronice. Encima de la tabla,
  «N registros» (`totalElements`; «1 registro»), que sirve para contar los accesos del criterio 5.
  - Columnas: Fecha y hora (`formatFechaHora`, de `src/lib/fechas.ts` si C05 ya la movió; si no, de
    `src/features/inventario/labels.ts:22`), Usuario, Rol, Acción, Dato, Estudiante (matrícula o «—»), Resultado (`Badge`:
    `destructive` solo en Denegado, `outline` en Fallido, `secondary` en Permitido). Usuario o rol null: «—».
  - Error: `ErrorCarga` con «No se pudo consultar la bitácora» en lugar de la tabla; muestra el mensaje del servidor. Vacío:
    «No hay registros con esos filtros. Cambie el rango de fechas o limpie los filtros.» `PaginationBar` debajo.
- [ ] En `routes.tsx` sustituye el marcador de `/auditoria` por `<BitacoraPage />` (mismo `RoleGuard`) y quita `proximamente` de
  `nav-config.ts:101`.
- [ ] `pnpm test && pnpm lint && pnpm build` → en verde.

### Tarea 4: Cierre

- [ ] §10 de `LINEAMIENTOS_SOFTWARE.md`, en los dos repositorios y con el mismo texto: «RF-08 Bitácora» del cliente → Cumple,
  con «los accesos denegados desde la interfaz también quedan registrados».
- [ ] `CLAUDE.md`: `/auditoria` deja de ser un marcador.

### Tarea 5 (recortable): Exportar en CSV

Si falta tiempo no la hagas y dilo en el informe: es la primera pieza que el índice recorta, junto con su mitad de B08.

- [ ] **Prueba,** en `BitacoraPage.test.tsx`, con `vi.mock('@/lib/descargar')`: `'exporta con los filtros aplicados y sin
  paginar'` (la petición a `/auditoria/exportacion` lleva `matricula` y ni `page` ni `size`; `descargarArchivo` se llama con un
  nombre que cumple `/^bitacora_\d{4}-\d{2}-\d{2}\.csv$/`) y `'con más de 50 000 registros pide acotar y no llama a la API'`.
- [ ] `pnpm test src/features/bitacora/components` → falla: no hay botón «Exportar CSV».
- [ ] **Implementa** `src/lib/descargar.ts`:

```ts
/** Guarda un archivo recibido de la API en la carpeta de descargas del navegador. */
export function descargarArchivo(contenido: Blob, nombre: string) {
  const url = URL.createObjectURL(contenido)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  URL.revokeObjectURL(url)
}
```

  y `exportarBitacora(filtros)` en `bitacora-api.ts`: `GET /auditoria/exportacion` con `params: aParametros(filtros)` y
  `responseType: 'blob'` (conserva la marca que Excel necesita para los acentos). Devuelve `{ contenido, nombre }`: el nombre
  sale de `Content-Disposition` (B08 expone esa cabecera a otros orígenes) y, si no llega, es `bitacora_<AAAA-MM-DD>.csv` con
  la fecha local.
- [ ] Botón «Exportar CSV» / «Exportando…» junto a «Actualizar», desactivado con 0 registros. Exporta los filtros **aplicados**
  (los de la URL). Con más de 50 000 registros, en lugar de pedirlo muestra «La exportación admite hasta 50 000 registros.
  Acote el rango de fechas.»: con `responseType: 'blob'`, el mensaje del 400 del servidor no se puede leer. Otro fallo:
  `toast.error(getErrorMessage(error, 'No se pudo exportar la bitácora'))`.
- [ ] `pnpm test && pnpm lint && pnpm build` → en verde.

## No hacer

- No llames a endpoints prohibidos desde ningún otro lugar, ni amplíes la excepción a botones o acciones.
- No crees un endpoint de «registrar intento» ni guardes intentos en el navegador.
- No muestres en la tabla la ruta, el método ni el detalle técnico; no enlaces la fila con la historia: administración no la
  abre (D-05).
- No añadas gráficos, avisos en tiempo real ni consultas periódicas.

## Verificación final

- [ ] `pnpm lint && pnpm test && pnpm build` en verde; anota la salida.
- [ ] Manual con B08 en marcha y cuentas sintéticas de los cuatro roles, con la pestaña de red abierta:
  1. **CP-03:** como almacén, escribir `/estudiantes/<id>` en la dirección → «No tiene permiso para abrir esta página» y **una**
     petición con 403. Cambiar de ventana y volver: ninguna más.
  2. **CP-05:** como estudiante, `/estudiantes/<id de otro>` → lo mismo.
  3. Como enfermería, `/inventario/articulos`, `/reportes`, `/auditoria` y `/usuarios` → denegado en los cuatro.
  4. Como administración, Bitácora → «Acceso denegado» y la fecha de hoy: una fila por cada intento, con usuario, rol, dato y,
     en 1 y 2, la matrícula. «N registros» coincide con los intentos hechos.
- [ ] Abrir Inicio con los cuatro roles y filtrar otra vez: ninguna fila nueva de acceso denegado.
- [ ] Filtrar por una matrícula que no existe → texto de vacío, no de error. Recargar con filtros → se conservan.
- [ ] Si se hizo la tarea 5: abrir el CSV en una hoja de cálculo → acentos correctos y el mismo número de filas que la pantalla.
