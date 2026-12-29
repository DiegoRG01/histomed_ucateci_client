# C12 · Servir el cliente en la red local, sin pantallas vacías

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea por
> tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en 00-indice.md.

**Objetivo:** que desde cualquier equipo de la red local se inicie sesión y se use el cliente compilado, y que ningún menú lleve a
una pantalla sin construir.
**Atiende:** D-14 · RNF-01, RNF-03 · D3, C4 · condición previa de los criterios 1 a 8
**Requiere:** C07 a C10, y C11 si no se recortó · **Va con:** B10

## Por qué

- **Nadie podría iniciar sesión desde otro equipo.** `src/lib/auth-token.ts:18` marca la cookie con `secure: import.meta.env.PROD`. Una
  compilación de producción abierta en `http://<IP>:5173` pide guardar una cookie `Secure` por http, el navegador la descarta y
  `getToken()` (32-41) devuelve `null`. En `localhost` no se nota: Chrome y Firefox lo tratan como seguro.
- `src/lib/api-client.ts:31` fija la API en `http://localhost:8080/api/v1`: desde otro equipo apunta a ese mismo equipo.
- `vite.config.ts` no reenvía `/api`, y `vite preview` usa otro puerto (4173) del que espera el backend.
- Sin `timeout` (`api-client.ts:33`), un servidor colgado deja la pantalla cargando sin decir nada.
- `.gitignore` no excluye `.env` (solo `*.local`): un `.env` propio podría acabar versionado por descuido.
- Las funciones no entregadas cuentan como casos no superados y un menú con marcadores resta en D3 y C4.

> **Ejecutado el 28-dic-2026.** El código manda donde difiera de este plan: una petición que agota los 15 s no se repite; si estaba
> guardando, el mensaje pide comprobarlo antes de repetir y la lista se vuelve a leer tres veces, porque un servidor que se recupera
> puede contestar la lectura antes de terminar de guardar. Una visita abierta no se relee sola, para no perder el texto escrito. Mientras
> se releen, las listas vacías de la historia clínica, la visita y los movimientos dicen «Comprobando…». La lista de direcciones del
> backend (`APP_CORS_ALLOWED_ORIGINS`) no interviene al entrar por el puerto 5173: no puede causar un 403. Se recorrió con
> el backend real en `http://localhost:5173`, también con el servidor colgado y detenido. Por la IP se comprobó la API y que la
> página carga. **Falta:** iniciar sesión en un navegador desde un segundo equipo, sin internet, y el cortafuegos de macOS.

## Diseño

- **Un solo origen (D-14).** Los equipos abren `http://<IP>:5173`; Vite sirve `dist/` y reenvía `/api` al backend, que solo escucha en el
  servidor (B10). Sin nginx y sin servir el cliente desde Spring. `vite preview` no está pensado para internet; aquí atiende a unos pocos
  equipos durante la evaluación.
- **`changeOrigin: false`, escrito en forma de objeto.** La forma corta de Vite (`'/api': 'http://…'`) lo activa: el backend vería otro
  `Host` y trataría cada petición como de otro origen.
- **`secure` según la página, no según la compilación:** `true` solo si se abrió por https. Con un certificado, vuelve a activarse solo.
- **Riesgo aceptado, y por qué.** Por http, quien pueda escuchar el tráfico de esa red puede leer contraseñas, tokens y datos. Es aceptable
  **solo** porque la red es local, los datos son sintéticos, las cuentas son de la evaluación y todo se borra después. Con datos reales no lo
  sería: haría falta https. Dilo así en el README; no lo suavices.
- **Las variables se fijan al compilar.** El modo `evaluacion` usa `.env.evaluacion`, que manda sobre un `.env` de desarrollo olvidado en el
  servidor. Ese archivo se versiona y **no lleva secretos** (el del backend, con el mismo nombre, sí los lleva y no se versiona).
- **Puerto 5173 fijo** (`strictPort`): si está ocupado, falla con un mensaje en lugar de cambiar de puerto sin avisar. B10 lo cita.
- **Las pantallas las hicieron C05, C07, C08, C10 y C11.** Este plan solo quita el mecanismo de «Próximamente».

