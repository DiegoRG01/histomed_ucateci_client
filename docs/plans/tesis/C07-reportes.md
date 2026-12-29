# C07 · Los dos reportes mensuales y el Inicio de administración

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea por
> tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en 00-indice.md.

**Objetivo:** que administración genere, por periodo, las visitas por mes y los medicamentos más administrados, y que
Inicio solo muestre lo que la tesis pide.
**Atiende:** RF-09 · alcance 8, E9, A8 · tarea de usabilidad «generar el reporte mensual» · §6 («paneles analíticos adicionales») ·
**Requiere:** C01, C02, B08 · **Va con:** B08

## Por qué

- `/reportes` es un marcador (`src/app/routes.tsx:122-129`; `proximamente` en `src/app/layout/nav-config.ts:94`): la tarea de
  administración de la prueba de usabilidad no se puede hacer.
- Inicio de administración muestra tipo de sangre y visitas por carrera (`DashboardPage.tsx:96-101`): son reportes que la tesis
  no pide y que los lineamientos dejan fuera del alcance.
- Inicio de enfermería pide `GET /estudiantes?size=1` solo para contar estudiantes (`dashboard-api.ts:29-33`): cada visita a
  Inicio deja en la bitácora una lectura de historias que nadie hizo.

> **Ejecutado el 27-dic-2026.** El código manda donde difiera de este plan: el botón «Generar reporte» no se desactiva, para no
> perder el foco; el formulario sigue la dirección con «Atrás»; si falla una actualización, los datos ya leídos siguen a la vista
> con su aviso; las dos tarjetas van en paralelo solo desde 1280 px. La verificación final se recorrió
> en Chromium con el servidor real y datos sintéticos. **No comprobado:** lector de pantalla y Safari.

## Diseño

- **Contrato:** `contratos.md` §7. El primer reporte recibe meses (`AAAA-MM`); el segundo, días (`AAAA-MM-DD`): se envía del
  primer día del mes inicial al último del mes final, para que los dos hablen del mismo periodo.
- **Dos `Select` de mes** con los últimos 24 (el máximo del servidor), no `<input type="month">`: no todos los navegadores
  traen su selector. El periodo generado va en la URL (`?desde=2026-08&hasta=2026-12`): no es un dato de salud.
- **Los meses son texto `AAAA-MM`.** No los conviertas con `new Date('2026-12-01')` ni `toISOString()`: pasan por UTC y en
  República Dominicana cambian de mes.
- **Gráfico y tabla son lo mismo:** «Visitas por mes» es una tabla (Mes, Visitas) con una barra por fila, oculta a los
  lectores de pantalla. La cifra siempre está escrita; la barra solo ayuda a comparar.
- **«Medicamentos más administrados» va sin barras:** una tableta y un mililitro no se comparan en la misma escala. La
  cantidad lleva su unidad.
- **Sin librería de gráficos** ni rojo: barra con `bg-primary`, como `VisitasPorCarreraChart.tsx:42-49`.
- Todo es agregado: ninguna pantalla enlaza a un estudiante.
- Usa `ErrorCarga`, que crea C02 (en el índice va antes, ola 2). Si `src/components/shared/ErrorCarga.tsx` no existe, detente y
  avisa: el orden de las olas no se siguió.

## Archivos

**Crear** en `src/features/reportes/`: `types.ts`, `query-keys.ts`, `periodo.ts`, `api/reportes-api.ts`,
`hooks/use-reportes.ts`, `components/ReportesPage.tsx`, `components/PeriodoForm.tsx`, `components/VisitasPorMesCard.tsx`,
`components/MedicamentosMasAdministradosCard.tsx`; en `src/features/dashboard/components/`, `ResumenReportesCard.tsx`.
**Crear pruebas:** `src/features/reportes/periodo.test.ts`, `src/features/reportes/components/ReportesPage.test.tsx`,
`src/features/dashboard/components/DashboardPage.test.tsx`.
**Modificar:** `src/app/routes.tsx`, `src/app/layout/nav-config.ts`, `src/features/dashboard/components/DashboardPage.tsx`,
`src/features/dashboard/api/dashboard-api.ts`, `src/features/dashboard/hooks/use-dashboard-queries.ts`,
`LINEAMIENTOS_SOFTWARE.md` §10, `CLAUDE.md`.
**Eliminar** (tarea 3): `GrupoSanguineoChart.tsx`, `VisitasPorCarreraChart.tsx` y `TotalEstudiantesKpi.tsx` de
`src/features/dashboard/components/`, y `src/features/dashboard/types.ts`.

