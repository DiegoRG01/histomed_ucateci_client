# C13 · Varios roles por usuario

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea
> por tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en
> 00-indice.md.

**Objetivo:** que una cuenta con uno o varios roles use a la vez las funciones de todos, y que administración se los
asigne con casillas en la misma pantalla de usuarios.
**Atiende:** RF-07, §3 (matriz de permisos), D3, RNF-08, D-17
**Requiere:** C12 · **Va con:** B15. Se integran a la vez: con uno solo de los dos, no se puede guardar ningún usuario.

## Por qué

El sustentante decidió el 29-dic-2026 que un usuario pueda tener más de un rol (D-17). El visto bueno del asesor está
pendiente: detiene los Capítulos 1 a 3 del libro, no el código. El código empieza cuando el sustentante mande ejecutar
B15 y C13. Hoy el cliente supone un solo rol en todas partes:

- **La sesión se queda con uno.** `src/features/auth/context/AuthProvider.tsx:33-51` elige el de mayor prioridad y
  descarta los demás. Una cuenta de enfermería y almacén no vería el inventario, aunque el servidor se lo permitiera.
- **Editar una cuenta le quitaría roles.** `src/features/usuarios/hooks/useUsuarios.ts:18` lee
  `r.rol ?? r.roles?.[0]`: el formulario mostraría uno, y al corregir solo el correo se guardaría ese.
- `src/app/permissions.ts:55-70`: `puede()` y `homePath()` reciben un rol, no una lista.
- `src/features/usuarios/components/UsuarioForm.tsx:174-203` es una lista desplegable de una sola opción, y
  `UsuarioListPage.tsx:115-124` muestra una sola insignia.
- `src/features/bitacora/components/BitacoraPage.tsx:30` busca la etiqueta de `row.rol`. Con `"ADMIN,ENFERMERIA"` no
  la encuentra y mostraría el código en crudo.
- **Aprobar una campaña vaciaría su detalle.** `src/features/donaciones/hooks/use-campanias.ts:110-112` guarda la
  respuesta como si fuera la campaña completa, pero al aprobar o rechazar el servidor responde sin datos del
  estudiante (D-05). Con un rol por cuenta no pasaba: quien aprueba no era quien ve al estudiante.
- **El nombre de la cuenta pasaría por el del estudiante.** `UsuarioForm.tsx:67-74` muestra
  `estudianteNombre ?? nombreCompleto`. En una cuenta del personal que además es de estudiante pueden ser distintos. Y
  al editar, «Cambiar» vacía «Nombre completo» si coincide con el del estudiante.
- **Datos viejos en la otra pantalla.** Administrar un medicamento cambia el saldo, pero
  `src/features/visitas/hooks/use-visitas.ts:221` no avisa al inventario: quien es de enfermería y de almacén vería el
  saldo anterior hasta 30 segundos.

## Diseño

- **Contrato:** manda `contratos.md` §13, que ya está escrito. Resumen: `roles: string[]` siempre en el orden `ADMIN`,
  `ENFERMERIA`, `ALMACEN`, `ESTUDIANTE`; `rol` desaparece de `/usuarios` y de `/auth`; las respuestas de `/usuarios`
  ganan `estudianteNombre`; la bitácora conserva su campo `rol`, que ahora es un texto con todos los roles de la cuenta
  separados por comas.
- **Todos los roles a la vez.** Los permisos son la unión. No hay selector de rol activo ni se pregunta con cuál se
  entra. Se admite cualquier combinación, de uno a los cuatro.
- **`PERMISOS` no cambia en ninguna celda.** Cambia quién pregunta: `puede(roles, permiso)` es verdadero si alguno de
  los roles tiene el permiso. Un permiso nuevo o distinto sería un cambio de §3, y no toca aquí.
- **D-05 se mantiene, pero por rol.** Administración por sí sola no abre historias. Una cuenta de administración y
  enfermería sí las abre, por su rol de enfermería, y queda en la bitácora.
- **Enfermería y estudiante a la vez:** la cuenta puede registrar también en su propia historia, como en cualquier
  otra. No se limita ni se avisa: queda en la bitácora. Lo que no puede es dar de baja su propio registro de
  estudiante, porque sería otra forma de cambiar sus roles: el servidor responde 409 y el aviso dice a quién pedirlo. El
  botón no se oculta: la sesión no guarda a qué estudiante está vinculada la cuenta, y añadirlo a la cookie de perfil
  solo para este caso no compensa.
- **El nombre de la cuenta no es el del estudiante.** El formulario muestra al estudiante vinculado con
  `estudianteNombre`, que B15 envía; si faltara, solo la matrícula. Al editar, elegir o soltar a un estudiante no toca
  «Nombre completo». Al crear, se copia del estudiante, y se quita al soltarlo si nadie lo cambió, como hoy.
- **Página de inicio:** `/inicio` si la cuenta tiene algún rol del personal; `/mi-historia` si solo es de estudiante.
- **Nadie cambia los roles ni el estudiante de su propia cuenta.** El servidor responde 409; el formulario los muestra
  en solo lectura y dice a quién pedirlo. Con una sola cuenta de administración, para ampliarla hay que crear antes
  otra.
- **Cambiar los roles de una cuenta cierra sus sesiones** en el servidor. El cliente ya sabe tratar ese 401.
- **De dónde salen los roles de la sesión:** de la respuesta del login y de `/auth/me`; mientras no se conocen, del
  token. La cookie de perfil de una versión anterior trae `rol` y no `roles`: **no se convierte** en una lista de uno.
  Se trata como «no se sabe» y mandan los del token, que los trae todos. Si se convirtiera, una página permitida se
  negaría durante un instante y `RoleGuard` pediría al servidor un dato que nadie pidió ver.
- **Lista vacía:** solo en cuentas que se quedaron sin rol. Van a `SinRolValido`, como hoy.
- **El formulario, los tipos y la llamada a la API cambian juntos** (tarea 4). A medias, guardar borraría roles.

### Trampas que el compilador no ve

| Escrito así | Qué pasa | Escríbelo así |
|---|---|---|
| `if (!user.roles)` | Compila y nunca se cumple: una lista vacía es verdadera | `if (user.roles.length === 0)` |
| `user?.roles ? … : …` | Compila y siempre elige la primera rama | `user?.roles.length ? … : …` |
| `normalizarRoles(x) ?? previo` | Compila y nunca usa `previo`: la lista vacía no es nula | `x ? normalizarRoles(x) : previo` |
| `a.roles === b.roles` | Compara dos listas distintas: siempre falso, y todo se vuelve a pintar | `mismosRoles(a.roles, b.roles)` |
| `r.roles?.[0]` | Se queda con el primero y pierde los demás | la lista entera |

La tarea 8 trae una búsqueda que las encuentra.

### Cómo se ve cada pantalla con varios roles

| Pantalla | Con varios roles |
|---|---|
| Menú lateral | Las entradas de todos los roles, sin repetir y en el orden de siempre. «Mi historia clínica» va al final |
| Inicio | Las tarjetas de cada rol, una debajo de otra: buscar estudiante, visitas del mes, alertas de existencia mínima. Debajo, los accesos a todo el ancho. Con almacén solo, como hoy: accesos al lado de las alertas |
| Botón de usuario | Nombre y roles en una línea, que se corta si no cabe. Al abrirlo, los roles completos encima de «Cerrar sesión» |
| Usuarios | Columna «Roles» con una insignia por rol. Si no caben, pasan a otra línea |
| Nuevo usuario y Editar usuario | Cuatro casillas en lugar de la lista desplegable. Con «Estudiante» marcada, aparece «Estudiante vinculado», con el nombre del estudiante y no el de la cuenta. Si la búsqueda no lo encuentra, dice qué hacer |
| Editar la propia cuenta | Casillas y estudiante a la vista, sin poder cambiarlos, con la explicación |
| Bitácora | «Administración, Enfermería» en la columna «Rol». El filtro por un rol encuentra también las cuentas que tienen varios |
| Campañas de donación | Enfermería y administración: se ve al estudiante y se puede aprobar. En una campaña propia no salen «Aprobar» ni «Rechazar», y una nota dice por qué |
| Requisiciones | Sin cambios de pantalla: los botones salen de la unión de permisos |
| Estudiantes | Sin cambios de pantalla. A quien intenta dar de baja su propio registro, un aviso le dice que se lo pida a otra persona de enfermería |
| Mi historia clínica | Igual para quien además es del personal. Lo que esa cuenta cambie en «Estudiantes» se ve aquí al entrar, y al revés |
| Acceso denegado | El mismo aviso si ningún rol permite la página. Sigue saliendo una sola petición |

La cabecera de la bitácora se queda en «Rol», igual que su filtro y la columna del CSV.

### Comprobado al escribir el plan

El código de este plan se aplicó varias veces el 29-dic-2026, siempre sobre una copia limpia del cliente: `tsc -b`,
`eslint` y `vite build` terminaron sin errores, y desde la tarea 3 el código compila al terminar cada tarea. Se recorrió
en Chromium con una API simulada: entre otras cosas, el formulario con una cuenta que no se llama como su estudiante, la
búsqueda sin resultados y el aviso de la baja. Además, con un guion temporal de Node, fuera del repositorio, se
comprobaron los permisos, la página de inicio y el menú de todas las combinaciones de roles, de dónde salen los de la
sesión, el texto de la bitácora y la caché de las tareas 6 y 7, también cuando no se sabe si la visita se guardó. Con el
servidor real, con lector de pantalla y en Safari **no se ha probado**: es lo que cubre la verificación final.

## Archivos

**Crear:** `src/features/usuarios/components/RolesField.tsx`.

**Modificar:**

- Tipos, permisos y sesión: `src/types/role.ts`, `src/app/permissions.ts`, `src/lib/jwt.ts`, `src/lib/auth-token.ts`;
  en `src/features/auth/`, `types.ts`, `context/AuthContext.tsx`, `context/AuthProvider.tsx`, `hooks/usePermiso.ts` y
  `hooks/useLogin.ts`.
- Rutas, menú e Inicio: en `src/app/routes/`, `ProtectedRoute.tsx`, `HomeRedirect.tsx` y `SinRolValido.tsx`; en
  `src/components/shared/`, `AccesoDenegado.tsx` y `PaginaNoEncontrada.tsx`; `src/lib/api-client.ts`; en
  `src/app/layout/`, `nav-config.ts`, `NavMain.tsx` y `SidebarUserMenu.tsx`; en `src/features/dashboard/components/`,
  `DashboardPage.tsx` y `AccesosRapidos.tsx`.
- Usuarios: en `src/features/usuarios/`, `types.ts`, `usuario-schemas.ts`, `hooks/useUsuarios.ts`,
  `components/UsuarioForm.tsx`, `components/EstudianteVinculableSelect.tsx` y `components/UsuarioListPage.tsx`.
- Bitácora: en `src/features/bitacora/`, `types.ts` y `components/BitacoraPage.tsx`.
- Campañas: en `src/features/donaciones/`, `types.ts`, `hooks/use-campanias.ts`, `components/CampaniaDetalle.tsx` y
  `components/CampaniaListPage.tsx`.
