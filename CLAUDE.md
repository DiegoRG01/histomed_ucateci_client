# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Lee primero: lineamientos de la tesis

Este cliente es el software de la tesis «Sistema de información de historias clínicas y dispensario médico para
estudiantes de la Universidad Católica del Cibao, 2026-2027». **Antes de cualquier tarea, lee
[`LINEAMIENTOS_SOFTWARE.md`](LINEAMIENTOS_SOFTWARE.md)**: define el alcance, los roles, los criterios de aceptación,
la lista de cotejo del Panel B y el estado del código frente a la tesis. Prevalece sobre este archivo y sobre todo
lo que hay en `docs/`.

- La tesis es el contrato. No amplíes ni recortes el alcance; si algo no está en los lineamientos, pregunta.
- Hay cuatro roles: enfermería, almacén, administración y **estudiante**. Una cuenta tiene uno o varios (D-17) y puede
  hacer lo que permita cualquiera de ellos. El estudiante consulta
  su propia historia y solo puede cambiar sus contactos de emergencia, en `/mi-historia`. No existe el rol
  `CONSULTA` ni la idea de que los estudiantes no inician sesión (diseño anterior).
- Usa en la interfaz el glosario de la sección 12 de los lineamientos (por ejemplo, «Historia clínica» y no
  «Ficha médica»), el trato de **usted** en todos los textos y mensajes de error que digan qué pasó y cómo
  corregirlo.
- Solo datos sintéticos.
- Cita en cada plan o tarea el requisito (`RF-nn`, `RNF-nn`) o la decisión (`D-nn`) de los lineamientos que atiende.

## Project state

Vite + React 19 + TypeScript client. It started from an **earlier design that predates the thesis** and has been adapted to `LINEAMIENTOS_SOFTWARE.md` (batches 0–13 of the adaptation plan, merged into `dev`). What is still missing, and in which order to build it, is in `docs/plans/tesis/00-indice.md`. In place: login and session handling, the role-based home page («Inicio»), student search by name or matrícula from every nursing screen (header, «Inicio» and the student list), the student list, visits (`/visitas` list by status, `/visitas/nueva?estudiante=<id>` to register, `/visitas/:id` to attend, administer medications, finish or cancel) and the «Historia clínica» (critical data first, allergies and pre-existing conditions picked from catalogs, editable emergency contacts, previous visits and administered medications), the QR card route `/carne/:token` (nursing only), the student portal `/mi-historia` (own critical data and visits, read-only; own emergency contacts, editable), the two monthly reports for administration (`/reportes?desde=AAAA-MM&hasta=AAAA-MM`; aggregated, no chart library), the audit log for administration (`/auditoria`: filters and page in the URL, read-only, CSV export), inventory without lots («Artículos de inventario», with the active ingredients of each medication and their classification, «Entradas y salidas», minimum-stock alerts that warehouse marks as attended from «Inicio» or `/inventario/alertas`), inventory catalogs and user management. Added value outside the thesis scope (D-15): requisitions (`/requisiciones`) and donation campaigns (`/donaciones`), each one a page with the status filter and the page in the URL and the detail in a dialog. Campaigns are not for real use until nursing validates which blood types are compatible: never remove `AvisoUsoReal`. Every menu entry opens a working screen; there is no placeholder mechanism. There is no test runner. **See `LINEAMIENTOS_SOFTWARE.md` §10 for the current gap analysis.** Build-time variables are `VITE_API_BASE_URL`, `VITE_INACTIVITY_MINUTES` and `VITE_CRONOMETRAJE` (see `.env.example`; the evaluation uses `.env.evaluacion`, versioned and without secrets).

## Roles, routes and session

