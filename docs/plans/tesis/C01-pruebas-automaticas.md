# C01 · Vitest y pruebas de lo que ya existe

> **DESCARTADO (27-dic-2026, decisión D-16 del sustentante): no lo ejecutes.** El cliente no lleva pruebas automáticas y no se
> instalan paquetes para ellas. Se conserva como referencia de los casos que los demás planes comprueban a mano.

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea
> por tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en
> 00-indice.md.

**Objetivo:** que `pnpm test` exista y proteja permisos, sesión, errores y la diferencia entre «falló» y «no hay datos».
**Atiende:** LINEAMIENTOS §8 (Definición de Terminado) y §9, RF-07, RNF-06, RNF-08 · Panel B: C3, D3, B5, B6 · brecha CT-09.
**Requiere:** nada. **Va con:** nada. Todos los demás planes del cliente dependen de este.

## Por qué

- `package.json:7-13` no tiene script de pruebas ni runner; `CLAUDE.md` lo dice («There is no test runner»).
- La matriz de permisos (`src/app/permissions.ts:10-49`), `RoleGuard.tsx:10-13`, el cierre por inactividad
  (`useInactivityLogout.ts:64-164`) y la normalización de errores (`api-client.ts:104-164`) no tienen ninguna prueba:
  un cambio puede abrir una pantalla a otro rol o mostrar un fallo como «Sin alergias registradas» sin que nadie lo note.
- Los planes C02 a C12 escriben la prueba primero: necesitan el runner y unas utilidades comunes.

## Diseño

**Seis dependencias de desarrollo, ninguna más** (sin msw, sin cobertura, sin navegador real). Versiones consultadas el
27-dic-2026 con `npm view <paquete> version engines peerDependencies`; las instaladas, leyendo `node_modules/*/package.json`:

| Paquete | Versión | Lo que declara | Instalado aquí |
|---|---|---|---|
| `vitest` | 5.1.2 | `vite ^6.4 \|\| ^7 \|\| ^8`; `@types/node ^22 \|\| >=24` (opcional); Node `^22.12 \|\| ^24 \|\| >=26` | vite 8.1.5, @types/node 24.13.3 |
| `jsdom` | 31.3.0 | Node `^22.22.2 \|\| ^24.15.0 \|\| >=26` | Node 24.15.0 (el mínimo exacto) |
| `@testing-library/react` | 16.3.3 | `react`, `react-dom` y sus tipos `^18 \|\| ^19`; `@testing-library/dom ^10` | react 19.2.7 |
| `@testing-library/dom` | 10.4.2 | Node `>=18` | — |
| `@testing-library/user-event` | 14.6.15 | `@testing-library/dom >=7.21.4` | — |
| `@testing-library/jest-dom` | 8.0.0 | `vitest >=5 <6` (opcional); `@testing-library/dom >=10 <11`; Node `>=22` | — |

Ninguno declara TypeScript como par: la compatibilidad con TypeScript 6.0.3 **no está comprobada**; la confirma
`pnpm build` en la tarea 1. Este plan se escribió sin instalar ni ejecutar nada.

Decisiones:
- Sin `globals`: cada prueba importa `describe`, `it`, `expect` y `vi` de `vitest`. Por eso la limpieza de Testing
  Library no es automática y va en `src/test/setup.ts`.
- La API se simula cambiando el **adaptador** de `apiClient`: los interceptores (token, normalización, 401) se ejecutan de
  verdad. Una petición que la prueba no declaró hace fallar la prueba.
- Las pruebas van junto al archivo que prueban (`X.test.ts(x)`); las utilidades, en `src/test/`.
- Vitest 5 limpia el historial de los mocks antes de cada prueba por defecto (`clearMocks`). Se añade `restoreMocks`.
- El código ya existe, así que estas pruebas pasan al escribirlas. Para demostrar que sirven, cada tarea incluye una
  **rotura temporal**: se cambia una línea, se ve fallar la prueba y se deshace el cambio.

## Archivos