- Baja de un estudiante: `src/features/estudiantes/components/EstudianteListPage.tsx`.
- Datos compartidos: `src/features/visitas/hooks/use-visitas.ts`, `src/features/estudiantes/hooks/use-estudiantes.ts`
  y `src/features/mi-historia/hooks/use-mi-historia.ts`.
- Textos: `src/features/auth/components/LoginPage.tsx`, `src/app/layout/AppLayout.tsx`,
  `src/app/routes/RoleGuard.tsx`, `src/app/sondas-denegacion.ts`, `src/hooks/use-registrar-intento-denegado.ts`,
  `src/lib/retorno-login.ts`, `src/features/reportes/hooks/use-reportes.ts` y
  `src/features/requisiciones/components/RequisicionDetalle.tsx`.
- Documentos: `CLAUDE.md`, `LINEAMIENTOS_SOFTWARE.md` §10, `docs/LEEME-SUSTITUIDO.md` y la fila de C13 en
  `00-indice.md`.

## Tareas

**Cómo leer los bloques.** Los `diff` traen solo lo que cambia: quita las líneas con `-` y pon las de `+`, sin el
signo; `@@` separa dos zonas del mismo archivo. Los demás bloques son el archivo o la función completos, listos para
pegar.

### Tarea 1: Comprobar que se puede empezar

- [ ] `docs/plans/tesis/contratos.md` tiene la sección «13. Usuarios, sesión y roles» y es igual a la copia del
  backend:

```bash
cmp docs/plans/tesis/contratos.md "../HistoMed UCATECI/tesis/planes/contratos.md" && echo iguales
```

- [ ] `grep -n "D-17" LINEAMIENTOS_SOFTWARE.md` encuentra la decisión, y RF-07 y §3 ya admiten varios roles. Lo
  escribe la tarea 1 de B15, antes del código. Si no está, **detente y avisa**: no lo escribas tú.
- [ ] `pnpm lint` y `pnpm build` pasan antes de tocar nada.
- [ ] Mira el estado de B15. Si aún no está listo, puedes hacer las tareas 2 a 7 y el código de la 8, pero deja el
  plan «En curso» y pide el recorrido manual cuando lo esté. No integres este plan sin B15.

### Tarea 2: Tipos, permisos y sesión

Desde aquí y hasta terminar la tarea 3, `pnpm build` falla: el compilador señala cada `user.rol` que falta por
cambiar.

- [ ] `src/types/role.ts`, completo:

```ts
/**
 * Roles de la tesis (LINEAMIENTOS §2 RF-07): exactamente cuatro. Una cuenta tiene uno o varios y puede hacer lo que
 * permita cualquiera de ellos (D-17). `ADMIN` es el nombre técnico de administración. El orden es el de contratos §13.
 */
export const ROLES = ['ADMIN', 'ENFERMERIA', 'ALMACEN', 'ESTUDIANTE'] as const

export type Role = (typeof ROLES)[number]

export const ROL_ETIQUETAS: Record<Role, string> = {
  ADMIN: 'Administración',
  ENFERMERIA: 'Enfermería',
  ALMACEN: 'Almacén',
  ESTUDIANTE: 'Estudiante',
}

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}

/**
 * Solo los roles válidos, sin repetir y en el orden de ROLES: dos listas con los mismos roles quedan iguales. Acepta el
 * prefijo «ROLE_» con que el servidor los pone en el token.
 */
export function normalizarRoles(valores: readonly unknown[] | null | undefined): Role[] {
  const nombres = new Set((valores ?? []).map((v) => (typeof v === 'string' ? v.trim().replace(/^ROLE_/, '') : '')))
  return ROLES.filter((rol) => nombres.has(rol))
}

/** Compara dos listas ya normalizadas. */
export function mismosRoles(a: readonly Role[], b: readonly Role[]): boolean {
  return a.length === b.length && a.every((rol, i) => rol === b[i])
}

/** «Enfermería, Almacén». Un código desconocido se muestra tal cual. */
export function etiquetaRoles(roles: readonly string[]): string {
  return roles.map((rol) => (isRole(rol) ? ROL_ETIQUETAS[rol] : rol)).join(', ')
}
```

- [ ] `src/app/permissions.ts`. El comentario de `inicio`:

```diff
 export const PERMISOS = {
-  /** Página de inicio del personal. ESTUDIANTE tiene su propia página de aterrizaje. */
+  /** Página de inicio del personal. La cuenta que solo es de estudiante empieza en su historia. */
   inicio: ['ADMIN', 'ENFERMERIA', 'ALMACEN'],
```

  Y desde `puede()` hasta el final del archivo. `HOME_POR_ROL` desaparece:

```ts
/** Los permisos de una cuenta son la unión de los de sus roles: basta con que uno lo tenga. */
export function puede(roles: readonly Role[] | null | undefined, permiso: Permiso): boolean {
  const permitidos: readonly Role[] = PERMISOS[permiso]
  return (roles ?? []).some((rol) => permitidos.includes(rol))
}

/**
 * Página de inicio de la cuenta: «Inicio» si tiene algún rol del personal; su historia si solo es de estudiante. Nunca
 * apunta a una ruta que la cuenta no pueda abrir. Quien la llama comprueba antes que haya algún rol.
 */
export function homePath(roles: readonly Role[]): string {
  return puede(roles, 'inicio') ? '/inicio' : '/mi-historia'
}
```

- [ ] `src/lib/jwt.ts`: el token ya no trae `rol`.

```diff
   /**
-   * Formato actual del backend: authorities separadas por coma ("ROLE_ENFERMERIA").
+   * Formato actual del backend: authorities separadas por coma ("ROLE_ENFERMERIA,ROLE_ALMACEN").
    * Se tolera también un arreglo por si el backend cambia el formato.
@@
   roles?: string | string[]
-  /** Rol único, si el backend lo emite como claim propio. */
-  rol?: string
   iat: number
```

- [ ] `src/lib/auth-token.ts`, en `PerfilSesion` y en `getPerfil()`:

```diff
  * Datos de presentación que devuelve el login (o /auth/me) y que no viajan en el token. No es
- * control de acceso: el backend vuelve a comprobar el rol en cada petición.
+ * control de acceso: el backend vuelve a comprobar los roles en cada petición.
  */
@@
   nombreCompleto: string | null
-  rol: string | null
+  /** null: no se sabe, por ejemplo con la cookie de una versión anterior. Mandan entonces los del token. */
+  roles: string[] | null
   /** Minutos de inactividad que fija el servidor (D-06). */
@@
       nombreCompleto: typeof parsed.nombreCompleto === 'string' ? parsed.nombreCompleto : null,
-      rol: typeof parsed.rol === 'string' ? parsed.rol : null,
+      roles: Array.isArray(parsed.roles) ? parsed.roles.filter((r) => typeof r === 'string') : null,
       inactividadMinutos:
```

- [ ] `src/features/auth/types.ts`:

```diff
   nombreCompleto?: string | null
-  /** Rol único (contrato nuevo del backend). */
-  rol?: string | null
-  /** Contrato de transición: arreglo de un solo elemento. */
+  /** Roles de la cuenta, uno o varios (contratos §13). Vacía: la cuenta se quedó sin ninguno válido. */
   roles?: string[] | null
@@

-/** Respuesta de GET /auth/me: sin token; incluye el vínculo con el estudiante si el rol es ESTUDIANTE. */
+/** Respuesta de GET /auth/me: sin token; incluye el vínculo con el estudiante si la cuenta es de estudiante. */
 export type PerfilResponse = Omit<LoginResponse, 'token'> & {
```

- [ ] `src/features/auth/context/AuthContext.tsx`:

```diff
 /**
- * Usuario de la sesión. Cada usuario tiene un solo rol (RF-07). `rol` es null cuando ni la respuesta
- * del servidor ni el token traen un rol válido (por ejemplo, una cuenta con un rol del diseño
- * anterior): ProtectedRoute muestra entonces un mensaje en lugar del menú.
+ * Usuario de la sesión, con uno o varios roles (RF-07, D-17) en el orden de ROLES. La lista está vacía cuando ni la
+ * respuesta del servidor ni el token traen un rol válido: ProtectedRoute muestra entonces un mensaje en lugar del menú.
+ * Compruébelo con `roles.length`: una lista vacía cuenta como verdadera, y `!roles` nunca lo detecta.
  */
@@
   nombreCompleto: string | null
-  rol: Role | null
+  roles: readonly Role[]
 }
```

- [ ] `src/features/auth/context/AuthProvider.tsx`. La importación:

```diff
 } from '@/lib/sesion'
-import { isRole, type Role } from '@/types/role'
+import { mismosRoles, normalizarRoles, type Role } from '@/types/role'
 import { cerrarSesionEnServidor, obtenerPerfil, renovarToken } from '../api/login'
```

  Borra todo lo que hay desde el comentario que precede a `PRIORIDAD` hasta el final de `rolDeRespuesta` (`PRIORIDAD`,
  `normalizarRol`, `rolesCandidatos`, `elegirRol`, `userFrom` y `rolDeRespuesta`) y pon en su lugar:

```tsx
/** Roles del token: el respaldo mientras no se conoce el perfil. */
function rolesDeClaims({ roles }: Pick<JwtClaims, 'roles'>): Role[] {
  return normalizarRoles(typeof roles === 'string' ? roles.split(',') : roles)
}

/** Usuario de la sesión. Mandan los roles de la respuesta del login o de /auth/me (SEC-07). */
function userFrom(token: string, perfil: PerfilSesion | null): AuthUser | null {
  const claims = decodeJwt(token)
  if (!claims) return null
  return {
    username: claims.sub,
    nombreCompleto: perfil?.nombreCompleto ?? null,
    roles: perfil?.roles ? normalizarRoles(perfil.roles) : rolesDeClaims(claims),
  }
}
```

  `minutosDeRespuesta` y `nombreDeRespuesta` se quedan como están. Sustituye `perfilDe` y `mismoUsuario`:

```tsx
/** Perfil a partir de una respuesta; con `previo`, conserva lo que la respuesta no trae. */
function perfilDe(response: LoginResponse | PerfilResponse, previo: PerfilSesion | null): PerfilSesion {
  return {
    nombreCompleto: nombreDeRespuesta(response) ?? previo?.nombreCompleto ?? null,
    // Una respuesta sin `roles` no es lo mismo que una lista vacía: `??` sobre la lista ya normalizada no las distingue.
    roles: response.roles ? normalizarRoles(response.roles) : (previo?.roles ?? null),
    inactividadMinutos: minutosDeRespuesta(response) ?? previo?.inactividadMinutos ?? null,
  }
}

/** Los roles se comparan uno a uno: cada respuesta trae una lista nueva y, con `===`, toda la interfaz se repintaría. */
function mismoUsuario(a: AuthUser | null, b: AuthUser | null): boolean {
  if (!a || !b) return a === b
  return a.username === b.username && a.nombreCompleto === b.nombreCompleto && mismosRoles(a.roles, b.roles)
}
```

  Y el comentario del efecto de arranque:

```diff

-  // Al arrancar: revoca el token de una sesión cerrada por inactividad y refresca rol y nombre con
+  // Al arrancar: revoca el token de una sesión cerrada por inactividad y refresca roles y nombre con
   // /auth/me (el servidor manda; un token revocado responde 401 y cierra la sesión).
```

- [ ] `src/features/auth/hooks/usePermiso.ts` y `src/features/auth/hooks/useLogin.ts`:

```diff

+/** Verdadero si alguno de los roles de la cuenta tiene el permiso. */
 export function usePermiso(permiso: Permiso): boolean {
   const { user } = useAuth()
-  return puede(user?.rol, permiso)
+  return puede(user?.roles, permiso)
 }
```

```diff
       const user = setSession(data);
-      navigate(destinoTrasLogin(location.state, user?.username, puede(user?.rol, "carne")), { replace: true });
+      navigate(destinoTrasLogin(location.state, user?.username, puede(user?.roles, "carne")), { replace: true });
     },
```

### Tarea 3: Rutas, avisos, menú e Inicio

- [ ] `src/app/routes/ProtectedRoute.tsx`. Es la trampa más fácil de cometer: `!user.roles` compila y dejaría pasar a
  una cuenta sin roles.

```diff
   }
-  if (!user.rol) return <SinRolValido />
+  if (user.roles.length === 0) return <SinRolValido />
   return <>{children}</>
```

- [ ] `src/app/routes/HomeRedirect.tsx`, completo:

```tsx
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { homePath } from '@/app/permissions'

/** Lleva a cada cuenta a su página de inicio. ProtectedRoute garantiza que tiene algún rol válido. */
export function HomeRedirect() {
  const { user } = useAuth()
  if (!user || user.roles.length === 0) return <Navigate to="/login" replace />
  return <Navigate to={homePath(user.roles)} replace />
}
```

- [ ] `src/app/routes/SinRolValido.tsx`:

```diff
         titulo="Su cuenta no tiene un rol válido"
-        descripcion="Pida a administración que le asigne un rol y vuelva a iniciar sesión."
+        descripcion="Pida a administración que le asigne al menos un rol y vuelva a iniciar sesión."
         acciones={
```

- [ ] `src/components/shared/AccesoDenegado.tsx` y `src/components/shared/PaginaNoEncontrada.tsx`:

```diff
 /**
- * Se muestra en el lugar de la página cuando el rol no tiene permiso. No redirige, así
+ * Se muestra en el lugar de la página cuando ningún rol de la cuenta tiene permiso. No redirige, así
  * que no puede producir un bucle, y la página prohibida no llega a montarse. Quien hace la
@@
       titulo="No tiene permiso para abrir esta página"
-      descripcion="Use el menú para ir a sus módulos. Si necesita este acceso, pida a administración que revise su rol."
+      descripcion="Use el menú para ir a sus módulos. Si necesita este acceso, pida a administración que revise sus roles."
       acciones={
-        user?.rol ? (
+        user?.roles.length ? (
           <Button asChild>
-            <Link to={homePath(user.rol)}>Ir a mi inicio</Link>
+            <Link to={homePath(user.roles)}>Ir a mi inicio</Link>
           </Button>
```

```diff
       acciones={
-        user?.rol ? (
+        user?.roles.length ? (
           <Button asChild>
-            <Link to={homePath(user.rol)}>Ir a mi inicio</Link>
+            <Link to={homePath(user.roles)}>Ir a mi inicio</Link>
           </Button>
```

- [ ] `src/lib/api-client.ts`: el mensaje del 403 es el mismo que devuelve el servidor desde B15.

```diff
   servidor: 'Ocurrió un error en el servidor. Intente de nuevo en unos minutos; si se repite, avise a la persona encargada del sistema.',
-  prohibido: 'Su rol no permite esta acción. Si la necesita para su trabajo, pida a administración que revise su rol.',
+  prohibido: 'Su cuenta no tiene permiso para realizar esta acción. Si la necesita para su trabajo, pida a administración que revise sus roles.',
   sesion: 'Su sesión terminó. Inicie sesión de nuevo para continuar.',
@@
  * «expirada»; si seguía vigente, el servidor lo revocó (logout en otro equipo, cuenta desactivada o
- * cambio de rol).
+ * cambio de roles).
  */
```

- [ ] `src/app/layout/nav-config.ts`: la sección «Mi historia» pasa de primera a última. Como es una sola lista
  filtrada, una entrada que permiten dos roles sale una vez; no hace falta quitar repetidas.

```diff
 /**
- * Menú por rol (D3). Cada entrada declara el permiso de PERMISOS que la habilita; NavMain
- * filtra con puede().
+ * Menú por rol (D3). Cada entrada declara el permiso de PERMISOS que la habilita y NavMain filtra con puede(). Es una
+ * sola lista: una cuenta con varios roles ve las entradas de todos, sin repetir.
  */
@@
 export const navSections: NavSection[] = [
-  {
-    label: 'Mi historia',
-    items: [{ label: 'Mi historia clínica', path: '/mi-historia', icon: FileHeart, permiso: 'miHistoria' }],
-  },
   {
@@
   },
+  // Al final: la cuenta que además es del personal empieza en «Inicio». Para la que solo es de estudiante es la única.
+  {
+    label: 'Mi historia',
+    items: [{ label: 'Mi historia clínica', path: '/mi-historia', icon: FileHeart, permiso: 'miHistoria' }],
+  },
 ]
```

- [ ] `src/app/layout/NavMain.tsx`:

```diff

-function getVisibleSections(rol: Role | null): VisibleSection[] {
+function getVisibleSections(roles: readonly Role[]): VisibleSection[] {
   return navSections
@@
         if (item.children) {
-          const children = item.children.filter((child) => puede(rol, child.permiso))
+          const children = item.children.filter((child) => puede(roles, child.permiso))
           return children.length > 0 ? [{ ...item, children }] : []
         }
-        return isLeafItem(item) && puede(rol, item.permiso)
+        return isLeafItem(item) && puede(roles, item.permiso)
           ? [item]
@@
   const { isMobile, setOpenMobile } = useSidebar()
-  const sections = getVisibleSections(user?.rol ?? null)
+  const sections = getVisibleSections(user?.roles ?? [])

```

- [ ] `src/app/layout/SidebarUserMenu.tsx`. Este archivo usa comillas dobles y punto y coma: respétalo.

```diff
 import { Avatar, AvatarFallback } from "@/components/ui/avatar";
-import { ROL_ETIQUETAS } from "@/types/role";
+import { etiquetaRoles } from "@/types/role";
 import {
@@
   DropdownMenuItem,
+  DropdownMenuLabel,
+  DropdownMenuSeparator,
   DropdownMenuTrigger,
@@
   const initials = nombre.slice(0, 2).toUpperCase();
+  const roles = etiquetaRoles(user.roles);

@@
               size="lg"
-              aria-label={nombre}
+              aria-label={roles ? `${nombre}. ${roles}` : nombre}
               className="gap-3 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
@@
                 </span>
-                {user.rol ? (
+                {/* Con varios roles se corta: completos están arriba del menú que se abre. */}
+                {roles ? (
                   <span className="max-w-full truncate text-xs text-sidebar-foreground">
-                    {ROL_ETIQUETAS[user.rol]}
+                    {roles}
                   </span>
@@
             align="start"
-            className="w-48"
+            className="w-56"
           >
+            <DropdownMenuLabel className="space-y-0.5">
+              <span className="block wrap-anywhere">{nombre}</span>
+              {roles ? (
+                <span className="block text-xs font-normal text-muted-foreground">
+                  {roles}
+                </span>
+              ) : null}
+            </DropdownMenuLabel>
+            <DropdownMenuSeparator />
             <DropdownMenuItem onClick={() => logout("manual")}>
```

- [ ] `src/features/dashboard/components/DashboardPage.tsx`: los accesos van al lado de las alertas solo si no hay
  otras tarjetas.

```diff
 /**
- * Inicio por rol (§3, D3, D-05). Cada widget se monta solo si el rol puede llamar a su
- * endpoint, para no generar denegaciones en la bitácora:
+ * Inicio por rol (§3, D3, D-05). Cada widget se monta solo si algún rol de la cuenta puede llamar a su
+ * endpoint, para no generar denegaciones en la bitácora. Con varios roles se ven los de todos:
  * - Enfermería: búsqueda rápida de estudiantes (camino a la historia clínica).
  * - Almacén: alertas de existencia mínima.
- * - Administración: visitas de este mes; sin datos clínicos ni de inventario.
+ * - Administración: visitas de este mes; por sí sola, sin datos clínicos ni de inventario.
  *
- * Todos tienen además accesos a sus módulos.
+ * Todas las cuentas tienen además accesos a sus módulos.
  */
@@
   const verReportes = usePermiso('reportes')
+  // Almacén solo tiene dos accesos, que caben junto a las alertas. Con más roles harían una columna larga y estrecha.
+  const accesosAlLado = verAlertasExistencia && !verEstudiantes && !verReportes

@@

-      {verAlertasExistencia ? (
+      {accesosAlLado ? (
         <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
@@
       ) : (
-        <AccesosRapidos />
+        <>
+          {verAlertasExistencia && <AlertasExistenciaMinimaCard />}
+          <AccesosRapidos />
+        </>
       )}
```

- [ ] `src/features/dashboard/components/AccesosRapidos.tsx`:

```diff

-/** Accesos del «Inicio» a los módulos del rol (§3, D3). Requisiciones y campañas no van aquí (plan C11). */
+/**
+ * Accesos del «Inicio» a los módulos de los roles de la cuenta (§3, D3). Requisiciones, campañas y «Mi historia clínica»
+ * no van aquí: están en el menú.
+ */
 export function AccesosRapidos() {
   const { user } = useAuth()
-  const accesos = ACCESOS.filter((acceso) => puede(user?.rol, acceso.permiso))
+  const accesos = ACCESOS.filter((acceso) => puede(user?.roles, acceso.permiso))
   if (accesos.length === 0) return null
```

- [ ] `pnpm lint` y `pnpm build` en verde. Usuarios todavía funciona como antes: cambia en la tarea siguiente.

### Tarea 4: Usuarios

Hazla entera antes de abrir la pantalla. No la dejes a medias.

- [ ] `src/features/usuarios/types.ts`:

```diff
 /**
- * Respuesta del backend (UsuarioResponse, SEC-08). `rol` es el contrato fijado; `roles` es el arreglo
- * de un elemento que el backend mantiene durante la transición. `habilitado` indica si la cuenta
- * puede iniciar sesión; `activo` es el borrado lógico de la fila y no se usa para el estado.
+ * Respuesta del backend (UsuarioResponse, contratos §13). `roles` llega vacía si la cuenta se quedó sin un rol válido.
+ * `habilitado` indica si la cuenta puede iniciar sesión; `activo` es el borrado lógico de la fila y no se usa para el
+ * estado.
  */
@@
   email: string
-  rol?: string | null
-  roles?: string[] | null
+  roles: string[]
   habilitado?: boolean | null
@@

-/** Usuario tal como lo ve la interfaz: un solo rol y su estado de habilitación (RF-07, D-07). */
+/** Usuario tal como lo ve la interfaz: sus roles y su estado de habilitación (RF-07, D-07, D-17). */
 export type Usuario = {
@@
   email: string
-  /** null si el backend envía un rol que ya no existe (por ejemplo, uno del diseño anterior). */
-  rol: Role | null
+  /** En el orden de ROLES. Vacía si no tiene ninguno válido (por ejemplo, una cuenta con un rol del diseño anterior). */
+  roles: Role[]
   /** false si administración desactivó la cuenta: no puede iniciar sesión hasta que la reactive. */
@@
   estudianteMatricula: string | null
+  /** Nombre del estudiante vinculado: puede no ser el de la cuenta (`nombreCompleto`). */
   estudianteNombre: string | null
 }

-/** POST /usuarios. Para el rol ESTUDIANTE, `estudianteId` es obligatorio y el backend fuerza usuario = matrícula. */
+/**
+ * POST /usuarios. `estudianteId` es obligatorio si `roles` incluye ESTUDIANTE, y entonces el backend fuerza usuario =
+ * matrícula; sin ese rol va en null.
+ */
 export type CreateUsuarioRequest = {
@@
   email: string
-  /** Rol único del usuario (contrato fijado: un rol por usuario, RF-07). */
-  rol: Role
+  /** Al menos uno (RF-07). */
+  roles: Role[]
   estudianteId: number | null
@@
 /**
- * PUT /usuarios/{id} (UsuarioUpdateRequest, SEC-08). El nombre de usuario no se edita. La contraseña
- * solo se envía si administración escribe una nueva.
+ * PUT /usuarios/{id} (UsuarioUpdateRequest, SEC-08). `roles` sustituye a todos los que tenía la cuenta: hay que enviarlos
+ * todos. El nombre de usuario no se edita. La contraseña solo se envía si administración escribe una nueva.
  */
@@
   email: string
-  rol: Role
+  roles: Role[]
   estudianteId: number | null
```

- [ ] `src/features/usuarios/usuario-schemas.ts`:

```diff
 import { z } from 'zod/v4'
-import { isRole } from '@/types/role'
+import { ROLES, type Role } from '@/types/role'

@@
   email: 'Escriba un correo válido, por ejemplo nombre@ucateci.edu.do.',
-  rol: 'Seleccione el rol del usuario.',
+  roles: 'Marque al menos un rol.',
   estudiante: 'Seleccione el estudiante al que pertenece esta cuenta.',
@@
 const campos = {
-  // Para ESTUDIANTE el nombre de usuario es la matrícula del estudiante elegido (D-07); se valida abajo.
+  // Con el rol ESTUDIANTE el nombre de usuario es la matrícula del estudiante elegido (D-07); se valida abajo.
   username: z.string().trim(),
@@
   email: z.string().trim().min(1, MSG.emailVacio).email(MSG.email),
-  rol: z.string().refine(isRole, MSG.rol),
+  roles: z.array(z.enum(ROLES)).min(1, MSG.roles),
   estudianteId: z.number().int().positive().nullable(),
@@

-type Vinculo = { username: string; rol: string; estudianteId: number | null }
+type Vinculo = { username: string; roles: readonly Role[]; estudianteId: number | null }

 /**
- * Una cuenta ESTUDIANTE queda vinculada 1:1 a su registro y su nombre de usuario es la matrícula
- * (D-07); las demás cuentas necesitan un nombre de usuario escrito.
+ * Una cuenta con el rol ESTUDIANTE, solo o con otros, queda vinculada 1:1 a su registro y, al crearla, su nombre de
+ * usuario es la matrícula (D-07); las demás cuentas necesitan un nombre de usuario escrito.
  */
 function validarVinculo(valores: Vinculo, ctx: z.RefinementCtx) {
-  if (valores.rol === 'ESTUDIANTE') {
+  if (valores.roles.includes('ESTUDIANTE')) {
     if (valores.estudianteId == null) {
```

- [ ] `src/features/usuarios/hooks/useUsuarios.ts`. No dejes ningún respaldo a `r.rol`:

```diff
 import { releerAlGuardar } from '@/lib/resultado-incierto'
-import { isRole } from '@/types/role'
+import { normalizarRoles } from '@/types/role'
 import type { PageResponse } from '@/types/pagination'
@@

-/** Normaliza la respuesta del backend: un solo rol (con respaldo en `roles`) y el estado `habilitado`. */
+/** Normaliza la respuesta del backend: todos los roles válidos, en orden, y el estado `habilitado`. */
 function aUsuario(r: UsuarioResponse): Usuario {
-  const rol = r.rol ?? r.roles?.[0] ?? null
   return {
@@
     email: r.email,
-    rol: isRole(rol) ? rol : null,
+    roles: normalizarRoles(r.roles),
     habilitado: r.habilitado !== false,
@@
 /**
- * Búsqueda de estudiantes por nombre o matrícula para vincular una cuenta ESTUDIANTE (D-07). Solo
+ * Búsqueda de estudiantes por nombre o matrícula para vincular una cuenta con el rol ESTUDIANTE (D-07). Solo
  * datos de identificación. Se activa con al menos 2 caracteres.
```

- [ ] Crea `src/features/usuarios/components/RolesField.tsx`. Son `Checkbox` de `src/components/ui`, dentro de un
  `fieldset` con su `legend`: el lector de pantalla dice «Roles» al entrar. Se recorren con Tab y se marcan con
  Espacio.

```tsx
import { useId, type Ref } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { MarcaObligatorio } from '@/components/ui/label'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { cn } from '@/lib/utils'
import { ROLES, ROL_ETIQUETAS, type Role } from '@/types/role'

type RolesFieldProps = {
  value: readonly Role[]
  onChange: (roles: Role[]) => void
  onBlur?: () => void
  error?: string
  /** La cuenta es la de quien inició sesión: sus roles se ven, pero no se pueden cambiar. */
  esCuentaPropia?: boolean
  /** Primera casilla: recibe el foco si no se marcó ninguna. */
  ref?: Ref<HTMLButtonElement>
}

/** Casillas de los roles de una cuenta (RF-07, D-17): uno o varios, en cualquier combinación. */
export function RolesField({ value, onChange, onBlur, error, esCuentaPropia = false, ref }: RolesFieldProps) {
  const ayudaId = useId()
  const errorId = useId()
  const descritoPor = error ? `${ayudaId} ${errorId}` : ayudaId

  return (
    <fieldset className="space-y-2" aria-describedby={descritoPor}>
      <legend className={cn('flex items-center gap-1 text-sm font-medium', error && 'text-destructive')}>
        Roles
        <MarcaObligatorio />
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {ROLES.map((rol, i) => (
          <label key={rol} className="flex items-center gap-2 text-sm">
            <Checkbox
              ref={i === 0 ? ref : undefined}
              checked={value.includes(rol)}
              disabled={esCuentaPropia}
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
              onBlur={onBlur}
              // Se recorre ROLES: el orden no depende de cuál se marcó primero.
              onCheckedChange={(marcado) =>
                onChange(ROLES.filter((r) => (r === rol ? marcado === true : value.includes(r))))
              }
            />
            {ROL_ETIQUETAS[rol]}
          </label>
        ))}
      </div>
      <p id={ayudaId} className="text-sm text-muted-foreground">
        {esCuentaPropia
          ? 'No puede cambiar sus propios roles. Pida a otro usuario de administración que haga el cambio.'
          : 'Marque uno o varios. La cuenta podrá hacer lo que permita cualquiera de sus roles.'}
      </p>
      <ErrorCampo id={errorId} mensaje={error} />
    </fieldset>
  )
}
```

- [ ] `src/features/usuarios/components/EstudianteVinculableSelect.tsx`. El nombre que puede faltar, la opción
  `soloLectura`, los comentarios y el texto de la búsqueda sin resultados:

```diff
-export type EstudianteSeleccionado = Pick<EstudianteVinculable, 'id' | 'matricula' | 'nombreCompleto'>
+/** Sin `nombreCompleto` se muestra solo la matrícula: el nombre de la cuenta no lo sustituye. */
+export type EstudianteSeleccionado = Pick<EstudianteVinculable, 'id' | 'matricula'> & { nombreCompleto: string | null }

@@
   estudiantePropioId?: number | null
+  /** El estudiante elegido se ve, pero no se puede cambiar (la cuenta de quien inició sesión). */
+  soloLectura?: boolean
   'aria-invalid'?: boolean
@@
 /**
- * Busca un estudiante por nombre o matrícula para vincular la cuenta ESTUDIANTE (D-07). Muestra solo
+ * Busca un estudiante por nombre o matrícula para vincular una cuenta con el rol ESTUDIANTE (D-07). Muestra solo
  * matrícula y nombre: administración no ve datos clínicos (D-05).
@@
   estudiantePropioId = null,
+  soloLectura = false,
   'aria-invalid': invalid = false,
@@
         <div className="min-w-0">
-          <p className="truncate text-sm font-medium">{value.nombreCompleto}</p>
+          {value.nombreCompleto ? <p className="truncate text-sm font-medium">{value.nombreCompleto}</p> : null}
           <p className="text-xs text-muted-foreground">Matrícula {value.matricula}</p>
@@
           <p className="p-4 text-sm text-muted-foreground">
-            No hay estudiantes con ese nombre o matrícula. Revise lo escrito; si el estudiante no
-            está registrado, pida a enfermería que lo registre primero.
+            No hay estudiantes sin cuenta con ese nombre o matrícula. Revise lo escrito. Si ya tiene una cuenta, edítela
+            y márquele los demás roles. Si no está registrado, pida a enfermería que lo registre.
           </p>
```

  Y el botón «Cambiar», dentro del bloque que muestra al estudiante elegido:

```tsx
        {soloLectura ? null : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setMoverFoco(true)
              onChange(null)
            }}
            autoFocus={moverFoco}
            aria-label="Cambiar el estudiante vinculado"
          >
            <XIcon className="size-4" />
            Cambiar
          </Button>
        )}
```

- [ ] `src/features/usuarios/components/UsuarioForm.tsx`. Importaciones, valores iniciales y variables:

```diff
 } from '@/components/ui/form'
-import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
 import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
@@
 import { isApiError } from '@/lib/api-client'
-import { ROLES, ROL_ETIQUETAS } from '@/types/role'
+import type { Role } from '@/types/role'
 import {
@@
 import { EstudianteVinculableSelect, type EstudianteSeleccionado } from './EstudianteVinculableSelect'
+import { RolesField } from './RolesField'

@@
   usuario?: Usuario | null
-  /** La cuenta que se edita es la de quien inició sesión: no puede cambiar su propio rol. */
+  /** La cuenta que se edita es la de quien inició sesión: no puede cambiar sus roles ni su estudiante. */
   esCuentaPropia?: boolean
@@
   'email',
-  'rol',
+  'roles',
   'estudianteId',
@@
     email: usuario?.email ?? '',
-    rol: usuario?.rol ?? '',
+    roles: usuario?.roles ?? [],
     estudianteId: usuario?.estudianteId ?? null,
@@
     id: usuario.estudianteId,
-    matricula: usuario.estudianteMatricula ?? usuario.username,
-    nombreCompleto: usuario.estudianteNombre ?? usuario.nombreCompleto,
+    // Los datos de la cuenta no sirven de respaldo: en una del personal pueden no ser los del estudiante.
+    matricula: usuario.estudianteMatricula ?? '—',
+    nombreCompleto: usuario.estudianteNombre,
   }
@@
 /**
- * Alta y edición de usuarios (RF-07, D-07). Un solo rol; la cuenta ESTUDIANTE se vincula a su
- * registro y su nombre de usuario es la matrícula. Campos obligatorios marcados (RNF-10) y mensajes
- * que dicen cómo corregir (RNF-08). La contraseña nunca se muestra (B5).
+ * Alta y edición de usuarios (RF-07, D-07, D-17). Uno o varios roles; con el de estudiante, la cuenta se vincula a su
+ * registro y, al crearla, su nombre de usuario es la matrícula. Campos obligatorios marcados (RNF-10) y mensajes que
+ * dicen cómo corregir (RNF-08). La contraseña nunca se muestra (B5).
  */
@@

-  const rol = useWatch({ control: form.control, name: 'rol' })
-  const esEstudiante = rol === 'ESTUDIANTE'
+  const roles = useWatch({ control: form.control, name: 'roles' })
+  const esEstudiante = roles.includes('ESTUDIANTE')
   const usernameBloqueado = esEdicion || esEstudiante
```

  Sustituye enteras `borrarNombreCopiado` (con su comentario), `cambiarRol`, que pasa a llamarse `cambiarRoles`, y
  `cambiarEstudiante`. Van seguidas:

```tsx
  /** Solo al crear: si se suelta al estudiante, el nombre que se copió de él no puede quedar en la cuenta de otro. */
  function borrarNombreCopiado() {
    const copiado = estudiante?.nombreCompleto?.trim()
    if (copiado && form.getValues('nombreCompleto').trim() === copiado) {
      form.setValue('nombreCompleto', '', { shouldDirty: true })
    }
  }

  function cambiarRoles(nuevos: Role[]) {
    const validar = form.formState.isSubmitted
    const era = form.getValues('roles').includes('ESTUDIANTE')
    const es = nuevos.includes('ESTUDIANTE')
    form.setValue('roles', nuevos, { shouldDirty: true, shouldValidate: validar })
    // Marcar o desmarcar otro rol no toca el vínculo.
    if (era && !es) {
      // Solo las cuentas con el rol de estudiante llevan vínculo (D-07).
      setEstudiante(null)
      form.setValue('estudianteId', null, { shouldDirty: true })
      if (!esEdicion) {
        form.setValue('username', '', { shouldDirty: true })
        borrarNombreCopiado()
      }
    } else if (!era && es) {
      if (esEdicion) {
        // La búsqueda no devuelve al estudiante que ya tiene esta cuenta: al desmarcar sin querer, se perdería.
        const anterior = estudianteInicial(usuario)
        setEstudiante(anterior)
        form.setValue('estudianteId', anterior?.id ?? null, { shouldDirty: true })
      } else {
        // Lo sustituye la matrícula (D-07): si no, quedaría a la vista, bloqueado, un nombre que no se va a usar.
        form.setValue('username', '', { shouldDirty: true })
      }
    }
    if (validar) void form.trigger(['username', 'estudianteId'])
  }

  function cambiarEstudiante(seleccion: EstudianteSeleccionado | null) {
    const validar = form.formState.isSubmitted
    setEstudiante(seleccion)
    form.setValue('estudianteId', seleccion?.id ?? null, { shouldDirty: true, shouldValidate: validar })
    // Al editar, el nombre de usuario y el nombre completo son de la cuenta: no dependen del estudiante elegido.
    if (esEdicion) return
    borrarNombreCopiado()
    if (!seleccion) {
      form.setValue('username', '', { shouldDirty: true })
      return
    }
    // D-07: el nombre de usuario del estudiante es su matrícula (el backend también lo exige).
    form.setValue('username', seleccion.matricula, { shouldDirty: true, shouldValidate: validar })
    if (seleccion.nombreCompleto && !form.getValues('nombreCompleto').trim()) {
      form.setValue('nombreCompleto', seleccion.nombreCompleto, { shouldDirty: true, shouldValidate: validar })
    }
  }
```

  Sustituye entero el primer `FormField` (`name="rol"`) por:

```tsx
        <FormField
          control={form.control}
          name="roles"
          render={({ field, fieldState }) => (
            <RolesField
              ref={field.ref}
              value={field.value}
              onChange={cambiarRoles}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              esCuentaPropia={esCuentaPropia}
            />
          )}
        />
```

  Y en el `FormField` de `estudianteId`:

```diff
                     estudiantePropioId={usuario?.estudianteId ?? null}
+                    soloLectura={esCuentaPropia}
                   />
@@
                 <FormDescription>
-                  Solo se muestran la matrícula y el nombre. Si el estudiante no aparece, pida a
-                  enfermería que lo registre primero.
+                  {esCuentaPropia
+                    ? 'No puede cambiar el estudiante vinculado a su propia cuenta. Pida a otro usuario de administración que haga el cambio.'
+                    : 'Al buscar solo salen los estudiantes sin cuenta.'}
                 </FormDescription>
```

  Los errores de campo del servidor llegan con `field: "roles"` y ya caen junto a las casillas: `CAMPOS` lo incluye.
- [ ] `src/features/usuarios/components/UsuarioListPage.tsx`:

```diff
 import { useAuth } from '@/features/auth/hooks/useAuth'
-import { ROL_ETIQUETAS, isRole } from '@/types/role'
+import { ROL_ETIQUETAS } from '@/types/role'
 import {
@@
 /**
- * Gestión de usuarios (RF-07, D-07): alta, edición, cambio de rol, desactivación y reactivación.
+ * Gestión de usuarios (RF-07, D-07): alta, edición, cambio de roles, desactivación y reactivación.
  * El backend protege al último usuario de administración y a la propia cuenta; aquí se muestra su
@@
   async function guardar(values: UsuarioFormValues) {
-    if (!dialogo || !isRole(values.rol)) return
-    const rol = values.rol
-    const estudianteId = rol === 'ESTUDIANTE' ? values.estudianteId : null
+    if (!dialogo) return
+    const { roles } = values
+    const estudianteId = roles.includes('ESTUDIANTE') ? values.estudianteId : null

@@
         email: values.email,
-        rol,
+        roles,
         estudianteId,
@@
           email: values.email,
-          rol,
+          roles,
           estudianteId,
@@
     {
-      header: 'Rol',
+      header: 'Roles',
       cell: (row) =>
-        row.rol ? (
-          <Badge variant="info">{ROL_ETIQUETAS[row.rol]}</Badge>
+        row.roles.length > 0 ? (
+          // Si no caben, pasan a otra línea: cuatro seguidas le quitarían sitio a «Acciones».
+          <ul className="flex max-w-52 flex-wrap gap-1">
+            {row.roles.map((rol) => (
+              <li key={rol} className="flex">
+                <Badge variant="info">{ROL_ETIQUETAS[rol]}</Badge>
+              </li>
+            ))}
+          </ul>
         ) : (
-          <Badge variant="outline" title="Edite el usuario y asígnele uno de los cuatro roles.">
+          <Badge variant="outline" title="Edite el usuario y márquele al menos un rol.">
             Sin rol válido
@@
             title={`¿Reactivar a ${row.username}?`}
-            description="El usuario podrá volver a iniciar sesión con su contraseña actual y el rol que tiene asignado."
+            description="El usuario podrá volver a iniciar sesión con su contraseña actual y los roles que tiene asignados."
             onConfirm={() => void reactivar(row)}
```

- [ ] `pnpm lint` y `pnpm build` en verde. Si B15 ya está en marcha, prepara las cuentas de la verificación final y
  recorre los casos 7 a 18: si algo falla en esta pantalla, es mejor saberlo ahora.

### Tarea 5: Bitácora

- [ ] `src/features/bitacora/types.ts`:

```diff
   usuario: string | null
+  /**
+   * Todos los roles que tenía la cuenta en ese momento, separados por comas («ADMIN,ENFERMERIA»); no dice con cuál actuó.
+   * Las filas antiguas tienen uno solo. null: no había sesión.
+   */
   rol: string | null
```

- [ ] `src/features/bitacora/components/BitacoraPage.tsx`. Un código que ya no existe se muestra tal cual, como hoy:

```diff
 import { formatFechaHora } from '@/lib/fechas'
-import { ROL_ETIQUETAS } from '@/types/role'
+import { etiquetaRoles } from '@/types/role'
 import { aParametros, leerFiltros, leerPagina, SIN_FILTROS, sonIguales, type FiltrosBitacora } from '../filtros'
@@
   { header: 'Usuario', cell: (row) => row.usuario ?? '—' },
-  { header: 'Rol', cell: (row) => (row.rol ? etiqueta(ROL_ETIQUETAS, row.rol) : '—') },
+  {
+    header: 'Rol',
+    cell: (row) =>
+      row.rol ? (
+        <span className="block max-w-52 whitespace-normal">
+          {etiquetaRoles(row.rol.split(',').map((rol) => rol.trim()))}
+        </span>
+      ) : (
+        '—'
+      ),
+  },
   { header: 'Acción', cell: (row) => etiqueta(ACCION_LABELS, row.accion) },
```

  `etiqueta` se sigue usando en las otras columnas: no quites esa importación.
- [ ] `FiltrosBitacoraForm.tsx`, `filtros.ts` y la exportación no cambian: se filtra por un rol y el servidor devuelve
  las filas que lo contienen.

### Tarea 6: Campañas de donación

- [ ] `src/features/donaciones/types.ts` y `src/features/donaciones/components/CampaniaListPage.tsx`:

```diff
 /**
- * CampaniaDonacionResponse (contratos §8). Para administración, todo lo del estudiante y los notificados llega en null
- * (D-05). Para enfermería, el listado trae quién es y solo el detalle, el tipo de sangre y los notificados.
+ * CampaniaDonacionResponse (contratos §8). Sin el rol de enfermería, todo lo del estudiante y los notificados llega en
+ * null (D-05). Con él, el listado trae quién es y solo el detalle, el tipo de sangre y los notificados. Aprobar y rechazar
+ * responden siempre sin esos datos, también a una cuenta con los dos roles.
  */
```

```diff
 ]
+/** Con el rol de enfermería, también si la cuenta tiene además el de administración. */
 const COLUMNAS_ENFERMERIA = [numero, fecha, estudiante, ...resto]
```

- [ ] `src/features/donaciones/hooks/use-campanias.ts`. El comentario de `useDecidirCampania`:

```diff

-/** Aprueba o rechaza (administración), cierra o cancela (enfermería). */
+/** Aprueba o rechaza (administración), cierra o cancela (enfermería). Con los dos roles se pueden hacer las cuatro. */
 export function useDecidirCampania() {
```

  Y su `onSettled`, completo:

```ts
    onSettled: async (decidida, error, { id, accion }) => {
      await releerListas(qc, error, decidida)
      // Sin el rol de enfermería no se lee el detalle ni se guarda lo que venga del estudiante.
      if (!gestiona) return
      const queryKey = CLAVES.detalle(id)
      await qc.cancelQueries({ queryKey })
      const leida = qc.getQueryData<CampaniaDonacion>(queryKey)
      if (decidida && (accion === 'cerrar' || accion === 'cancelar')) {
        // La respuesta ya es la campaña completa: volver a pedirla sería otra lectura en la bitácora.
        qc.setQueryData(queryKey, decidida)
      } else if (decidida && leida) {
        // Aprobar y rechazar responden sin ningún dato del estudiante (D-05): solo se copia lo que cambió.
        const { estado, fechaAprobacion, aprobadaPor, motivoRechazo } = decidida
        qc.setQueryData(queryKey, { ...leida, estado, fechaAprobacion, aprobadaPor, motivoRechazo })
      } else {
        // Con un 409 el detalle se cierra: se vuelve a leer cuando alguien lo abra.
        const cerrado = isApiError(error) && error.status === 409
        void qc.invalidateQueries({ queryKey, refetchType: cerrado ? 'none' : 'active' })
      }
    },
```

- [ ] `src/features/donaciones/components/CampaniaDetalle.tsx`. La parte de arriba:

```diff
 import { ErrorCarga } from '@/components/shared/ErrorCarga'
+import { useAuth } from '@/features/auth/hooks/useAuth'
 import { usePermiso } from '@/features/auth/hooks/usePermiso'
@@
 /**
- * Detalle de una campaña de donación, con lo que su rol puede hacer. Administración no ve ningún dato del estudiante
- * (D-05), ni aunque el servidor lo enviara: aquí solo se leen con `donacionesGestionar`.
+ * Detalle de una campaña de donación, con lo que permiten los roles de la cuenta. Sin el de enfermería no se ve ningún
+ * dato del estudiante (D-05), ni aunque el servidor lo enviara: aquí solo se leen con `donacionesGestionar`. Con los de
+ * enfermería y administración a la vez, nadie decide sobre la campaña que solicitó.
  */
 export function CampaniaDetalle({ fila, onCambio, onConflicto, onSinRespuesta }: CampaniaDetalleProps) {
+  const { user } = useAuth()
   const gestiona = usePermiso('donacionesGestionar')
@@
   const { estado } = campania
+  // El servidor responde 409 a quien aprueba su propia campaña: no se le ofrece.
+  const esPropia = user?.username === campania.solicitadaPor
+  const porRevisar = aprueba && estado === 'SOLICITADA'
+  const puedeDecidir = porRevisar && !esPropia
+  const puedeCancelar = gestiona && (estado === 'SOLICITADA' || estado === 'ABIERTA')

@@
     toast.success(`Campaña N.º ${nueva.id} ${HECHO[decision.accion]}`)
-    onCambio(nueva)
+    // Aprobar y rechazar responden sin el nombre del estudiante: se conserva el de la fila.
+    const { estado, fechaAprobacion, aprobadaPor, motivoRechazo } = nueva
+    onCambio({ ...fila, estado, fechaAprobacion, aprobadaPor, motivoRechazo })
   }
@@
       )
-      // A enfermería se lo dice el propio detalle, que se vuelve a leer.
+      // Con el rol de enfermería lo dice el propio detalle, que se vuelve a leer.
       if (!gestiona) onSinRespuesta()
```

  Sustituye los tres bloques finales (el que empieza por `{gestiona && (estado === 'SOLICITADA'` y los dos que
  empiezan por `{aprueba && estado === 'SOLICITADA'`) por este. Así, quien tiene los dos roles ve los botones en una
  sola fila:

```tsx
      {porRevisar && esPropia && (
        <p className="text-sm text-muted-foreground">
          Usted solicitó esta campaña. Debe revisarla otra persona de administración.
        </p>
      )}

      {puedeDecidir && rechazando ? (
        <MotivoRechazoForm
          etiquetaEnviar="Rechazar la campaña"
          onSubmit={rechazar}
          onCancel={() => setRechazando(false)}
        />
      ) : (
        (puedeCancelar || puedeDecidir) && (
          <div className="flex flex-wrap justify-end gap-2">
            {puedeCancelar && (
              <ConfirmDeleteDialog
                trigger={
                  <Button variant="outline" disabled={decidir.isPending}>
                    {guardando('cancelar') ? 'Guardando…' : 'Cancelar campaña'}
                  </Button>
                }
                title={`Cancelar la campaña N.º ${fila.id}`}
                description="No se puede deshacer."
                onConfirm={() => void confirmar('cancelar')}
                isPending={decidir.isPending}
                cancelLabel="Volver"
                confirmLabel="Cancelar campaña"
                pendingLabel="Guardando…"
              />
            )}
            {puedeCancelar && estado === 'ABIERTA' && (
              <ConfirmDeleteDialog
                trigger={
                  <Button disabled={decidir.isPending}>{guardando('cerrar') ? 'Guardando…' : 'Cerrar campaña'}</Button>
                }
                title={`Cerrar la campaña N.º ${fila.id}`}
                description="Deja de buscar donantes. No se puede reabrir."
                onConfirm={() => void confirmar('cerrar')}
                isPending={decidir.isPending}
                cancelLabel="Volver"
                confirmLabel="Cerrar campaña"
                pendingLabel="Guardando…"
                confirmVariant="default"
              />
            )}
            {puedeDecidir && (
              <>
                <Button variant="outline" onClick={() => setRechazando(true)} disabled={decidir.isPending}>
                  Rechazar
                </Button>
                <ConfirmDeleteDialog
                  trigger={
                    <Button disabled={decidir.isPending}>{guardando('aprobar') ? 'Guardando…' : 'Aprobar'}</Button>
                  }
                  title={`Aprobar la campaña N.º ${fila.id}`}
                  description="Se enviará un correo a los donantes aptos y no se puede deshacer. Hágalo solo con datos sintéticos: enfermería todavía no ha validado la compatibilidad."
                  onConfirm={() => void confirmar('aprobar')}
                  isPending={decidir.isPending}
                  confirmLabel="Aprobar"
                  pendingLabel="Guardando…"
                  confirmVariant="default"
                />
              </>
            )}
          </div>
        )
      )}
```

  `solicitadaPor` es el nombre de usuario, no el nombre completo: por eso se compara con `user.username`.

### Tarea 7: Datos que cambia un rol y lee otro

Antes, quien cambiaba un dato y quien lo leía en otra pantalla eran cuentas distintas. Ahora comparten la caché de
React Query, que da por bueno un dato durante 30 segundos. Marcar una clave como vencida no pide nada si esa pantalla
no está abierta: a una cuenta con un solo rol no le añade ninguna petición, y no deja filas de acceso denegado.

- [ ] `src/features/visitas/hooks/use-visitas.ts` (inventario y reportes):

```diff
 import { CLAVES_ESTUDIANTE } from '@/features/estudiantes/query-keys'
+import { CLAVES_INVENTARIO } from '@/features/inventario/query-keys'
+import { CLAVES_REPORTES } from '@/features/reportes/query-keys'
 import { isApiError } from '@/lib/api-client'
@@
     qc.cancelQueries({ queryKey: historial }),
+    qc.cancelQueries({ queryKey: CLAVES_REPORTES.todos }),
   ])
@@
   void qc.invalidateQueries({ queryKey: CLAVES_VISITA.listas })
+  // Si la cuenta es además de administración, «Inicio» y los reportes cuentan esta visita.
+  void qc.invalidateQueries({ queryKey: CLAVES_REPORTES.todos })
   // Al registrar, el historial sigue a la vista solo un instante: releerlo sería una lectura que nadie ve. Si su
@@
   void qc.invalidateQueries({ queryKey: CLAVES_VISITA.listas, refetchType: 'none' })
+  // Quizá sí se canceló, y los reportes no cuentan las canceladas. No están en esta pantalla: releerlos no quita nada.
+  void qc
+    .cancelQueries({ queryKey: CLAVES_REPORTES.todos })
+    .then(() => qc.invalidateQueries({ queryKey: CLAVES_REPORTES.todos }))
   if (visita) {
@@
       if (!esResultadoIncierto(error)) return
-      const historial = CLAVES_ESTUDIANTE.visitas(body.estudianteId)
+      // Quizá sí se registró: también cambiaría lo que cuentan los reportes de quien es además de administración.
+      const claves = [CLAVES_ESTUDIANTE.visitas(body.estudianteId), CLAVES_REPORTES.todos]
       // Una lectura empezada antes del alta diría que no hay ninguna visita abierta.
-      await qc.cancelQueries({ queryKey: historial })
-      releerVariasVeces(() => qc.invalidateQueries({ queryKey: historial }))
+      await Promise.all(claves.map((queryKey) => qc.cancelQueries({ queryKey })))
+      releerVariasVeces(() => Promise.all(claves.map((queryKey) => qc.invalidateQueries({ queryKey }))))
     },
@@
   // Ni la visita ni los datos críticos cambian: no se vuelven a leer (cada lectura va a la bitácora).
-  const claves = [CLAVES_VISITA.administraciones(visita.id), CLAVES_ESTUDIANTE.administraciones(visita.estudianteId)]
+  const claves = [
+    CLAVES_VISITA.administraciones(visita.id),
+    CLAVES_ESTUDIANTE.administraciones(visita.estudianteId),
+    // Administrar es una salida de inventario y cuenta en los reportes. Si la cuenta es además de almacén o de
+    // administración, vería lo anterior. Solo se piden de nuevo si están a la vista: a enfermería no le cuestan nada.
+    CLAVES_INVENTARIO.articulos,
+    CLAVES_INVENTARIO.movimientos,
+    CLAVES_INVENTARIO.alertasExistenciaMinima,
+    CLAVES_REPORTES.todos,
+  ]
   /** Una lectura empezada antes no traería el medicamento: parecería que falta por administrar. */
```

- [ ] `src/features/estudiantes/hooks/use-estudiantes.ts` (usuarios):

```diff
   PageResponse<EstudianteResumenResponse>
->('estudiantes', estudiantesCrudApi, { politicaLectura: POLITICA_LECTURA_CLINICA })
+>('estudiantes', estudiantesCrudApi, {
+  // La baja cambia la cuenta del estudiante y el alta añade uno que se puede vincular. Lo ve quien es además de
+  // administración: con la lista anterior, guardar su cuenta volvería a enviar un rol que ya no tiene.
+  invalidarTambien: [['usuarios']],
+  politicaLectura: POLITICA_LECTURA_CLINICA,
+})
```

- [ ] `src/features/mi-historia/hooks/use-mi-historia.ts` (la propia historia, vista como estudiante y como
  enfermería):