- **Permissions module:** `src/app/permissions.ts` (`PERMISOS`, `puede()`, `homePath()`) is the client copy of the §3 role matrix; the backend applies the same matrix (`Permisos.java`) and logs every denial, so hiding something in the client is not access control. Every route in `src/app/routes.tsx` is wrapped in `RoleGuard` with a `PERMISOS` key, the menu (`src/app/layout/nav-config.ts`) is filtered with `puede()`, and components check permissions with `usePermiso`. `puede()` takes the list of roles: the permissions of an account are the union of those of its roles. A new screen or action gets a `PERMISOS` key first. Do not call an endpoint that none of the roles of the account can use: each 403 becomes an audit row. The only exception is `RoleGuard`: when a person opens a forbidden route it sends one GET (`src/app/sondas-denegacion.ts`) so that the server denies and logs that attempt (CP-03, CP-05). A new `PERMISOS` key must decide its GET there (or `null`).
- **Roles:** `ADMIN`, `ENFERMERIA`, `ALMACEN`, `ESTUDIANTE` (`src/types/role.ts`), one or more per user, all active at once (RF-07, D-17); `user.roles` is always in that order. Administration by itself has no access to clinical records (D-05); an account that is also `ENFERMERIA` does. An account whose only role is `ESTUDIANTE` lands on `/mi-historia` and must never call a staff endpoint: everything it needs is under `/mi-historia…`, which takes no student id; with any staff role too, it lands on `/inicio` and finds «Mi historia clínica» at the end of the menu. An account without a valid role goes to `SinRolValido` (no redirect loop). Check `user.roles.length`, never `!user.roles` or `user?.roles ?`: an empty list is truthy and the compiler does not warn.
- **Session (RNF-06, D-06):** the token lives in a session-scoped cookie (`src/lib/auth-token.ts`); `Secure` depends on the page protocol, not on the build, because the evaluation runs over http (D-14) and the browser would drop it. The inactivity window comes from the server (`inactividadMinutos` of the login response; `VITE_INACTIVITY_MINUTES` and 15 min are only fallbacks). `useInactivityLogout` shows `InactivityWarningDialog` before closing; user activity renews the token with `POST /auth/renovar` (throttled, never from refetches); logout calls `POST /auth/logout`, clears the React Query cache and records the reason shown on the login page (`src/lib/sesion.ts`). Two people may share a tab, one after the other: `api-client` drops any response to a request sent by a previous account (so a late 401 never closes the new session), and a download or notice started before the change checks `recordarCuenta()`. After login only `/carne/:token` is restored (`src/lib/retorno-login.ts`), and one left open by an ended session only for that same account (`ultimaCuenta`), if it did not log out by hand and its roles can still see it.
- **API paths (real backend contracts):** the base is `/api/v1`, on the same origin as the client, and Vite forwards it to the backend (`vite.config.ts`, `changeOrigin: false`; `HISTOMED_HOST` allows a host name). `/estudiantes/{id}/datos-criticos`, `/condiciones-preexistentes`, `/estudiantes/{id}/condiciones-preexistentes`, `/contactos` + `/estudiantes/{id}/contactos` (two-call flow), `/insumos`, `/insumos/alertas-existencia-minima` (open ones; `?estado=RESUELTA` for the resolved; `/{id}/atender`), `/insumos/{id}/existencia-minima`, `/movimientos`, `/medicamentos` (+ `/medicamentos/{id}/clasificacion`), `/principios-activos`, `/tipos-medicamento`, `/visitas` (GET list without clinical data, POST), `/visitas/{id}` (+ `/atender`, `/finalizar`, `/cancelar`, `/administraciones` GET and POST), `/estudiantes/{id}/visitas`, `/estudiantes/{id}/administraciones`, `/mi-historia` (+ `/visitas`, `/contactos`, `/contactos/{id}`; student only), `/reportes/visitas-por-mes` (months, `AAAA-MM`), `/reportes/medicamentos-mas-administrados` (days, `AAAA-MM-DD`), `/auditoria` (+ `/exportacion`, a CSV read as a blob), `/ordenes-requisicion` (+ `/articulos`, `/{id}/aprobar|rechazar|recibir`; receiving never changes the balance), `/campanias-donacion` (+ `/{id}`, only nursing asks for it; `/{id}/aprobar|rechazar|cerrar|cancelar`; a rejected one stays `CANCELADA` with `motivoRechazo`), `/usuarios` (+ `/desactivar`, `/activar`, `/estudiantes-vinculables`), `/auth/login|me|renovar|logout`. There are **no lots or expiry dates** anywhere (exclusion f), and no `/movimientos-inventario` or `/lotes-inventario`. «Grupo terapéutico» is the on-screen name of `tipos-medicamento` (route, endpoint and type names keep the old one). Creating an active ingredient requires at least one group or `sinGrupoTerapeutico: true`, and it cannot be edited afterwards. In `…/clasificacion`, omit `tiposMedicamentoIds` to keep the medication's groups.
- **Clinical reads and the network:** clinical reads use `POLITICA_LECTURA_CLINICA` (no refetch on focus or reconnect, `networkMode: 'always'`): every read is an audit row, and offline they fail and say so instead of pausing with old data. `networkMode: 'always'` is also the default for every query and mutation (`AppProviders`): the server may run on this same computer (D-14), and nothing must be queued and sent later. Do not prefetch `datos-criticos`.
- **Clinical alerts (RF-06, D-03):** an action that may answer 409 `ALERTA_CLINICA` (`POST /visitas`, `POST /visitas/{id}/administraciones`) goes through `useEnvioConAlertas` with `AlertaClinicaDialog` (`src/features/visitas`); do not write another dialog or compare message texts. The first request never carries a confirmation, only the alerts that were shown are confirmed, and only the dialog's two buttons close it: Escape, outside clicks, repeated keys and any Enter or Space in the first half second do nothing. An uncertain result (status 0 or 5xx) asks to check before repeating. Notices shown after leaving the page never copy the server message or name the student or the medication.
- **Minimum-stock alerts (RF-05):** the server opens and resolves them; the client only marks them as attended and never recomputes the rule. `ListaAlertasAbiertas` (`src/features/inventario/components`) is the only list of open alerts and refreshes every 60 s while the tab is visible.
- **Light theme only:** `globals.css` turns the `dark:` variant off unless a `.dark` class exists. Without it, an operating system in dark mode would fade the red of the alerts.
- **Student search:** `BuscadorEstudiante` (`src/features/estudiantes/components`) is the only student search field; `AppLayout` shows it in the header, except on the paths in `RUTAS_CON_BUSCADOR`, which have their own. Enter without a marked option opens only an exact matrícula or a single match, never a doubtful one. When a search fails, Tab goes from the field to «Reintentar» and on to the next control. Keyboard behaviour for any field with a result list comes from `useListaConTeclado` (`src/hooks`). Pages under `/estudiantes/:id` and `/visitas/:id` can change id without unmounting: key any local state by the id.
- **Timing (LINEAMIENTOS §7.1):** `src/lib/cronometraje.ts` measures from the first character typed to the painted critical data. It is off unless the build has `VITE_CRONOMETRAJE=true`, which also adds `/cronometraje` (nursing). It stores in `localStorage` only the participant's numeric code, the case number, times, origin and a fixed annulment reason: never a matrícula, name, student id, URL or search text.
- **Errors and forms:** `src/lib/api-client.ts` normalizes errors (network → status 0, Spanish messages) and gives up after 15 s (120 s for the audit export): a timeout is status 0 with `tiempoAgotado` and is never retried, so a slow server gets one read, not three. Show errors with `getErrorMessage` / `mapApiErrorToForm` from `src/lib/form-errors.ts`. A write with no answer may have been saved: creates, edits and deletes re-read their list in that case too, three times in about four seconds (`releerAlGuardar` and `releerVariasVeces` in `src/lib/resultado-incierto.ts`), because a server that recovers may answer the read before it finishes the write. Two exceptions: attending, finishing or cancelling an open visit only marks it stale (re-reading would unmount the form and lose the text), and attending a stock alert re-reads once. While they are re-read, the lists of the clinical history, the visit and the stock movements say «Comprobando…» instead of their empty text (`textoListaVacia` in `src/lib/lista-vacia.ts`); the critical-data panel and the other lists do not yet. An empty list shows `SinDatos` (`src/components/shared`; `DataTable` already does), whose icon also tells «not checked» from «nothing»; its green `bien` tone is only for good news such as no stock alerts, never for clinical data. A failed query shows `ErrorCarga` (`src/components/shared`) with «Reintentar», never the empty-state text, and a form never opens without the data it edits. `DataTable` keys its rows by the record `id`, so an open dialog never passes to another record, and keeps the actions column in view on narrow screens. Student lists use `EstudianteResumenResponse` (no health data); read `GET /estudiantes/{id}` for the rest. Mark required fields only with `<Label required>` / `<FormLabel required>` plus `LeyendaObligatorios` (one shared marker). Display labels for enums live in each feature's `labels.ts`.