- Crear: `src/test/setup.ts`, `src/test/api-falsa.ts`, `src/test/render-con-rol.tsx`, `src/test/token.ts`,
  `src/test/datos-sinteticos.ts`
- Crear pruebas: `src/app/permissions.test.ts`, `src/app/routes.test.tsx`, `src/app/layout/NavMain.test.tsx`,
  `src/lib/api-client.test.ts`, `src/lib/form-errors.test.ts`, `src/lib/auth-token.test.ts`,
  `src/features/auth/hooks/useInactivityLogout.test.ts`, `src/features/auth/components/LoginForm.test.tsx`,
  `src/features/estudiantes/components/HistoriaClinicaPage.test.tsx`,
  `src/features/inventario/components/ArticuloInventarioListPage.test.tsx`
- Modificar: `package.json`, `pnpm-lock.yaml` (lo hace pnpm), `vite.config.ts`, `eslint.config.js`, `CLAUDE.md`,
  `LINEAMIENTOS_SOFTWARE.md` (§10, las dos copias)
- No se modifica ningún archivo de producción de `src/`.

## Tareas

### Tarea 1: runner, configuración y utilidades

- [ ] Ejecuta `node -v`. Con Node 24 anterior a 24.15.0 instala `jsdom@^29.1.1` (declara Node `>=24.0.0`) en lugar de
  31.3.0 y anótalo en el informe.
- [ ] Ejecuta `pnpm test`. Debe fallar porque el script no existe.
- [ ] Instala:

```bash
pnpm add -D vitest@^5.1.2 jsdom@^31.3.0 @testing-library/react@^16.3.3 @testing-library/dom@^10.4.2 \
  @testing-library/user-event@^14.6.15 @testing-library/jest-dom@^8.0.0
```

  Si pnpm avisa de un par sin resolver, detente y anota el aviso: no fuerces la instalación.
- [ ] `package.json`, en `scripts`: `"test": "vitest run"` y `"test:watch": "vitest"`.
- [ ] `vite.config.ts`: importa `defineConfig` de `'vitest/config'` en lugar de `'vite'` y añade al objeto, sin tocar
  `plugins` ni `resolve`:

```ts
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
```

- [ ] `eslint.config.js`: añade un segundo bloque al final del arreglo:

```js
  {
    files: ['src/test/**/*.{ts,tsx}', 'src/**/*.test.{ts,tsx}'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
```

- [ ] Crea `src/test/api-falsa.ts`:

```ts
import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosResponse } from 'axios'
import { apiClient, type ApiError } from '@/lib/api-client'

export type Peticion = {
  /** En minúsculas: 'get', 'post'… */
  method: string
  /** Ruta sin la base ni los parámetros: '/estudiantes/7/datos-criticos'. */
  url: string
  params: Record<string, unknown>
  cuerpo: unknown
  autorizacion: string | null
}
/** 'SIN_CONEXION' simula que el servidor no responde (status 0). */
export type RespuestaFalsa = { status?: number; body?: unknown } | 'SIN_CONEXION'
export type RutaFalsa = RespuestaFalsa | ((p: Peticion) => RespuestaFalsa | Promise<RespuestaFalsa>)

const adaptadorReal = apiClient.defaults.adapter
let imprevistas: string[] = []

/**
 * Sustituye el adaptador de apiClient: los interceptores se ejecutan de verdad. Las claves de `rutas` son
 * 'GET /insumos'; se pueden cambiar durante la prueba (por ejemplo, para que «Reintentar» funcione). Una
 * petición sin ruta declarada responde 404 y hace fallar la prueba al terminar.
 */
export function simularApi(rutas: Record<string, RutaFalsa>) {
  const peticiones: Peticion[] = []
  const adaptador: AxiosAdapter = async (config) => {
    const autorizacion = config.headers.get('Authorization')
    const peticion: Peticion = {
      method: (config.method ?? 'get').toLowerCase(),
      url: (config.url ?? '').split('?')[0],
      params: (config.params ?? {}) as Record<string, unknown>,
      cuerpo: typeof config.data === 'string' ? JSON.parse(config.data) : (config.data ?? null),
      autorizacion: typeof autorizacion === 'string' ? autorizacion : null,
    }
    peticiones.push(peticion)
    const clave = `${peticion.method.toUpperCase()} ${peticion.url}`
    const ruta = rutas[clave]
    if (ruta === undefined) imprevistas.push(clave)
    const respuesta = typeof ruta === 'function' ? await ruta(peticion) : (ruta ?? { status: 404 })
    if (respuesta === 'SIN_CONEXION') {
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config, {})
    }
    const status = respuesta.status ?? 200
    const response: AxiosResponse = {
      data: respuesta.body ?? null, status, statusText: '', headers: new AxiosHeaders(), config, request: {},
    }
    if (status >= 200 && status < 300) return response
    throw new AxiosError(`HTTP ${status}`, AxiosError.ERR_BAD_RESPONSE, config, {}, response)
  }
  apiClient.defaults.adapter = adaptador
  return { rutas, peticiones }
}

/** Respuesta de error con la forma de ApiError del backend. */
export function errorApi(status: number, message: string, extra: Partial<ApiError> = {}): RespuestaFalsa {
  return { status, body: { timestamp: '2027-01-11T14:00:00Z', status, error: '', message, path: '', ...extra } }
}

/** Lo llama setup.ts después de cada prueba. */
export function restaurarApi() {
  apiClient.defaults.adapter = adaptadorReal
  const sinDeclarar = imprevistas
  imprevistas = []
  if (sinDeclarar.length > 0) {
    throw new Error(`Peticiones que la prueba no declaró en simularApi: ${sinDeclarar.join(', ')}`)
  }
}
```