## Archivos

**Crear:** `.env.evaluacion`.
**Modificar:** `src/lib/auth-token.ts`, `src/lib/api-client.ts`, `vite.config.ts`, `package.json`, `.gitignore`, `.env.example`, `README.md`,
`src/features/bitacora/api/bitacora-api.ts` (C08, solo si se hizo su tarea 5), `src/app/routes.tsx`, `src/app/layout/nav-config.ts`, `src/app/layout/NavMain.tsx`;
pruebas `src/lib/auth-token.test.ts`, `src/lib/api-client.test.ts`, `src/app/routes.test.tsx` y `src/app/layout/NavMain.test.tsx` (C01),
`src/test/textos.test.ts` (C02); `LINEAMIENTOS_SOFTWARE.md` §10; `CLAUDE.md`.
**Eliminar:** `src/components/PlaceholderPage.tsx`.

## Tareas

### Tarea 0: Detente y pregunta

- [ ] Si `tesis/evaluacion/GUIA_EVALUACION.md` del backend (B10) ya tiene las respuestas, úsalas. Si no, pregunta:
  1. **¿Se entrará por http o por https?** Con http, sigue el plan tal cual. Con https, pregunta además quién entrega el certificado y cómo
     confiarán en él los equipos; no generes uno por tu cuenta (los navegadores avisarían en cada equipo).
  2. **¿Se entrará por la IP o por un nombre de equipo?** Vite acepta cualquier IP; un nombre hay que declararlo (tarea 2).
  3. **¿Se construyó C11 o se recortó?** Decide la rama de la tarea 3.

### Tarea 1: iniciar sesión por http y encontrar la API

- [ ] **Prueba.** En `src/lib/auth-token.test.ts`:

```ts
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})
it.each([['http:', false], ['https:', true]])('abierta por %s, «secure» es %s', (protocolo, secure) => {
  expect(opcionesCookie(protocolo)).toEqual({ path: '/', sameSite: 'strict', secure })
})
it('una compilación de producción servida por http guarda la sesión', async () => {
  // jsdom abre la prueba en http://localhost
  vi.stubEnv('PROD', true)
  vi.resetModules()
  const { default: Cookies } = await import('js-cookie')
  const guardar = vi.spyOn(Cookies, 'set')
  const { setToken } = await import('./auth-token')
  setToken(crearToken({ venceEnMin: 15 }))
  expect(guardar.mock.calls[0]?.[2]).toMatchObject({ secure: false })
})
```

  En `src/lib/api-client.test.ts`:

```ts
it('sin configurar, usa la API de la misma dirección', async () => {
  vi.stubEnv('VITE_API_BASE_URL', '')
  vi.resetModules()
  const { apiClient: nuevo } = await import('./api-client')
  expect(nuevo.defaults.baseURL).toBe('/api/v1')
  vi.unstubAllEnvs()
})
it('si el servidor no responde a tiempo, lo dice', async () => {
  simularApi({
    'GET /insumos': () => {
      throw new AxiosError('timeout of 15000ms exceeded', AxiosError.ECONNABORTED)
    },
  })
  await expect(apiClient.get('/insumos')).rejects.toMatchObject({ status: 0, message: MENSAJES_ERROR.red })
  expect(apiClient.defaults.timeout).toBe(15_000)
})
```

- [ ] `pnpm test src/lib` → fallan: `opcionesCookie` no existe, la cookie sale con `secure: true`, la base es `localhost:8080` y no hay
  tiempo máximo.
- [ ] **Implementa** en `auth-token.ts`, en lugar de `COOKIE_OPTIONS` (7-19):