```diff
-import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
+import {
+  keepPreviousData,
+  useMutation,
+  useQuery,
+  useQueryClient,
+  type QueryClient,
+  type QueryKey,
+} from '@tanstack/react-query'
 import { POLITICA_LECTURA_CLINICA } from '@/features/estudiantes/hooks/use-datos-criticos'
+import { CLAVES_ESTUDIANTE } from '@/features/estudiantes/query-keys'
 import type {
@@

+/**
+ * Se lee de nuevo cada vez que se abre la página. Una cuenta que además es de enfermería pudo cambiar su propia historia
+ * desde «Estudiantes», que guarda otra copia.
+ */
+const POLITICA_LECTURA_PROPIA = { ...POLITICA_LECTURA_CLINICA, refetchOnMount: 'always' } as const
+
 /** Datos críticos de quien inició sesión. Ningún endpoint de este archivo recibe el id del estudiante (B2, CP-05). */
@@
     queryFn: () => apiClient.get<DatosCriticosResponse>(BASE).then((r) => r.data),
-    ...POLITICA_LECTURA_CLINICA,
+    ...POLITICA_LECTURA_PROPIA,
   })
@@
     queryFn: () => apiClient.get<ContactoEstudianteResponse[]>(`${BASE}/contactos`).then((r) => r.data),
-    ...POLITICA_LECTURA_CLINICA,
+    ...POLITICA_LECTURA_PROPIA,
   })
@@
     placeholderData: keepPreviousData,
-    ...POLITICA_LECTURA_CLINICA,
+    ...POLITICA_LECTURA_PROPIA,
   })
@@
 async function refrescarContactos(qc: QueryClient, repetirSi?: () => boolean) {
-  const claves = [CLAVES_MI_HISTORIA.datosCriticos, CLAVES_MI_HISTORIA.contactos]
+  const propio = qc.getQueryData<DatosCriticosResponse>(CLAVES_MI_HISTORIA.datosCriticos)?.estudianteId
+  const claves: QueryKey[] = [
+    CLAVES_MI_HISTORIA.datosCriticos,
+    CLAVES_MI_HISTORIA.contactos,
+    // La copia que lee enfermería, por si la cuenta tiene los dos roles. No está a la vista: no se pide nada ahora.
+    ...(propio === undefined ? [] : [CLAVES_ESTUDIANTE.datosCriticos(propio), CLAVES_ESTUDIANTE.contactos(propio)]),
+  ]
   await Promise.all(claves.map((queryKey) => qc.cancelQueries({ queryKey })))
```

- [ ] `pnpm lint` y `pnpm build` en verde.

### Tarea 8: Textos, búsqueda final y documentos

- [ ] `src/features/auth/components/LoginPage.tsx`: el nombre de usuario es la matrícula solo si la cuenta se creó
  con el rol de estudiante, solo o con otros. A quien se lo añadieron después no le cambia.

```diff
             <CardDescription>
-              Ingrese con su nombre de usuario y contraseña. Si es estudiante, su nombre de usuario es su
-              matrícula.
+              Ingrese con su nombre de usuario y contraseña. Si le crearon la cuenta como estudiante, su nombre de
+              usuario es su matrícula.
             </CardDescription>
```

- [ ] `src/features/estudiantes/components/EstudianteListPage.tsx`: el 409 de la baja ya se muestra, con el mensaje del
  servidor, pero el aviso se va a los cuatro segundos y son dos frases. Quince, como en requisiciones y campañas:

```diff
       onSuccess: () => toast.success(`Estudiante desactivado: ${row.nombre} ${row.apellido}`),
-      onError: (e) => toast.error(getErrorMessage(e, 'No se pudo desactivar al estudiante')),
+      // El mensaje dice qué hacer en lugar de la baja: hay que tener tiempo de leerlo.
+      onError: (e) => toast.error(getErrorMessage(e, 'No se pudo desactivar al estudiante'), { duration: 15_000 }),
     })
```

- [ ] Comentarios que hablan de «el rol». Solo texto; el código no cambia.

  `src/app/layout/AppLayout.tsx`:

```diff
 /**
- * Marco de las páginas con sesión. Enfermería tiene en la cabecera el buscador de estudiantes, para llegar
- * a los datos críticos desde cualquier pantalla (RF-02); los demás roles solo ven la cabecera en el móvil.
+ * Marco de las páginas con sesión. Las cuentas con el rol de enfermería tienen en la cabecera el buscador de estudiantes,
+ * para llegar a los datos críticos desde cualquier pantalla (RF-02); las demás solo ven la cabecera en el móvil.
  */
```

  `src/app/routes/RoleGuard.tsx`:

```diff
 /**
- * Protege una ruta con un permiso de PERMISOS. Si el rol no lo tiene, muestra AccesoDenegado en el sitio (sin
- * redirigir: no hay bucles posibles). La página prohibida no se monta; solo sale una petición, para que el servidor
- * registre el intento (RF-08).
+ * Protege una ruta con un permiso de PERMISOS. Si ningún rol de la cuenta lo tiene, muestra AccesoDenegado en el
+ * sitio (sin redirigir: no hay bucles posibles). La página prohibida no se monta; solo sale una petición, para que el
+ * servidor registre el intento (RF-08).
  */
```

  `src/app/sondas-denegacion.ts`:

```diff
  * el servidor registre el intento (RF-08, CP-03, CP-05). null: ningún GET se niega exactamente a los mismos roles.
- * El tipo obliga a decidirlo para cada permiso nuevo.
+ * El tipo obliga a decidirlo para cada permiso nuevo. Cada GET admite solo roles que tienen el permiso: si no lo tiene
+ * ninguno de los de la cuenta, el servidor también la niega.
  */
```

  `src/hooks/use-registrar-intento-denegado.ts`:

```diff
  * Lleva al servidor un intento de abrir una pantalla prohibida; el servidor lo niega y lo guarda en la bitácora. No se
- * usa el resultado. Solo lo llama RoleGuard: un menú o una tarjeta nunca deben pedir lo que su rol no puede ver.
+ * usa el resultado. Solo lo llama RoleGuard: un menú o una tarjeta nunca deben pedir lo que la cuenta no puede ver.
  */
```

  `src/lib/retorno-login.ts`:

```diff
  * sesión pasa por el inicio de sesión y debe llegar al carné, no a su página de inicio. Las demás
- * rutas siguen yendo al inicio del rol.
+ * rutas siguen yendo a la página de inicio de la cuenta.
  */
@@
 /**
- * Adónde ir tras entrar. Quien abrió el QR sin sesión llega siempre al carné: si su rol no lo permite, es un intento suyo
- * y queda en la bitácora (RF-08). Si el carné quedó abierto de una sesión anterior, solo vuelve la misma cuenta, y solo
- * si todavía puede verlo: llevar a otra persona le mostraría datos de salud que no pidió y dejaría a su nombre una lectura
- * o un acceso denegado que no intentó.
+ * Adónde ir tras entrar. Quien abrió el QR sin sesión llega siempre al carné: si su cuenta no lo permite, es un intento
+ * suyo y queda en la bitácora (RF-08). Si el carné quedó abierto de una sesión anterior, solo vuelve la misma cuenta, y
+ * solo si todavía puede verlo: llevar a otra persona le mostraría datos de salud que no pidió y dejaría a su nombre una
+ * lectura o un acceso denegado que no intentó.
  */
```

  `src/features/reportes/hooks/use-reportes.ts`:

```diff

-// Reportes agregados, solo de administración (§3). Sin periodo, o con otro rol, no se pide nada: cada denegación deja
+// Reportes agregados, solo de administración (§3). Sin periodo, o sin ese rol, no se pide nada: cada denegación deja
 // una fila en la bitácora (RF-08).
```

  `src/features/requisiciones/components/RequisicionDetalle.tsx`:

```diff
 /**
- * Detalle de una requisición, con lo que su rol puede hacer. Recibirla no mueve el saldo (contratos §8): se dice antes
- * de confirmar y después, con el enlace para registrar la entrada solo si su rol puede abrirlo.
+ * Detalle de una requisición, con lo que permiten los roles de la cuenta. Recibirla no mueve el saldo (contratos §8): se
+ * dice antes de confirmar y después, con el enlace para registrar la entrada solo si alguno de ellos puede abrirlo.
  */
```

- [ ] **Busca las trampas.** No debe salir nada:

```bash
grep -rnE '!(user|row|usuario|values)\??\.roles([^.]|$)|(user|row|usuario|values)\??\.roles (\?|&&|\|\|) |(user|row|usuario|values)\??\.roles *$|if \((user|row|usuario|values)\??\.roles\)|\.roles (===|!==) |[Rr]oles\??\.?\[0\]|normalizarRoles\([^)]*\) \?\?' src
```

- [ ] **Busca restos de `rol`.** Solo pueden salir archivos de `src/features/bitacora/`:

```bash
grep -rnE "\.rol\b|\brol\??:|'rol'|elegirRol|cambiarRol\b|HOME_POR_ROL" src
```

- [ ] `pnpm lint` y `pnpm build` en verde.
- [ ] Haz la verificación final. Los documentos que siguen se cambian solo cuando haya pasado: dicen que está hecho.
- [ ] `CLAUDE.md`. Son fragmentos de líneas largas: cambia solo el fragmento.

```diff
-- Hay cuatro roles: enfermería, almacén, administración y **estudiante**, uno por usuario. El estudiante consulta
+- Hay cuatro roles: enfermería, almacén, administración y **estudiante**. Una cuenta tiene uno o varios (D-17) y puede
+  hacer lo que permita cualquiera de ellos. El estudiante consulta
```

```diff
-components check permissions with `usePermiso`. A new screen
+components check permissions with `usePermiso`. `puede()` takes the list of roles: the permissions of an account are the union of those of its roles. A new screen
```

```diff
-Do not call an endpoint for a role that cannot use it: each 403
+Do not call an endpoint that none of the roles of the account can use: each 403
```

```diff
-(`src/types/role.ts`), one per user. Administration has no access to clinical records (D-05). `ESTUDIANTE` lands on `/mi-historia` and must never call a staff endpoint: everything it needs is under `/mi-historia…`, which takes no student id; a token without a valid role goes to `SinRolValido` (no redirect loop).
+(`src/types/role.ts`), one or more per user, all active at once (RF-07, D-17); `user.roles` is always in that order. Administration by itself has no access to clinical records (D-05); an account that is also `ENFERMERIA` does. An account whose only role is `ESTUDIANTE` lands on `/mi-historia` and must never call a staff endpoint: everything it needs is under `/mi-historia…`, which takes no student id; with any staff role too, it lands on `/inicio` and finds «Mi historia clínica» at the end of the menu. An account without a valid role goes to `SinRolValido` (no redirect loop). Check `user.roles.length`, never `!user.roles` or `user?.roles ?`: an empty list is truthy and the compiler does not warn.
```

```diff
-if it did not log out by hand and its role can still see it.
+if it did not log out by hand and its roles can still see it.
```

```diff
-El rol de un usuario y el tipo de un movimiento también usan `info`, pero son categorías, no estados.
+Los roles de un usuario, una insignia por rol, y el tipo de un movimiento también usan `info`, pero son categorías, no estados.
```