- [ ] Crea `src/test/setup.ts`:

```ts
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { setUnauthorizedHandler } from '@/lib/api-client'
import { clearToken } from '@/lib/auth-token'
import { restaurarApi } from './api-falsa'

// jsdom no trae estas API y las usan radix-ui, cmdk y use-mobile.
const nada = () => undefined
window.ResizeObserver ??= class {
  observe = nada
  unobserve = nada
  disconnect = nada
}
window.matchMedia ??= (media: string) =>
  ({
    media, matches: false, onchange: null, addEventListener: nada, removeEventListener: nada,
    addListener: nada, removeListener: nada, dispatchEvent: () => false,
  }) as MediaQueryList
Element.prototype.scrollIntoView ??= nada
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.setPointerCapture ??= nada
Element.prototype.releasePointerCapture ??= nada

afterEach(() => {
  cleanup()
  setUnauthorizedHandler(null)
  clearToken()
  window.localStorage.clear()
  window.sessionStorage.clear()
  // Va al final: lanza si hubo peticiones sin declarar.
  restaurarApi()
})
```

- [ ] Crea `src/test/token.ts`:

```ts
function base64Url(valor: unknown): string {
  return btoa(JSON.stringify(valor)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Token sintético sin firma válida: el cliente solo lee `iat` y `exp`. */
export function crearToken({ venceEnMin, rol = 'ENFERMERIA' }: { venceEnMin: number; rol?: string }): string {
  const ahora = Math.floor(Date.now() / 1000)
  const claims = { sub: 'prueba', rol, iat: ahora, exp: ahora + venceEnMin * 60 }
  return `${base64Url({ alg: 'none' })}.${base64Url(claims)}.firma`
}
```

- [ ] Crea `src/test/render-con-rol.tsx`:

```tsx
import type { ReactElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { vi } from 'vitest'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthContext, type AuthContextValue } from '@/features/auth/context/AuthContext'
import type { Role } from '@/types/role'

type Opciones = {
  /** null = sin sesión. */
  rol?: Role | null
  /** Dirección inicial. */
  ruta?: string
  /** Patrón de la ruta si el componente usa useParams: «/estudiantes/:id». */
  patron?: string
}

function Ubicacion() {
  const { pathname, search } = useLocation()
  return <output data-testid="ubicacion">{`${pathname}${search}`}</output>
}

export function ubicacion() {
  return screen.getByTestId('ubicacion').textContent
}

export function renderConRol(
  ui: ReactElement,
  { rol = 'ENFERMERIA', ruta = '/', patron }: Opciones = {},
) {
  const sesion: AuthContextValue = {
    user: rol ? { username: 'prueba', nombreCompleto: 'Cuenta de prueba', rol } : null,
    isAuthenticated: rol !== null,
    inactividadMinutos: 15,
    setSession: vi.fn(),
    logout: vi.fn(),
    renovarSesion: vi.fn(async () => true),
  }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30_000 }, mutations: { retry: false } },
  })
  const vista = render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={sesion}>
        <TooltipProvider>
          <MemoryRouter initialEntries={[ruta]}>
            {patron ? (
              <Routes>
                <Route path={patron} element={ui} />
                <Route path="*" element={null} />
              </Routes>
            ) : (
              ui
            )}
            <Ubicacion />
          </MemoryRouter>
          <Toaster />
        </TooltipProvider>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
  return { ...vista, sesion, queryClient, usuario: userEvent.setup() }
}
```

- [ ] Crea `src/test/datos-sinteticos.ts` con datos ficticios y tipados: `ESTUDIANTE: EstudianteResponse` (id 7, matrícula
  `20990007`, «Ana Prueba», `O_NEG`, correo `ana.prueba@example.test`), `DATOS_CRITICOS: DatosCriticosResponse` (mismo
  estudiante, `grupoSanguineoEtiqueta: 'O-'`, una alergia «Penicilina» GRAVE de tipo `MEDICAMENTO`, una condición «Asma»
  crónica, dos contactos y el principal en segundo lugar) y:

```ts
/** Las cinco lecturas de la historia clínica, para sustituir solo la que interese. */
export function rutasHistoria(cambios: Record<string, RutaFalsa> = {}): Record<string, RutaFalsa> {
  return {
    'GET /estudiantes/7/datos-criticos': { body: DATOS_CRITICOS },
    'GET /estudiantes/7/aptitud-donacion': { body: { apto: true, motivos: [] } },
    'GET /estudiantes/7': { body: ESTUDIANTE },
    'GET /estudiantes/7/medicamentos': { body: [] },
    'GET /estudiantes/7/medico-referencia': { status: 404 },
    ...cambios,
  }
}
```

- [ ] Ejecuta `pnpm lint` y `pnpm build`: en verde. `pnpm test` termina con «No test files found» y
  código 1: es lo esperado hasta la tarea 2.

### Tarea 2: permisos, rutas y menú

- [ ] Crea `src/app/permissions.test.ts`. La matriz se escribe a mano a partir de LINEAMIENTOS §3; **no** la derives de
  `PERMISOS`:

```ts
const ENF: Role[] = ['ENFERMERIA'], ALM: Role[] = ['ALMACEN'], ADM: Role[] = ['ADMIN']
const ESPERADO: Record<Permiso, Role[]> = {
  inicio: ['ADMIN', 'ENFERMERIA', 'ALMACEN'],
  estudiantesBuscarVer: ENF, estudiantesRegistrar: ENF, estudiantesDesactivar: ENF, historiaEditar: ENF,
  catalogosEstudiante: ENF, carne: ENF, visitas: ENF, donacionesGestionar: ENF,
  catalogoMedicamentosVer: ['ENFERMERIA', 'ALMACEN'],
  inventarioGestionar: ALM, catalogosInventario: ALM, alertasExistenciaMinima: ALM,
  donaciones: ['ENFERMERIA', 'ADMIN'], donacionesAprobar: ADM,
  requisiciones: ['ENFERMERIA', 'ALMACEN', 'ADMIN'], requisicionesAprobar: ['ALMACEN', 'ADMIN'],
  reportes: ADM, bitacora: ADM, usuarios: ADM,
  miHistoria: ['ESTUDIANTE'],
}

it.each(Object.keys(ESPERADO) as Permiso[])('%s: solo los roles de la matriz', (permiso) => {
  expect(ROLES.filter((rol) => puede(rol, permiso)).sort()).toEqual([...ESPERADO[permiso]].sort())
})
it('sin rol, todo está denegado', () => {
  for (const permiso of Object.keys(PERMISOS) as Permiso[]) {
    expect(puede(null, permiso)).toBe(false)
    expect(puede(undefined, permiso)).toBe(false)
  }
})
it('la página de inicio de cada rol es una que puede abrir', () => {
  expect(ROLES.map(homePath)).toEqual(['/inicio', '/inicio', '/inicio', '/mi-historia'])
})
```

  Si la matriz de §3 y el código no coinciden, detente y pregunta; no ajustes la prueba al código.