```ts
/**
 * Cookies de sesión (CA-03, B6): sin `expires`, así que el navegador las borra al cerrarse. El `exp` del token sigue siendo
 * el límite duro (getToken lo comprueba). El `path` explícito garantiza que el cierre de sesión borre la misma cookie.
 *
 * `secure` depende de cómo se abrió la página, no de la compilación: en la evaluación se sirve por http en la red local
 * (D-14) y el navegador descarta una cookie `Secure` que llega por http. Por http, el token y las contraseñas viajan sin
 * cifrar: solo es aceptable en esa red, con datos sintéticos y cuentas de evaluación. Con datos reales hace falta https.
 *
 * El token sigue siendo legible desde JavaScript; pasar a una cookie HttpOnly requiere cambios en el backend.
 */
export function opcionesCookie(protocolo: string = window.location.protocol): Cookies.CookieAttributes {
  return { path: '/', sameSite: 'strict', secure: protocolo === 'https:' }
}
```

  `setToken` y `setPerfil` pasan `opcionesCookie()`.
- [ ] `api-client.ts:31-33`:

```ts
/** La API está en la misma dirección que el cliente: Vite reenvía /api (vite.config.ts, D-14). */
const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1'
/** Sin respuesta en este tiempo, el error llega como status 0 y la pantalla lo dice (RNF-08). */
const TIEMPO_MAXIMO_MS = 15_000

export const apiClient = axios.create({ baseURL, timeout: TIEMPO_MAXIMO_MS })
```

  Si C08 hizo su tarea 5 (exportar en CSV), añade `timeout: 120_000` a `exportarBitacora` (`bitacora-api.ts`): puede traer 50 000
  filas. Si se recortó, omite este paso y no crees la función.
- [ ] `pnpm test && pnpm lint && pnpm build` → en verde. Si otra prueba esperaba la dirección anterior, corrígela.

### Tarea 2: un comando que compila y sirve

- [ ] `vite.config.ts`: conserva `plugins`, `resolve` y el bloque `test` de C01, y añade:

```ts
/**
 * Un solo origen (D-14): los equipos abren el puerto 5173 y Vite reenvía /api al backend, que solo escucha en el servidor.
 * `changeOrigin: false` conserva el Host del navegador; así el backend no trata la petición como de otro origen.
 */
const proxy = { '/api': { target: process.env.HISTOMED_API ?? 'http://127.0.0.1:8080', changeOrigin: false } }
/** Solo si se entra por un nombre de equipo: Vite rechaza los nombres que no conoce. Las IP se aceptan siempre. */
const allowedHosts = process.env.HISTOMED_HOST ? [process.env.HISTOMED_HOST] : []
```

```ts
  server: { port: 5173, strictPort: true, proxy, allowedHosts },
  preview: { host: '0.0.0.0', port: 5173, strictPort: true, proxy, allowedHosts },
```

  Solo si la respuesta fue https: `preview.https` con `cert` y `key` leídos con `readFileSync` de las rutas `HISTOMED_CERT` y `HISTOMED_KEY`. El
  certificado y su clave nunca entran en el repositorio.
- [ ] `package.json`, después de `preview`: `"evaluacion": "tsc -b && vite build --mode evaluacion && vite preview"`.
- [ ] `.env.evaluacion`:

```dotenv
# Compilación para la evaluación en la red local (pnpm evaluacion). Se versiona: NO escribas aquí ningún secreto.
VITE_API_BASE_URL=/api/v1
VITE_INACTIVITY_MINUTES=15
# Medición de los tiempos de consulta (plan C03).
VITE_CRONOMETRAJE=true
```

  `.env.example`: `VITE_API_BASE_URL=/api/v1`, con un comentario: `pnpm dev` también reenvía `/api` al backend; solo hace falta una dirección
  completa si la API está en otro equipo.
- [ ] `.gitignore`: añade la línea `.env` debajo de `*.local`. Escríbela exacta, sin comodín: `.env*` ignoraría también `.env.evaluacion`, que se
  versiona. Comprueba: `git check-ignore .env` imprime `.env`; `git check-ignore --no-index .env.example .env.evaluacion` no imprime nada.
- [ ] Comprueba, con el backend de desarrollo en marcha, `pnpm evaluacion` en una terminal y en otra:

| Comando | Resultado esperado |
|---|---|
| `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:5173/api/v1/ping` | `200`: el reenvío funciona |
| `curl -s -o /dev/null -w '%{http_code}' http://<IP del equipo>:5173/estudiantes/1` | `200`: recargar una página interna no falla |
| `grep -rl -e "localhost:8080" -e "127.0.0.1" dist` | Nada: ninguna dirección fija en la compilación |
| `pnpm preview` con el 5173 ocupado | Termina con «Port 5173 is already in use» |

  Detén solo los procesos que arrancaste.
- [ ] `grep -rnE "crypto\.randomUUID|navigator\.clipboard|serviceWorker" src` → nada: esas API no existen en una página http que no sea
  `localhost`. Si un plan anterior añadió alguna, sustitúyela y dilo en el informe.

### Tarea 3: ninguna pantalla vacía

- [ ] **Prueba.** En `REGLAS` de `src/test/textos.test.ts`: `['pantalla sin construir', /PlaceholderPage|pr[oó]ximamente|en construcci[oó]n/i]`.
  En `src/app/routes.test.tsx`:

```ts
it('cada entrada del menú abre una ruta con el mismo permiso', () => {
  const entradas = navSections.flatMap((s) => s.items).flatMap((i) => i.children ?? [i])
  expect(entradas.length).toBeGreaterThan(8)
  for (const { label, path, permiso } of entradas) {
    expect(fuente, label).toMatch(new RegExp(`path="${path}"\\s+element=\\{\\s*<RoleGuard permiso="${permiso}">`))
  }
})
it('ningún rol se queda sin menú', () => {
  for (const rol of ROLES) {
    expect(navSections.flatMap((s) => s.items).some((i) => i.permiso && puede(rol, i.permiso)), rol).toBe(true)
  }
})
```

- [ ] `pnpm test src/test src/app` → falla «pantalla sin construir» y enumera los archivos.
- [ ] **Si C11 está hecho** (caso normal): borra `src/components/PlaceholderPage.tsx`; en `routes.tsx`, su importación y la constante `PROXIMAMENTE`
  si siguen ahí; en `nav-config.ts`, `proximamente` de `NavChildItem` y `NavItem` y las frases del comentario (16-21) que lo explican; en
  `NavMain.tsx`, la constante (34), el `className` y el `tooltip` condicionales (74-75: queda `tooltip={item.label}`), los dos dibujos de la
  etiqueta (82-86 y 134-138) y la importación de `SidebarMenuBadge` si queda sin uso.
- [ ] **Solo si C11 se recortó:** antes de lo anterior, quita de `nav-config.ts` «Campañas de donación» y «Requisiciones» (y sus iconos `Heart` y
  `ClipboardList`), sus dos rutas de `routes.tsx`, y esas filas de `RUTAS`, `INTENTO` y `NavMain.test.tsx`. Escribir la dirección a mano muestra
  «página no encontrada». **Conserva** sus claves en `permissions.ts` y en `sondas-denegacion.ts`: reflejan la §3, que no cambia.
- [ ] `pnpm test && pnpm lint && pnpm build` → en verde. Si otra pantalla sigue usando el marcador, detente: falta un plan de «Requiere».

### Tarea 4: guía y documentación

- [ ] `README.md`: sustituye la plantilla de Vite. Secciones, en español y con comandos completos:
  1. **Qué es** (una frase) y enlaces a `LINEAMIENTOS_SOFTWARE.md`, `CLAUDE.md` y `docs/plans/tesis/00-indice.md`.
  2. **Desarrollo:** Node 22.12 o posterior y la versión de pnpm de `package.json`; `pnpm install`, `pnpm dev`, `pnpm test`, `pnpm lint`, `pnpm build`; el
     backend en el puerto 8080.
  3. **Servidor de evaluación:** «La guía completa, con la base de datos y el backend, está en el repositorio del backend:
     `tesis/evaluacion/GUIA_EVALUACION.md`. Aquí solo está la parte del cliente.» Con internet, antes: `pnpm install --frozen-lockfile`. El día de la
     evaluación, con el backend ya arrancado: `pnpm evaluacion`; los equipos abren `http://<IP del servidor>:5173`. El cortafuegos del servidor solo
     debe permitir el puerto 5173. Tras cambiar el código o una variable `VITE_…` hay que volver a ejecutar el comando.
  4. **Variables:** tabla con `VITE_API_BASE_URL`, `VITE_INACTIVITY_MINUTES` y `VITE_CRONOMETRAJE` (al compilar), y `HISTOMED_API` y `HISTOMED_HOST` (al
     arrancar), con su valor por defecto.
  5. **Seguridad por http:** el párrafo «Riesgo aceptado, y por qué» del diseño, completo.
  6. **Problemas frecuentes:** «Port 5173 is already in use» (otro proceso usa el puerto) · «Blocked request. This host is not allowed» (se entró por
     nombre: usar la IP o `HISTOMED_HOST`) · «Ocurrió un error en el servidor» en todas las pantallas (el backend no está arrancado) · 403 al
     iniciar sesión (`APP_CORS_ALLOWED_ORIGINS` del backend no es la dirección que se escribe en el navegador).
- [ ] `CLAUDE.md`: «Project state» sin «Still placeholders»; en «Session», `secure` depende del protocolo de la página; la URL de la API es `/api/v1` por
  defecto y la reenvía Vite; «Commands» gana `pnpm evaluacion`.
- [ ] §10 de `LINEAMIENTOS_SOFTWARE.md` (misma edición en los dos repositorios), tabla del **cliente**: en «Menú por rol (D3)» quita la frase de la marca
  «Próximamente» y lo que ya no falte, pásala a «Cumple» si ningún rol conserva entradas sin pantalla, y añade la fila «Despliegue en la red local (RNF-03, D-14)». Ponla en «Cumple» solo si hiciste el recorrido desde un segundo equipo; si
  no, «Parcial» y di qué falta comprobar.
- [ ] Abre `GUIA_EVALUACION.md` del backend: si cita otro comando u otro puerto, **no la cambies**; anótalo en el informe para B10.

## No hacer

- No quites `sameSite: 'strict'` ni el vencimiento del token, y no guardes el token en `localStorage`.
- No escribas `secure: false` fijo: por https debe volver a ser `true`.
- No añadas nginx, Docker ni certificados al cliente. No abras el 8080 a la red ni cambies la seguridad del backend.
- No escribas la IP del servidor, contraseñas ni nombres de personas en archivos versionados.
- No sirvas `pnpm dev` en la evaluación: el modo de desarrollo altera los tiempos que se miden (C03).

## Verificación final

- [ ] `pnpm lint && pnpm test && pnpm build` en verde; anota la salida.
- [ ] Manual, con B10 en marcha, `pnpm evaluacion` y datos sintéticos. **Desde un segundo equipo de la red** (en `localhost` el defecto de la cookie no se
  ve); si no tienes otro equipo, detente y pide al usuario que lo haga:

| Paso | Resultado esperado |
|---|---|
| Abrir `http://<IP>:5173` e iniciar sesión con cada uno de los cuatro roles | Cada uno llega a su inicio |
| Recargar, y escribir a mano la dirección de una página interna | La sesión sigue y la página se abre |
| En las herramientas del navegador, ver la cookie `histomed_token` | Existe, `SameSite=Strict`, sin `Secure` |
| Recorrer todas las entradas del menú de cada rol | Todas abren una pantalla que funciona; ninguna dice «Próximamente» |
| Dos equipos a la vez, con cuentas distintas | Ninguno expulsa al otro |
| Abrir `http://<IP>:8080/api/v1/ping` | No responde |
| Quitar el internet al servidor y a los equipos, sin cortar la red local, y repetir el inicio de sesión | Todo carga: no se pide nada fuera |
| Detener el backend y abrir una lista | «Ocurrió un error en el servidor…» con «Reintentar»; nunca «no hay datos» |
| Cerrar el navegador y volver a abrirlo | Pide iniciar sesión |
