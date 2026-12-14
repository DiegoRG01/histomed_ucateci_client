# Adaptación: autenticación, roles, navegación y sesión

Estado: **ejecutado** (rama `adaptacion-lineamientos`, etapas 3, 5, 6 y 12 del plan de adaptación). Sustituye, en
esta área, a `docs/plans/frontend/01-autenticacion.md` y `00-resumen.md`, que describen `CONSULTA` y roles
combinables.

Atiende: RF-07, RF-10 (solo la página de aterrizaje), B1, B5, B6, C3, C4, C6, D3, D-05, D-06 y D-07.

## Qué se hizo

1. **Matriz de permisos única** en `src/app/permissions.ts` (`PERMISOS`, `puede`, `homePath`), copia de la §3. Las
   rutas (`RoleGuard`), el menú (`nav-config.ts`) y las acciones (`usePermiso`) la usan. `CONSULTA` desaparece y
   entra `ESTUDIANTE` (CA-01, CA-02, CA-07, CA-08).
2. **Rutas:** todas llevan guard; inicio por rol; `RoleGuard` sin bucle; `ESTUDIANTE` aterriza en `/mi-historia`
   (marcador, sin entrada en el menú); página 404; sin ruta de lotes (CA-07).
3. **Menú por rol** con las etiquetas del glosario; los módulos sin pantalla se muestran con la marca
   «Próximamente» (CA-08).
4. **Sesión:** token en cookie de sesión; aviso y cierre por inactividad con el valor que envía el servidor
   (`inactividadMinutos`, D-06); renovación con `POST /auth/renovar` ante actividad; `POST /auth/logout` y limpieza
   de la caché de React Query al salir; motivo del cierre en el inicio de sesión (CA-03, CA-05, CA-06).
5. **Errores:** normalización en `api-client.ts` (sin «Network Error») y `getErrorMessage` en `form-errors.ts`
   (CA-04).
6. **Usuarios:** un solo rol por usuario, vínculo 1:1 con el estudiante para `ESTUDIANTE` (D-07), edición,
   desactivación y reactivación (CA-10, CA-11, CA-12).
7. **Login** sin botón para mostrar la contraseña y con mensajes que dicen cómo corregir (CA-13).
8. **Textos** con el glosario de la §12 y trato de usted; un único marcador de campo obligatorio.

## Pendiente (diferido por los lineamientos)

- Portal del estudiante (RF-10): consulta de su historia y actualización de sus contactos.
- Pantallas de visitas, administración de medicamentos, reportes y bitácora.
- Runner de pruebas (Vitest) y cookie `httpOnly`.