- [ ] Crea `src/app/routes.test.tsx`:

```tsx
import fuente from './routes.tsx?raw'

const RUTAS: [string, Role[]][] = [
  ['/inicio', ['ADMIN', 'ENFERMERIA', 'ALMACEN']],
  ['/mi-historia', ['ESTUDIANTE']],
  ...['/estudiantes', '/estudiantes/nuevo', '/estudiantes/:id', '/estudiantes/:id/editar', '/carne/:token', '/visitas']
    .map((r): [string, Role[]] => [r, ['ENFERMERIA']]),
  ['/donaciones', ['ENFERMERIA', 'ADMIN']],
  ['/requisiciones', ['ENFERMERIA', 'ALMACEN', 'ADMIN']],
  ...['/reportes', '/auditoria', '/usuarios'].map((r): [string, Role[]] => [r, ['ADMIN']]),
  ...['/catalogos/tipos-medicamento', '/catalogos/unidades-medida', '/inventario/articulos', '/inventario/movimientos']
    .map((r): [string, Role[]] => [r, ['ALMACEN']]),
]
const SIN_PERMISO_PROPIO = ['/login', '/', '/dashboard', '/inventario/medicamentos', '*']
const DENEGADAS = RUTAS.flatMap(([ruta, permitidos]) =>
  ROLES.filter((rol) => !permitidos.includes(rol)).map((rol) => [rol, ruta] as const),
)

it('toda ruta de routes.tsx está en esta tabla', () => {
  const declaradas = [...fuente.matchAll(/path="([^"]+)"/g)].map((m) => m[1])
  expect(declaradas.filter((r) => !SIN_PERMISO_PROPIO.includes(r)).sort()).toEqual(RUTAS.map(([r]) => r).sort())
})
it.each(DENEGADAS)('%s no abre %s y no se pide nada a la API', (rol, ruta) => {
  const api = simularApi({})
  renderConRol(<AppRoutes />, { rol, ruta: ruta.replace(':id', '7').replace(':token', 'token-de-prueba') })
  expect(screen.getByText('No tiene permiso para abrir esta página')).toBeInTheDocument()
  expect(api.peticiones).toEqual([])
})
it('sin sesión, una ruta protegida lleva a /login', () => {
  simularApi({})
  renderConRol(<AppRoutes />, { rol: null, ruta: '/estudiantes/7' })
  expect(ubicacion()).toBe('/login')
})
it('una dirección desconocida no lleva a otra página', () => {
  simularApi({})
  renderConRol(<AppRoutes />, { rol: 'ADMIN', ruta: '/no-existe' })
  expect(ubicacion()).toBe('/no-existe')
})
```

  La primera prueba obliga a quien añada una ruta (C03, C05, C11…) a declarar aquí sus roles. «No se pide nada a la API» es
  lo correcto hoy. El plan C08 hará que `RoleGuard` registre el intento con una petición:
  ese plan cambia esta aserción a propósito.
- [ ] Crea `src/app/layout/NavMain.test.tsx`: `renderConRol(<SidebarProvider><NavMain /></SidebarProvider>, { rol })` y
  comprueba `screen.queryAllByRole('link').map((e) => e.textContent)` y los nombres de `queryAllByRole('button')`:

| Rol | Enlaces, en orden | Botones |
|---|---|---|
| `ENFERMERIA` | Inicio, Estudiantes, Visitas, Campañas de donación, Requisiciones | — |
| `ALMACEN` | Inicio, Requisiciones | Inventario, Catálogos |
| `ADMIN` | Inicio, Campañas de donación, Requisiciones, Reportes, Usuarios, Bitácora de auditoría | — |
| `ESTUDIANTE` | — | — |