## Tareas

### Tarea 1: Periodo y consultas

- [ ] **Prueba** `periodo.test.ts`:

```ts
it('incluye el mes actual y cruza el año sin saltarse meses', () => {
  const meses = ultimosMeses(24, new Date(2027, 0, 31, 23, 30)) // 31 de enero de 2027, 23:30
  expect(meses).toHaveLength(24)
  expect(meses.slice(0, 3)).toEqual(['2027-01', '2026-12', '2026-11'])
  expect(new Set(meses).size).toBe(24)
})
it('calcula el último día de cada mes', () => {
  expect(ultimoDia('2026-02')).toBe('2026-02-28')
  expect(ultimoDia('2028-02')).toBe('2028-02-29')
  expect(ultimoDia('2026-12')).toBe('2026-12-31')
})
it('escribe el mes en español y sin cambiarlo', () => {
  expect(etiquetaMes('2026-12')).toBe('Diciembre de 2026')
})
it('descarta un periodo de la URL invertido o fuera de la lista', () => {
  const meses = ['2026-12', '2026-11']
  expect(leerPeriodo(new URLSearchParams('desde=2026-12&hasta=2026-11'), meses)).toBeNull()
  expect(leerPeriodo(new URLSearchParams('desde=2020-01&hasta=2026-12'), meses)).toBeNull()
  expect(leerPeriodo(new URLSearchParams('desde=2026-11&hasta=2026-12'), meses)).toEqual({ desde: '2026-11', hasta: '2026-12' })
})
```

- [ ] `pnpm test src/features/reportes/periodo.test.ts` → falla: el módulo no existe.
- [ ] **Implementa** `periodo.ts`:

```ts
import { z } from 'zod/v4'

/*
 * Meses civiles como texto «AAAA-MM». Los objetos Date se crean con año, mes y día locales: convertir desde un texto
 * ISO pasaría por UTC y cambiaría de mes.
 */
export const MESES_DISPONIBLES = 24

export const periodoSchema = z
  .object({ desde: z.string(), hasta: z.string() })
  .refine((p) => p.desde <= p.hasta, {
    path: ['hasta'],
    message: 'El mes inicial debe ser anterior o igual al mes final.',
  })
export type Periodo = z.infer<typeof periodoSchema>

function mesDe(fecha: Date): string {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`
}

/** Del mes actual hacia atrás. */
export function ultimosMeses(cantidad: number, hoy: Date): string[] {
  return Array.from({ length: cantidad }, (_, i) => mesDe(new Date(hoy.getFullYear(), hoy.getMonth() - i, 1)))
}

export function primerDia(mes: string): string {
  return `${mes}-01`
}

export function ultimoDia(mes: string): string {
  const [anio, numero] = mes.split('-').map(Number)
  return `${mes}-${String(new Date(anio, numero, 0).getDate()).padStart(2, '0')}`
}