## Commands

Package manager is pnpm (`packageManager: pnpm@10.33.0` in package.json) — use `pnpm`, not `npm`/`yarn`.

- `pnpm dev` — start the Vite dev server with HMR on port 5173; it forwards `/api` to the backend on port 8080 (`HISTOMED_API` changes the target)
- `pnpm build` — type-check via `tsc -b` then production build via `vite build`
- `pnpm lint` — run ESLint over the project
- `pnpm preview` — serve `dist/` on port 5173, on every network interface (`strictPort`; forwards `/api` to the backend)
- `pnpm evaluacion` — build with `.env.evaluacion` (timing on) and serve it: the command for the evaluation server (D-14, see README). Close any `pnpm dev` first: Vite does not warn, and `localhost:5173` would open the development version

There is no test runner, by decision of the project owner (D-16): do not install one. Check changes with `pnpm lint` and `pnpm build` (run them at the same time) and in the browser.

## Architecture notes

- TypeScript project is split via project references: `tsconfig.app.json` (src, browser/app code; Vite client types come from `"types": ["vite/client"]`) and `tsconfig.node.json` (Vite config itself). The root `tsconfig.json` only wires up references — don't add compiler options there.
- ESLint config (`eslint.config.js`) uses the flat config format with `typescript-eslint`, `eslint-plugin-react-hooks`, and `eslint-plugin-react-refresh` (Vite-mode). Type-aware linting is not enabled.
- Vite plugin is `@vitejs/plugin-react` (Oxc-based), not the SWC variant.
- Static assets referenced via `/icons.svg#<id>` (in `public/`) are used as SVG sprite sheets (`<use href="/icons.svg#...">`), separate from imported assets in `src/assets/`.
- Tailwind CSS v4 is wired via `@tailwindcss/vite` in `vite.config.ts` (no `tailwind.config.js` — v4 is CSS-first). Theme tokens are declared in an `@theme` block at the top of `src/styles/globals.css`.

