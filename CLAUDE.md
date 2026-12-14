# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Lee primero: lineamientos de la tesis

Este cliente es el software de la tesis «Sistema de información de historias clínicas y dispensario médico para
estudiantes de la Universidad Católica del Cibao, 2026-2027». **Antes de cualquier tarea, lee
[`LINEAMIENTOS_SOFTWARE.md`](LINEAMIENTOS_SOFTWARE.md)**: define el alcance, los roles, los criterios de aceptación,
la lista de cotejo del Panel B y el estado del código frente a la tesis. Prevalece sobre este archivo y sobre todo
lo que hay en `docs/`.

- La tesis es el contrato. No amplíes ni recortes el alcance; si algo no está en los lineamientos, pregunta.
- Hay cuatro roles: enfermería, almacén, administración y **estudiante**, uno por usuario. El portal del
  estudiante está diferido: hoy su cuenta solo llega a una página de aterrizaje (`/mi-historia`). No existe el rol
  `CONSULTA` ni la idea de que los estudiantes no inician sesión (diseño anterior).
- Usa en la interfaz el glosario de la sección 12 de los lineamientos (por ejemplo, «Historia clínica» y no
  «Ficha médica»), el trato de **usted** en todos los textos y mensajes de error que digan qué pasó y cómo
  corregirlo.
- Solo datos sintéticos.
- Cita en cada plan o tarea el requisito (`RF-nn`, `RNF-nn`) o la decisión (`D-nn`) de los lineamientos que atiende.

## Project state

Vite + React 19 + TypeScript client. It started from an **earlier design that predates the thesis** and has been adapted to `LINEAMIENTOS_SOFTWARE.md` on the `adaptacion-lineamientos` branch (batches 0–13 of the adaptation plan). In place: login and session handling, the role-based home page («Inicio») with quick student search, the student list and the «Historia clínica» (critical data first, allergies and pre-existing conditions picked from catalogs, editable emergency contacts), the QR card route `/carne/:token` (nursing only), inventory without lots («Artículos de inventario», «Entradas y salidas», minimum-stock alerts for warehouse), inventory catalogs and user management. **Still placeholders** (shown in the menu with a «Próximamente» badge): visits and medication administration, reports, audit log, donation campaigns and requisitions; the student portal is deferred. There is no test runner. **See `LINEAMIENTOS_SOFTWARE.md` §10 for the current gap analysis.** The API base URL is configured via `VITE_API_BASE_URL` (see `.env.example`).

## Roles, routes and session

- **Permissions module:** `src/app/permissions.ts` (`PERMISOS`, `puede()`, `homePath()`) is the client copy of the §3 role matrix; the backend applies the same matrix (`Permisos.java`) and logs every denial, so hiding something in the client is not access control. Every route in `src/app/routes.tsx` is wrapped in `RoleGuard` with a `PERMISOS` key, the menu (`src/app/layout/nav-config.ts`) is filtered with `puede()`, and components check permissions with `usePermiso`. A new screen or action gets a `PERMISOS` key first. Do not call an endpoint for a role that cannot use it: each 403 becomes an audit row.
- **Roles:** `ADMIN`, `ENFERMERIA`, `ALMACEN`, `ESTUDIANTE` (`src/types/role.ts`), one per user. Administration has no access to clinical records (D-05). `ESTUDIANTE` lands on `/mi-historia`; a token without a valid role goes to `SinRolValido` (no redirect loop).
- **Session (RNF-06, D-06):** the token lives in a session-scoped cookie (`src/lib/auth-token.ts`). The inactivity window comes from the server (`inactividadMinutos` of the login response; `VITE_INACTIVITY_MINUTES` and 15 min are only fallbacks). `useInactivityLogout` shows `InactivityWarningDialog` before closing; user activity renews the token with `POST /auth/renovar` (throttled, never from refetches); logout calls `POST /auth/logout`, clears the React Query cache and records the reason shown on the login page (`src/lib/sesion.ts`).
- **API paths (real backend contracts):** `/estudiantes/{id}/datos-criticos`, `/condiciones-preexistentes`, `/estudiantes/{id}/condiciones-preexistentes`, `/contactos` + `/estudiantes/{id}/contactos` (two-call flow), `/insumos`, `/insumos/alertas-existencia-minima`, `/insumos/{id}/existencia-minima`, `/movimientos`, `/medicamentos`, `/usuarios` (+ `/desactivar`, `/activar`, `/estudiantes-vinculables`), `/auth/login|me|renovar|logout`. There are **no lots or expiry dates** anywhere (exclusion f), and no `/movimientos-inventario` or `/lotes-inventario`.
- **Errors and forms:** `src/lib/api-client.ts` normalizes errors (network → status 0, Spanish messages); show them with `getErrorMessage` / `mapApiErrorToForm` from `src/lib/form-errors.ts`. Mark required fields only with `<Label required>` / `<FormLabel required>` plus `LeyendaObligatorios` (one shared marker). Display labels for enums live in each feature's `labels.ts`.

## Commands

Package manager is pnpm (`packageManager: pnpm@10.33.0` in package.json) — use `pnpm`, not `npm`/`yarn`.

- `pnpm dev` — start the Vite dev server with HMR
- `pnpm build` — type-check via `tsc -b` then production build via `vite build`
- `pnpm lint` — run ESLint over the project
- `pnpm preview` — serve the production build locally

There is no test runner configured in this repository yet.

## Architecture notes

- TypeScript project is split via project references: `tsconfig.app.json` (src, browser/app code; Vite client types come from `"types": ["vite/client"]`) and `tsconfig.node.json` (Vite config itself). The root `tsconfig.json` only wires up references — don't add compiler options there.
- ESLint config (`eslint.config.js`) uses the flat config format with `typescript-eslint`, `eslint-plugin-react-hooks`, and `eslint-plugin-react-refresh` (Vite-mode). Type-aware linting is not enabled (see README for how to opt in with `recommendedTypeChecked`/`strictTypeChecked` if needed later).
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
| Foreground | `--color-foreground` | `#0F172A` |
| Muted | `--color-muted` | `#F8FAFC` |
| Border | `--color-border` | `#E5E7EB` |
| Success | `--color-success` | `#16A34A` |
| Warning | `--color-warning` | `#F59E0B` |
| Destructive | `--color-destructive` | `#DC2626` |

## Reglas de colaboración

- Nunca realizar ni planificar un commit sin una orden explícita del usuario para hacerlo.
- Todos los planes deben guardarse en `docs/plans/` dentro del repositorio (un archivo Markdown por plan, nombrado de forma descriptiva) para poder ejecutarse posteriormente a su creación. Los planes existentes en `docs/plans/`, `docs/cruds/` y `docs/superpowers/` siguen el diseño anterior: donde contradigan `LINEAMIENTOS_SOFTWARE.md`, mandan los lineamientos. Los planes nuevos citan los requisitos de los lineamientos que atienden.
- Los planes deben organizarse de forma optimizada en tokens: concisos, enfocados en un único objetivo por archivo, evitando duplicar contexto ya presente en el código o en otros documentos, y sin contenido innecesario que aumente el consumo de contexto al leerlos en el futuro.