- [ ] `pnpm test src/app`: todo pasa.
- [ ] Rotura temporal: en `routes.tsx` quita el `RoleGuard` de `/estudiantes/:id` (deja `<HistoriaClinicaPage />`).
  `pnpm test src/app/routes.test.tsx` debe fallar para `ADMIN`, `ALMACEN` y `ESTUDIANTE`. Deshaz el cambio.

### Tarea 3: errores, token y formularios

- [ ] Crea `src/lib/api-client.test.ts`. Cada caso llama `apiClient` con `simularApi` y comprueba el rechazo:

```ts
it.each([
  ['sin conexión', 'SIN_CONEXION' as const, { status: 0, message: MENSAJES_ERROR.red }],
  ['500 con HTML', { status: 500, body: '<html></html>' }, { status: 500, message: MENSAJES_ERROR.servidor }],
  ['403 sin cuerpo', { status: 403 }, { status: 403, message: MENSAJES_ERROR.prohibido }],
  ['401 sin cuerpo', { status: 401 }, { status: 401, message: MENSAJES_ERROR.sesion }],
])('%s: mensaje en español que dice cómo seguir', async (_caso, respuesta, esperado) => {
  simularApi({ 'GET /insumos': respuesta })
  await expect(apiClient.get('/insumos')).rejects.toMatchObject(esperado)
})
it('conserva el mensaje y los errores de campo del servidor', async () => {
  const fieldErrors = [{ field: 'nombre', message: 'Escriba el nombre.', rejectedValue: '' }]
  simularApi({ 'POST /insumos': errorApi(400, 'Revise los datos.', { fieldErrors }) })
  await expect(apiClient.post('/insumos', {})).rejects.toMatchObject({ message: 'Revise los datos.', fieldErrors })
})
it.each([
  ['SIN_SESION', 'expirada'],
  ['TOKEN_CADUCADO', 'expirada'],
  ['SESION_MAXIMA_EXCEDIDA', 'expirada'],
  ['SESION_REVOCADA', 'revocada'],
  ['CUENTA_DESACTIVADA', 'revocada'],
])('401 %s: borra el token y avisa «%s»', async (codigo, motivo) => {
  setToken(crearToken({ venceEnMin: 30 }))
  const aviso = vi.fn()
  setUnauthorizedHandler(aviso)
  simularApi({ 'GET /insumos': errorApi(401, 'Mensaje del servidor.', { codigo }) })
  await expect(apiClient.get('/insumos')).rejects.toMatchObject({ status: 401 })
  expect(aviso).toHaveBeenCalledExactlyOnceWith(motivo, 'Mensaje del servidor.')
  expect(peekToken()).toBeNull()
})
```

  Añade: «403 no cierra la sesión» (el aviso no se llama y `peekToken()` sigue), «401 del login no avisa ni es de sesión»
  (`POST /auth/login` con 401 sin cuerpo → `MENSAJES_ERROR.credenciales`, aviso sin llamadas) y «envía el token»
  (`api.peticiones[0].autorizacion` es `Bearer <token>`).
- [ ] Crea `src/lib/form-errors.test.ts` con tres pruebas:
  - «5xx: nunca muestra el detalle técnico»: `getErrorMessage({ status: 500, message: 'NullPointerException', … })` es
    `MENSAJES_ERROR.servidor`.
  - «une el contexto y los errores de campo»: con 400, `message: 'Revise los datos.'`, un `fieldErrors` «Escriba el
    nombre.» y el contexto «No se pudo guardar», el texto exacto es
    `'No se pudo guardar: revise los datos: Escriba el nombre.'`.
  - «un campo que el formulario no tiene no se pierde»: `mapApiErrorToForm` con errores en `nombre` y `otro` y
    `campos = ['nombre']` llama a `setError` solo con `('nombre', { message: … })` y a `toast.error` (con
    `vi.spyOn(toast, 'error')`) con el mensaje de `otro`.