## Guía de estilos

Paleta de colores del proyecto, expuesta como tokens Tailwind (`@theme` en `src/styles/globals.css`) y utilizable directamente como clases (`bg-primary`, `text-foreground`, `border-border`, etc.):

| Token | Variable Tailwind | Valor |
|---|---|---|
| Primary | `--color-primary` | `#0057A8` |
| Secondary | `--color-secondary` | `#C9A227` |
| Background | `--color-background` | `#FFFFFF` |
| Page (fondo de las páginas y del acceso) | `--color-page` | `#F1F5F9` |
| Foreground | `--color-foreground` | `#0F172A` |
| Muted | `--color-muted` | `#EEF3F8` |
| Muted foreground (texto secundario) | `--color-muted-foreground` | `#475569` |
| Accent (cabecera de tablas, opción marcada) | `--color-accent` | `#E8F1FA` |
| Border | `--color-border` | `#DBE3EC` |
| Input (borde de campos y botones) | `--color-input` | `#C3CFDC` |
| Sidebar (menú lateral) | `--color-sidebar` | `#0B3A6B` |
| Success | `--color-success` | `#16A34A` |
| Warning | `--color-warning` | `#F59E0B` |
| Destructive | `--color-destructive` | `#DC2626` |

- `text-success` y `text-destructive` usan un tono más oscuro (`--text-color-success`, `--text-color-destructive`): los de la tabla son para rellenos y bordes, y como texto no llegan a 4,5:1 sobre todos los fondos.
- Dentro del menú lateral use solo los tokens `sidebar-*`: los demás no se leen sobre el azul oscuro.
- Los estados usan las variantes de `Badge`: `warning` espera a alguien, `info` está en curso, `success` terminó o está activo y `neutral` no pide nada. El rojo se reserva para alergias, alertas y accesos denegados. Los roles de un usuario, una insignia por rol, y el tipo de un movimiento también usan `info`, pero son categorías, no estados. En visitas, requisiciones y donaciones la correspondencia está en `labels.ts` (`…_VARIANTES`); en los demás módulos, en el propio componente. El estado siempre se escribe: el color no lo sustituye.
- En `Table` no aumente el relleno horizontal (`px-2`): a 1280 px las tablas anchas cortarían la columna «Acciones».

## Reglas de colaboración

- Nunca realizar ni planificar un commit sin una orden explícita del usuario para hacerlo.
- Todos los planes deben guardarse en `docs/plans/` dentro del repositorio (un archivo Markdown por plan, nombrado de forma descriptiva) para poder ejecutarse posteriormente a su creación. Los planes vigentes están en `docs/plans/tesis/`. Los demás de `docs/plans/`, `docs/cruds/` y `docs/superpowers/` siguen el diseño anterior: donde contradigan `LINEAMIENTOS_SOFTWARE.md`, mandan los lineamientos. Los planes nuevos citan los requisitos de los lineamientos que atienden.
- Los planes deben organizarse de forma optimizada en tokens: concisos, enfocados en un único objetivo por archivo, evitando duplicar contexto ya presente en el código o en otros documentos, y sin contenido innecesario que aumente el consumo de contexto al leerlos en el futuro.
