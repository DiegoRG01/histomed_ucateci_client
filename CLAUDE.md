# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Lee primero: lineamientos de la tesis

Este cliente es el software de la tesis «Sistema de información de historias clínicas y dispensario médico para
estudiantes de la Universidad Católica del Cibao, 2026-2027». **Antes de cualquier tarea, lee
[`LINEAMIENTOS_SOFTWARE.md`](LINEAMIENTOS_SOFTWARE.md)**: define el alcance, los roles, los criterios de aceptación,
la lista de cotejo del Panel B y el estado del código frente a la tesis. Prevalece sobre este archivo y sobre todo
lo que hay en `docs/`.

- La tesis es el contrato. No amplíes ni recortes el alcance; si algo no está en los lineamientos, pregunta.
- Hay cuatro roles: enfermería, almacén, administración y **estudiante** (con su propio portal). El rol `CONSULTA`
  y la idea de que los estudiantes no inician sesión pertenecen al diseño anterior.
- Usa en la interfaz el glosario de la sección 12 de los lineamientos (por ejemplo, «Historia clínica» y no
  «Ficha médica») y mensajes de error que digan cómo corregir el problema.
- Solo datos sintéticos.
- Cita en cada plan o tarea el requisito (`RF-nn`, `RNF-nn`) o la decisión (`D-nn`) de los lineamientos que atiende.

## Project state

Vite + React 19 + TypeScript client built on an **earlier design that predates the thesis**. Routing, auth infrastructure, base UI components (shadcn/ui), the student CRUD (tabs), inventory screens (including lots, which the thesis excludes), user creation and a dashboard with quick search are in place. Visits, reports and the audit log are still placeholder pages, and there is no student portal. Some inventory hooks call paths the backend does not expose (`/movimientos-inventario`, `/lotes-inventario`). **See `LINEAMIENTOS_SOFTWARE.md` §10 for the gap analysis and the recommended order of work.** The API base URL is configured via the `VITE_API_BASE_URL` environment variable (see `.env.example`).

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