- [ ] Crea `src/lib/auth-token.test.ts`: `getToken()` devuelve un token vigente; con uno vencido (`venceEnMin: -1`)
  devuelve `null` y `peekToken()` queda en `null`; `getPerfil()` con `inactividadMinutos: -5` da `inactividadMinutos: null`.
- [ ] `pnpm test src/lib`: pasa. Rotura temporal: en `api-client.ts:112` cambia `status: 0` por `status: 500`; falla
  «sin conexión». Deshaz.

### Tarea 4: cierre por inactividad

- [ ] Crea `src/features/auth/hooks/useInactivityLogout.test.ts` con `renderHook`, reloj falso y un estado inicial igual al
  que deja el inicio de sesión:

```ts
const min = (n: number) => n * 60_000
const avanzar = (ms: number) => act(() => { vi.advanceTimersByTime(ms) })
const tecla = () => act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' })) })
function montar(venceEnMin = 60) {
  setToken(crearToken({ venceEnMin }))
  registrarActividad()
  registrarIntentoRenovacion()
  const onTimeout = vi.fn()
  const onRenovar = vi.fn(async () => { registrarIntentoRenovacion() })
  const { result } = renderHook(() => useInactivityLogout({ minutos: 15, onTimeout, onRenovar }))
  return { result, onTimeout, onRenovar }
}
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2027-01-11T14:00:00Z')) })
afterEach(() => { vi.useRealTimers() })

it('avisa 60 s antes y cierra una sola vez a los 15 minutos', () => {
  const { result, onTimeout } = montar()
  avanzar(min(14) - 1000)
  expect(result.current.aviso).toBe(false)
  avanzar(1000)
  expect(result.current).toMatchObject({ aviso: true, segundosRestantes: 60 })
  avanzar(min(2))
  expect(onTimeout).toHaveBeenCalledExactlyOnceWith('inactividad')
})
it('una tecla reinicia el plazo', () => {
  const { result, onTimeout } = montar()
  avanzar(min(10)); tecla(); avanzar(min(5))
  expect(result.current.aviso).toBe(false)
  expect(onTimeout).not.toHaveBeenCalled()
})
it('con el aviso abierto solo cuenta «Seguir trabajando»', () => {
  const { result, onTimeout } = montar()
  avanzar(min(14)); tecla(); avanzar(1000)
  expect(result.current.aviso).toBe(true)
  act(() => { result.current.seguirTrabajando() })
  expect(result.current.aviso).toBe(false)
  avanzar(min(1))
  expect(onTimeout).not.toHaveBeenCalled()
})
it('si el token vence antes, el motivo es «expirada»', () => {
  const { onTimeout } = montar(5)
  avanzar(min(5))
  expect(onTimeout).toHaveBeenCalledExactlyOnceWith('expirada')
})
it('renueva solo con actividad y pasada la quinta parte de la vida del token', () => {
  const { onRenovar } = montar(20)
  avanzar(min(3)); tecla()
  expect(onRenovar).not.toHaveBeenCalled()
  avanzar(min(1))
  expect(onRenovar).toHaveBeenCalledTimes(1)
})
it('sin actividad no renueva', () => {
  const { onRenovar } = montar(20)
  avanzar(min(10))
  expect(onRenovar).not.toHaveBeenCalled()
})
```

- [ ] `pnpm test src/features/auth/hooks`: pasa. Rotura temporal: en `useInactivityLogout.ts:125` quita `avisoRef.current ||`;
  falla «con el aviso abierto…». Deshaz.

### Tarea 5: fallo y vacío no son lo mismo

- [ ] Crea `src/features/estudiantes/components/HistoriaClinicaPage.test.tsx` (`patron: '/estudiantes/:id'`,
  `ruta: '/estudiantes/7'`):