- [ ] `LINEAMIENTOS_SOFTWARE.md` §10, tabla **Cliente**. Cambia estas tres filas en los dos repositorios. Vuelve a
  leer cada archivo justo antes, no toques las filas del backend y no copies un archivo sobre el otro. Los bloques
  traen el comienzo de cada fila; en las dos últimas, el resto se queda como está.

```diff
-| RF-07 Usuarios y roles | Cumple | Un rol por usuario, vínculo con el estudiante para `ESTUDIANTE`, edición, desactivación y reactivación. |
+| RF-07 Usuarios y roles | Cumple | Uno o varios roles por usuario, con casillas (D-17); vínculo con el estudiante si uno de ellos es `ESTUDIANTE`; edición, desactivación y reactivación. Nadie cambia los roles de su propia cuenta (plan C13). |
```

```diff
-| RF-08 Bitácora | Cumple | Administración consulta la bitácora con filtros por usuario, rol, matrícula, acción, resultado, tipo de dato y fechas, ve cuántos registros hay y la exporta en CSV.
+| RF-08 Bitácora | Cumple | Administración consulta la bitácora con filtros por usuario, rol, matrícula, acción, resultado, tipo de dato y fechas, ve cuántos registros hay y la exporta en CSV. Cada registro muestra todos los roles que tenía la cuenta; el filtro por rol encuentra también las cuentas con varios.
```

```diff
-| Menú por rol (D3) | Cumple | Matriz única (`PERMISOS`) para rutas, menú y acciones; todas las rutas con guard; página 404.
+| Menú por rol (D3) | Cumple | Matriz única (`PERMISOS`) para rutas, menú y acciones; todas las rutas con guard; página 404. Con varios roles, el menú reúne las entradas de todos, sin repetir (D-17).
```

```bash
cmp LINEAMIENTOS_SOFTWARE.md "../HistoMed UCATECI/LINEAMIENTOS_SOFTWARE.md" && echo iguales
```

  La tercera copia, la de la carpeta de la tesis, la actualiza el usuario: recuérdaselo en el informe.
- [ ] `docs/LEEME-SUSTITUIDO.md`: los roles combinables ya no contradicen los lineamientos; un solo rol por usuario,
  sí.

```diff
-lotes y fechas de vencimiento, carné QR público, roles combinables, acceso clínico de administración),
+lotes y fechas de vencimiento, carné QR público, un solo rol por usuario, acceso clínico de administración),
```

- [ ] `docs/plans/tesis/00-indice.md`: pon la fila de C13 en «Listo para revisión».

## No hacer

- No añadas un selector de rol activo, ni preguntes con cuál se entra.
- No conserves `rol` «por compatibilidad» en usuarios ni en la sesión, ni lo envíes junto a `roles`.
- No cambies ninguna celda de `PERMISOS` ni las sondas de `RoleGuard`.
- No prohíbas ni adviertas sobre combinaciones: todas están admitidas.
- No añadas un filtro por rol a la lista de usuarios ni una columna nueva a la bitácora.
- No ocultes las casillas en la propia cuenta: se ven, desactivadas y con la explicación.
- No corrijas de paso que una persona pueda aprobar su propia requisición. Es anterior a este plan y ya está anotado
  en el índice del backend.
- No edites los planes ya ejecutados, aunque digan «un solo rol por usuario».
- No instales paquetes ni escribas pruebas automáticas (D-16).

## Verificación final

- [ ] `pnpm lint` y `pnpm build` en verde; anota la salida.
- [ ] Pon B15 en marcha y usa solo datos sintéticos. La contraseña común de las cuentas de demostración la tiene el
  usuario: pídesela si hace falta; no abras los archivos `.env` ni la copies en ningún sitio.
- [ ] Con `demo-enfermeria`, registra tres estudiantes sintéticos con correos de prueba: el de C, con tipo de
  sangre, una alergia y un contacto; los de D y E, solo con sus datos obligatorios. `DEMO-0001` no sirve: ya tiene
  cuenta. El tipo de sangre es obligatorio: ponles a los tres uno distinto de O+, el de `DEMO-0001`. Al aprobar su
  campaña (caso 21) se avisa a los O+, y a quien figura en una campaña ya no se le puede dar de baja (caso 26).
- [ ] Prepara las cuentas. `demo-varios-roles` (enfermería y almacén) la crea B15. Las otras créalas en «Usuarios» con
  la cuenta de administración de demostración.

| Cuenta | Roles | Estudiante |
|---|---|---|
| `demo-varios-roles` | Enfermería, Almacén | — |
| A | Administración, Enfermería | — |
| B | Administración, Almacén | — |
| C | Enfermería, Estudiante | el suyo. Al crearla, haz el caso 9; su nombre de usuario será la matrícula |
| D | Administración, Estudiante | el suyo |
| E | los cuatro | el suyo, pero después: créala con los otros tres roles y el nombre «Cuenta de prueba E», y luego edítala, marca «Estudiante» y elígelo |

- [ ] Recorre la tabla con la pestaña de red abierta. Las campañas y las visitas, siempre con `DEMO-0001`.

| # | Qué hacer | Qué debe verse |
|---|---|---|
| 1 | Entrar con cada cuenta de demostración de un solo rol | Todo como antes. La de estudiante llega a `/mi-historia` |
| 2 | Entrar con `demo-varios-roles`, A, B, C, D y E | Todas llegan a «Inicio», con las tarjetas y las entradas del menú de todos sus roles, sin repetir. C, D y E tienen «Mi historia clínica» al final |
| 3 | Abrir todas las entradas del menú con esas seis cuentas | Ninguna respuesta 403 en la red. En la bitácora, con «Acceso denegado» y la fecha de hoy, ninguna fila de esas cuentas |
| 4 | Con `demo-varios-roles`, escribir `/usuarios` en la dirección | «No tiene permiso para abrir esta página», **una** petición con 403 y una fila en la bitácora |
| 5 | Con E, abrir el menú de usuario, también con la barra lateral contraída | Los cuatro roles completos encima de «Cerrar sesión» |
| 6 | Con `demo-varios-roles` dentro, cambiar en las herramientas del navegador la cookie `histomed_perfil` por `%7B%22nombreCompleto%22%3A%22Prueba%22%2C%22rol%22%3A%22ENFERMERIA%22%7D` y recargar `/inventario/articulos` | La página se abre, sin aviso de acceso denegado y sin 403. La cookie vuelve a traer `roles` |
| 7 | «Nuevo usuario» y «Crear usuario» sin marcar nada | «Marque al menos un rol.» y el foco en la primera casilla |
| 8 | Marcar casillas solo con el teclado (Tab y Espacio) | Se marcan, se ve el foco y el error desaparece |
| 9 | Al crear C: escribir un nombre de usuario, marcar «Estudiante» junto a otro rol y elegir al estudiante. Pulsar «Cambiar» y volver a elegirlo | El nombre de usuario escrito se borra y pasa a ser la matrícula, sin poder editarlo. «Nombre completo» se copia del estudiante, y «Cambiar» lo quita. Marcar otro rol después no borra nada |
| 10 | En «Nuevo usuario», con «Estudiante» marcada, buscar `DEMO-0001` | No sale, porque ya tiene cuenta. El mensaje dice qué hacer si la tiene y qué hacer si no está registrado |
| 11 | Abrir la edición de E | En «Estudiante vinculado», el nombre y la matrícula de su estudiante. En «Nombre completo», «Cuenta de prueba E». Su nombre de usuario es el que se escribió al crearla |
| 12 | En la edición de C, que se llama como su estudiante, pulsar «Cambiar» | «Nombre completo» no se vacía. Cancelar |
| 13 | Editar solo el correo de E y guardar | En el `PUT` van los cuatro roles, y la lista los sigue mostrando |
| 14 | En la edición de C, desmarcar «Estudiante» y volver a marcarla | El mismo estudiante vuelve a salir elegido. Cancelar |
| 15 | Con A dentro en otro navegador, quitarle Enfermería | Su sesión se cierra en la siguiente petición; al entrar ya no ve «Estudiantes». Devuélvele el rol |
| 16 | Con D, editar la propia cuenta | Casillas desactivadas y estudiante sin «Cambiar», cada cosa con su explicación. El correo sí se puede cambiar y se guarda |
| 17 | «Usuarios» a 1280 px, con E en la lista | Una insignia por rol, en varias líneas si no caben. Con correos largos la tabla se desplaza a lo ancho, como antes |
| 18 | «Usuarios», «Nuevo usuario» e «Inicio» a 375 px con E | Se llega a todo: la tabla se desplaza a lo ancho y el formulario, a lo alto. Las casillas quedan en dos columnas |
| 19 | Con administración, abrir la bitácora | «Administración, Enfermería» en las filas de A; las filas antiguas, con su único rol. Con el filtro «Enfermería» salen A y `demo-varios-roles`. El CSV trae los mismos registros |
| 20 | Con `demo-varios-roles`: ver un saldo, administrar ese medicamento en una visita y volver a los artículos antes de 30 segundos | El saldo ya está descontado |
| 21 | Con A: abrir una campaña que pidió `demo-varios-roles` y aprobarla | Siguen a la vista el estudiante y el tipo de sangre, también en la lista, y no se vuelve a leer el detalle |
| 22 | Con A: crear una campaña y abrirla | «Usted solicitó esta campaña. Debe revisarla otra persona de administración.» Está «Cancelar campaña»; no están «Aprobar» ni «Rechazar» |
| 23 | Con A: mirar «Visitas de este mes» en «Inicio», registrar una visita y volver a «Inicio» antes de 30 segundos | El número sube en uno |
| 24 | Con C: cambiar un contacto en «Mi historia clínica» y abrir su ficha en «Estudiantes». Después, al revés | En los dos sentidos se ve el dato nuevo |
| 25 | Con C: en «Estudiantes», desactivar su propio registro | «No se pudo desactivar al estudiante: no puede dar de baja su propio registro de estudiante. Pida a otra persona de enfermería que lo haga.» El aviso dura unos 15 segundos. El estudiante sigue en la lista y C conserva sus dos roles |
| 26 | Con A: abrir «Usuarios», dar de baja en «Estudiantes» al estudiante de D y volver a «Usuarios» antes de 30 segundos. Ese estudiante no debe tener visitas ni figurar en campañas: el servidor respondería 409 | D conserva Administración y ya no tiene Estudiante ni vínculo |

- [ ] Campañas: usa solo estudiantes sintéticos con correos de prueba. Aprobar una envía correos.
- [ ] Al terminar, desactiva las cuentas A a E. No borres datos ni la bitácora.
- [ ] El caso de una visita que no se sabe si se guardó (tarea 7) no se provoca a mano: revísalo leyendo el código y
  declara en el informe que no se comprobó en ejecución.
- [ ] En el informe, di qué no se comprobó (por ejemplo, lector de pantalla o Safari) y recuerda al usuario tres
  cosas: la tercera copia de los lineamientos; que el visto bueno del asesor sobre D-17, si sigue pendiente, detiene los
  Capítulos 1 a 3 del libro; y que las pantallas «Usuarios» y «Nuevo usuario» cambiaron de aspecto, por si el libro las
  muestra.