export function etiquetaMes(mes: string): string {
  const [anio, numero] = mes.split('-').map(Number)
  const texto = new Date(anio, numero - 1, 1).toLocaleDateString('es-DO', { month: 'long', year: 'numeric' })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Periodo de la URL, o null si falta, está invertido o no es de los meses que se pueden elegir. */
export function leerPeriodo(params: URLSearchParams, meses: string[]): Periodo | null {
  const desde = params.get('desde') ?? ''
  const hasta = params.get('hasta') ?? ''
  return meses.includes(desde) && meses.includes(hasta) && desde <= hasta ? { desde, hasta } : null
}
```

- [ ] `types.ts`: `VisitasPorMes = { mes: string; cantidad: number }` y `MedicamentoMasAdministrado = { medicamentoId: number;
  medicamentoNombre: string; administraciones: number; unidades: number; unidadMedida: string }`. `query-keys.ts`:
  `CLAVES_REPORTES` con `todos: ['reportes']`, `visitasPorMes(p)` y `medicamentos(p)`, que añaden nombre, `desde` y `hasta`.
  `reportes-api.ts`: `getVisitasPorMes(p)` (`params: p`) y `getMedicamentosMasAdministrados(p)` (`params: { desde:
  primerDia(p.desde), hasta: ultimoDia(p.hasta), limite: 10 }`). `use-reportes.ts`: `useVisitasPorMes(periodo: Periodo | null)`
  y `useMedicamentosMasAdministrados(periodo: Periodo | null)`, con `enabled: usePermiso('reportes') && periodo !== null`
  (patrón `useDistribucionGrupoSanguineo` de `use-dashboard-queries.ts`, que la tarea 3 borra).
- [ ] `pnpm test src/features/reportes && pnpm lint && pnpm build` → en verde.

### Tarea 2: Pantalla «Reportes mensuales»

- [ ] **Prueba** `ReportesPage.test.tsx`, rol ADMIN, con el reloj fijo para que la lista de meses no dependa del día:

```tsx
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 15) }) })
afterEach(() => { vi.useRealTimers() })

it('no pide nada hasta que se genera', () => {
  const api = simularApi({})
  renderConRol(<ReportesPage />, { rol: 'ADMIN', ruta: '/reportes' })
  expect(screen.getByText('Elija el periodo y pulse «Generar reporte».')).toBeVisible()
  expect(api.peticiones).toHaveLength(0)
})
it('genera los dos reportes con el mismo periodo', async () => {
  // «Mes inicial»: Noviembre de 2026; «Mes final»: el mes actual, elegido por defecto
  await usuario.click(screen.getByRole('button', { name: 'Generar reporte' }))
  expect(ubicacion()).toBe('/reportes?desde=2026-11&hasta=2026-12')
  const [visitas, medicamentos] = ['/reportes/visitas-por-mes', '/reportes/medicamentos-mas-administrados'].map((url) =>
    api.peticiones.find((p) => p.url === url),
  )
  expect(visitas?.params).toEqual({ desde: '2026-11', hasta: '2026-12' })
  expect(medicamentos?.params).toEqual({ desde: '2026-11-01', hasta: '2026-12-31', limite: 10 })
})
it('la tabla dice lo mismo que las barras, con los meses en cero', async () => {
  // [{ mes: '2026-11', cantidad: 0 }, { mes: '2026-12', cantidad: 8 }]
  expect(await screen.findByRole('row', { name: 'Noviembre de 2026 0' })).toBeVisible()
  expect(screen.getByRole('row', { name: 'Diciembre de 2026 8' })).toBeVisible()
  expect(screen.getByText('Total del periodo: 8 visitas')).toBeVisible()
})
```

  Además: `'un mes inicial posterior al final muestra el mensaje y no hace peticiones'`; `'las unidades llevan su unidad de
  medida'` («12 tableta»: el nombre llega tal como está en el catálogo); `'sin datos muestra el texto vacío de cada
  tarjeta'`; `'un 500 en un reporte ofrece «Reintentar» y no oculta el otro'`; `'generar otra vez el mismo periodo vuelve a
  consultar'`; `'abrir la dirección con un periodo muestra los reportes'`.
- [ ] `pnpm test src/features/reportes/components` → falla: no existe la página.
- [ ] **Implementa `PeriodoForm.tsx`** (`meses: string[]`, `inicial: Periodo`, `generando: boolean`, `onGenerar: (p: Periodo)
  => void`): react-hook-form con `periodoSchema`; dos `Select` («Mes inicial», «Mes final») como `MovimientoForm.tsx:105-126`,
  con `etiquetaMes(mes)` por opción; `ErrorCampo` bajo «Mes final»; botón «Generar reporte».