```tsx
it('muestra los cuatro datos críticos, con el contacto principal primero', async () => {
  simularApi(rutasHistoria())
  abrir()
  for (const bloque of ['Tipo de sangre', 'Alergias', 'Condiciones preexistentes', 'Contactos de emergencia']) {
    expect(await screen.findByRole('region', { name: bloque })).toBeInTheDocument()
  }
  const contactos = within(screen.getByRole('region', { name: 'Contactos de emergencia' })).getAllByRole('listitem')
  expect(within(contactos[0]).getByText('Principal')).toBeInTheDocument()
})
it('si falla, no dice que no hay alergias y permite reintentar', async () => {
  const api = simularApi(rutasHistoria({ 'GET /estudiantes/7/datos-criticos': { status: 500 } }))
  const { usuario } = abrir()
  expect(await screen.findByText('No se pudo abrir la historia clínica')).toBeInTheDocument()
  expect(screen.queryByText('Sin alergias registradas.')).not.toBeInTheDocument()
  api.rutas['GET /estudiantes/7/datos-criticos'] = { body: DATOS_CRITICOS }
  await usuario.click(screen.getByRole('button', { name: 'Reintentar' }))
  expect(await screen.findByText('Penicilina')).toBeInTheDocument()
})
```

  Añade: «sin alergias, lo dice» (`alergias: []` → «Sin alergias registradas.») y «404: no existe» («No se encontró la
  historia clínica» y ningún botón «Reintentar»).
- [ ] Crea `src/features/inventario/components/ArticuloInventarioListPage.test.tsx` (rol `ALMACEN`): con `GET /insumos` 500
  aparece `/^No se pudieron cargar los artículos/` y no `/^No hay artículos de inventario/`; con `[]`, al revés.
- [ ] Crea `src/features/auth/components/LoginForm.test.tsx` (rol `null`): vacío → «Escriba su nombre de usuario.»,
  «Escriba su contraseña.» y ninguna petición; 401 con `errorApi(401, 'Usuario o contraseña incorrectos.')` → ese texto en
  `getByRole('alert')`; sin conexión → `MENSAJES_ERROR.red`; `getByLabelText(/^Contraseña/)` tiene `type="password"` y no hay
  ningún botón además de «Iniciar sesión» (B5).
- [ ] `pnpm test`: todo pasa. Rotura temporal: en `HistoriaClinicaPage.tsx:57` cambia la condición por `if (false)`; TypeScript
  se queja, pero Vitest no comprueba tipos: falla la prueba del 500. Deshaz.

### Tarea 6: documentación

- [ ] `CLAUDE.md`: en «Commands» añade `pnpm test` y `pnpm test:watch`, quita «There is no test runner configured in this
  repository yet.» y «There is no test runner.» de «Project state», y explica en tres líneas `simularApi`,
  `renderConRol` y `crearToken`.
- [ ] `LINEAMIENTOS_SOFTWARE.md` §10, tabla del cliente, fila «Pruebas»: estado «Parcial», con el número **real** de archivos
  y pruebas que imprime `pnpm test` y lo que falta (los flujos de C02 a C11). Repite el cambio en la copia del backend y
  comprueba con `diff` que las dos quedan idénticas.

## No hacer

- No corrijas defectos de pantallas (las secciones que muestran «vacío» al fallar son de C02): si una prueba los descubre,
  anótalos. No escribas una prueba que dé por bueno un defecto.
- Sin instantáneas (`toMatchSnapshot`), sin umbrales de cobertura, sin `any`, sin msw ni Playwright.
- No uses `toHaveTextContent`: la guía de migración de Vitest 5 anuncia otro comportamiento para un comparador con ese
  nombre. Usa `getByText`, `getByRole` o `textContent`.
- No cambies `permissions.ts`, `routes.tsx` ni ningún otro archivo de producción.

## Verificación final

1. `pnpm lint`, `pnpm test`, `pnpm build` → los tres terminan con código 0. Copia al informe la línea de totales de Vitest.
2. `git status --short` → solo los archivos de la sección «Archivos». Ninguna rotura temporal quedó en `src/`.
3. `grep -rl "que la prueba no declaró" dist/assets` tras el build → sin resultados: las pruebas no llegan al paquete.
4. `pnpm dev` y abre `/login` → la aplicación arranca igual que antes (cambió `vite.config.ts`).