- [ ] **`ReportesPage.tsx`:** `const [meses] = useState(() => ultimosMeses(MESES_DISPONIBLES, new Date()))`; periodo con
  `leerPeriodo`; por defecto, el mes actual en los dos campos. Al generar: si el periodo es el mismo de la URL,
  `invalidateQueries({ queryKey: CLAVES_REPORTES.todos })`; si no, `setSearchParams(periodo)`. `PageHeader` «Reportes
  mensuales»; debajo del formulario, «Periodo: <mes>» o «Periodo: <mes> a <mes>» y las dos tarjetas en
  `lg:grid-cols-2`. Sin periodo, el texto que guía.
- [ ] **`VisitasPorMesCard.tsx`** (`periodo`), con el `Skeleton` de `VisitasPorCarreraChart.tsx:19-24` al cargar, `ErrorCarga`
  (C02) con «No se pudieron cargar las visitas por mes» si falla, y:

```tsx
const total = data.reduce((suma, fila) => suma + fila.cantidad, 0)
const maximo = Math.max(...data.map((fila) => fila.cantidad))
// total === 0 → «No hay visitas en este periodo. Elija otro periodo.»
<p className="font-medium">Total del periodo: {total} {total === 1 ? 'visita' : 'visitas'}</p>
<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Mes</TableHead>
      <TableHead className="text-right">Visitas</TableHead>
      <TableHead aria-hidden="true" className="w-1/2" />
    </TableRow>
  </TableHeader>
  <TableBody>
    {data.map((fila) => (
      <TableRow key={fila.mes}>
        <TableCell>{etiquetaMes(fila.mes)}</TableCell>
        <TableCell className="text-right tabular-nums">{fila.cantidad}</TableCell>
        <TableCell aria-hidden="true">
          <div className="h-2.5 rounded-r-sm bg-primary" style={{ width: `${(fila.cantidad / maximo) * 100}%` }} />
        </TableCell>
      </TableRow>
    ))}
  </TableBody>
</Table>
<p className="text-sm text-muted-foreground">No incluye visitas canceladas.</p>
```

- [ ] **`MedicamentosMasAdministradosCard.tsx`** (`periodo`): `DataTable` con Posición (1, 2, 3… en el orden del servidor: no
  reordenes), Medicamento, Unidades administradas (`{unidades} {unidadMedida}`) y Administraciones. Nota: «Hasta 10
  medicamentos, ordenados por unidades administradas. Las unidades de medida pueden ser distintas.» Vacío: «No se
  administraron medicamentos en este periodo.» Error: `ErrorCarga` con «No se pudieron cargar los medicamentos administrados».
- [ ] En `routes.tsx` sustituye el marcador de `/reportes` por `<ReportesPage />` (mismo `RoleGuard`) y quita `proximamente` de
  `nav-config.ts:94`.
- [ ] `pnpm test src/features/reportes src/app && pnpm lint && pnpm build` → en verde.

### Tarea 3: Inicio

- [ ] **Prueba** `DashboardPage.test.tsx`:

```tsx
it('administración ve las visitas de este mes y sus tres accesos', async () => {
  simularApi({ 'GET /reportes/visitas-por-mes': { body: [{ mes: '2026-12', cantidad: 8 }] } })
  renderConRol(<DashboardPage />, { rol: 'ADMIN', ruta: '/inicio' })
  expect(await screen.findByText('Visitas de este mes: 8')).toBeVisible()
  for (const [nombre, destino] of [
    ['Reportes mensuales', '/reportes'], ['Bitácora de auditoría', '/auditoria'], ['Gestionar usuarios', '/usuarios'],
  ]) {
    expect(screen.getByRole('link', { name: nombre })).toHaveAttribute('href', destino)
  }
})
it('enfermería abre Inicio sin consultar estudiantes', () => {
  const api = simularApi({})
  renderConRol(<DashboardPage />, { rol: 'ENFERMERIA', ruta: '/inicio' })
  expect(api.peticiones).toHaveLength(0)
})
```

  Además `'si falla el reporte, lo dice y no muestra un cero'` (500 → «Reintentar» y ningún «Visitas de este mes: 0»).
- [ ] `pnpm test src/features/dashboard` → falla: aparecen los gráficos anteriores y se pide `/estudiantes`.
- [ ] **Implementa `ResumenReportesCard.tsx`:** mes actual con `useState(() => ultimosMeses(1, new Date())[0])`,
  `useVisitasPorMes({ desde: mes, hasta: mes })`, texto «Visitas de este mes: N», enlace «Ver reportes» a `/reportes`, y carga
  y error como la tarjeta de la tarea 2.
- [ ] En `DashboardPage.tsx`, el bloque de `verReportes` (líneas 96-101) muestra `ResumenReportesCard`, y el de usuarios
  (103-109) pasa a un solo `AccesosRapidos` «Administración» («Consulte los reportes y la bitácora, y gestione las cuentas.»)
  cuyos accesos se arman con `usePermiso('reportes')`, `usePermiso('bitacora')` y `usePermiso('usuarios')`; sin ninguno, no se
  muestra. En el bloque de enfermería (59-74) quita `TotalEstudiantesKpi`; la búsqueda ocupa todo el ancho. Corrige el
  comentario de las líneas 40-47.
- [ ] Borra los cuatro archivos de «Eliminar» y, en `use-dashboard-queries.ts` y `dashboard-api.ts`,
  `useDistribucionGrupoSanguineo`, `useVisitasPorCarrera`, `useTotalEstudiantes` y sus tres funciones. Antes,
  `grep -rn "TotalEstudiantes\|GrupoSanguineoChart\|VisitasPorCarrera\|DistribucionGrupoSanguineo" src` no debe encontrar otros
  usos; si C02 dejó pruebas de esos archivos, bórralas y dilo en el informe. Si C09 ya quitó `useAlertasExistenciaMinima` y
  `getAlertasExistenciaMinima` (va antes en la ola 5), los dos archivos quedan vacíos: bórralos. Si no, consérvalos con esas dos
  funciones, que son de C09.
- [ ] `pnpm test && pnpm lint && pnpm build` → en verde.

### Tarea 4: Cierre

- [ ] §10 de `LINEAMIENTOS_SOFTWARE.md`, en los dos repositorios y con el mismo texto: «RF-09 Reportes» → Cumple; quita «gráficos
  extra en «Inicio» de administración» de «Fuera de alcance presente en el cliente».
- [ ] `CLAUDE.md`: `/reportes` deja de ser un marcador.

## No hacer

- Ningún otro reporte (carrera, tipo de sangre, motivos, consumo) ni panel, aunque el backend tenga sus endpoints. No toques
  el backend.
- No añadas exportación ni impresión especial: no las pide RF-09.
- No sumes unidades de medicamentos distintos ni calcules totales que el servidor no entrega, salvo el total de visitas.
- No presentes `0` cuando la consulta falló.

## Verificación final

- [ ] `pnpm lint && pnpm test && pnpm build` en verde; anota la salida.
- [ ] Manual, con B08 en marcha y datos sintéticos, como administración: Inicio → «Visitas de este mes: N» → «Ver reportes» →
  elegir «Mes inicial» dos meses atrás → «Generar reporte» → tres filas de meses, también los que están en cero, y la tabla de
  medicamentos con su unidad. El total coincide con las visitas no canceladas sembradas en esos meses.
- [ ] Recargar la página: se conserva el periodo. Elegir un mes inicial posterior al final: mensaje junto al campo, sin petición.
- [ ] Con la API detenida, «Generar reporte»: cada tarjeta dice que no se pudo cargar y ofrece «Reintentar»; ninguna dice que no
  hay visitas.
- [ ] Entrar como enfermería a Inicio y, después, como administración, abrir la bitácora de ese momento (por la API si C08 no
  está): no hay ninguna lectura nueva de `/estudiantes` por abrir Inicio.
- [ ] Hacer todo el recorrido con teclado y con el menú de meses abierto a 1366 × 768.
