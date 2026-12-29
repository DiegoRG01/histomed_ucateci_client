# Contratos compartidos entre backend y cliente

Copia idéntica en `HistoMed UCATECI/tesis/planes/contratos.md` y `histomed-ucateci-client/docs/plans/tesis/contratos.md`.
Manda sobre cualquier plan. Si un contrato no se puede cumplir, detente y pregunta; si el usuario acepta el cambio,
corrige las dos copias. Rutas bajo `/api/v1`. «Hoy» describe el código del 27-dic-2026.

## 1. Error con alertas clínicas (plan B05 → C06)

`ApiError` tiene `codigo` y `alertas`; cada uno se omite si es nulo.

```json
{ "status": 409, "codigo": "ALERTA_CLINICA", "message": "Alerta clínica: …", "alertas": [ { "…": "ver abajo" } ] }
```

| `codigo` | HTTP | Cuándo |
|---|---|---|
| `ALERTA_CLINICA` | 409 | Hay al menos una alerta vigente sin confirmar. Trae **todas** las vigentes. No se guardó la visita ni la administración, ni cambió el saldo. |
| `MOTIVO_REQUERIDO` | 400 | Todas las alertas de una **administración** vienen confirmadas, pero falta `motivoConfirmacion`. |

Los demás 409 (saldo insuficiente, visita cancelada, versión) siguen sin `codigo`: el cliente los trata como error normal.

Elemento de `alertas`:

```ts
type AlertaClinica = {
  clave: string
  tipo: 'ALERGIA' | 'CONDICION_PREEXISTENTE' | 'SIN_CLASIFICAR'
  reglaCodigo: string | null          // 'RG-001'; null si es vínculo directo o SIN_CLASIFICAR
  antecedente: string | null          // nombre de la alergia o condición; null si SIN_CLASIFICAR
  severidad: 'LEVE' | 'MODERADA' | 'GRAVE' | null   // solo alergias
  medicamentoId: number | null        // null al registrar la visita
  medicamentoNombre: string | null
  contraindicado: string | null       // principio activo o grupo; al registrar la visita, la lista separada por comas
  recomendacion: string | null
  mensaje: string                     // texto listo para mostrar
}
```

`clave` es estable y opaca para el cliente, que solo la devuelve. Formato en el servidor:
- administración: `ALERGIA-{alergiaId}-{RG-nnn|DIRECTO}-{medicamentoId}`, `CONDICION-{condicionId}-{RG-nnn}-{medicamentoId}`, `SIN_CLASIFICAR-{medicamentoId}`;
- visita: `ALERGIA-{alergiaId}-VISITA`, `CONDICION-{condicionId}-VISITA` (una por antecedente, aunque tenga varias reglas);
- al final de todas, `-` y una huella de 8 caracteres de lo que se muestra (severidad, contraindicado, recomendación y
  mensaje). Si algo de eso cambia entre el aviso y la confirmación, la clave es otra y el servidor responde otro 409: nunca
  queda confirmado un texto que nadie leyó.

Al **administrar** hay una alerta por cada antecedente y regla. Al **registrar la visita**, una por antecedente:
`contraindicado` y `mensaje` nombran todo y `reglaCodigo` es el código menor. `DIRECTO` es el medicamento que causó la
alergia, u otro con un principio activo en común; también alerta, con `contraindicado` en null, si ese medicamento no
tiene principio activo registrado y no se puede comparar.

El servidor **recalcula siempre**: si aparece una alerta que no venía confirmada, responde otro 409. Una confirmación
sin alerta vigente se ignora. Una regla `RECHAZADA` no alerta; una `PENDIENTE` sí.

## 2. Visitas (B01, B02, B05 → C05, C06)

| Endpoint (ENFERMERIA) | Cambio |
|---|---|
| `POST /visitas` | Petición `{ estudianteId, motivoConsulta, alertasConfirmadas?: string[] }`. Con antecedentes que tienen reglas (o alergia con medicamento vinculado) y sin confirmar → 409 `ALERTA_CLINICA`. No pide motivo. 201 `VisitaResponse`. |
| `GET /visitas?estado&page&size` | Devuelve `Page<VisitaResumenResponse>`: `{ id, estudianteId, estudianteMatricula, estudianteNombreCompleto, fechaHora, estadoVisita, atendidoPor }`. **Sin** motivo, atención ni signos. |
| `GET /visitas/{id}` y las acciones | `VisitaResponse` gana `estudianteMatricula` y `estudianteNombreCompleto`. |
| `POST /visitas/{id}/atender` · `/finalizar` `{ atencionBrindada }` · `/cancelar` | Sin cambio de forma. `cancelar` → 409 si la visita ya tiene medicamentos administrados (B01). |
| `POST /visitas/{id}/administraciones` | Petición `{ medicamentoId, dosis, cantidad, alertasConfirmadas?: string[], motivoConfirmacion?: string (máx. 500) }`. **Desaparecen** `confirmarPeseAAlergia` y `motivoOverride` de la petición. |
| `GET /estudiantes/{id}/visitas` · `/administraciones` | Sin cambio (paginados, más recientes primero). |

En la **respuesta** de una administración siguen `overrideAlergia` (true solo si se confirmó una alerta de alergia) y
`motivoOverride` (con texto siempre que se confirmó alguna alerta, también las anteriores a B05). `atendidoPor` y
`usuario` son nombres de usuario. `POST /visitas` y `POST …/administraciones` **no son idempotentes**: si se pierde la
respuesta, el cliente pide comprobar si se guardó antes de repetir.

Estados: `EN_ESPERA → EN_ATENCION → ATENDIDO`; `CANCELADO` desde los dos primeros. En pantalla: «En espera», «En
atención», «Finalizada», «Cancelada».

## 3. Estudiantes (B01 a B04 → C02, C04)

- `GET /estudiantes?filtro&page&size` devuelve `Page<EstudianteResumenResponse>`:
  `{ id, matricula, nombre, apellido, carreraNombre }`. Sin tipo de sangre, cédula ni otros datos.
  `GET /estudiantes/{id}` sigue devolviendo `EstudianteResponse` completo.
- `DELETE /estudiantes/{id}` → 409 si tiene visitas registradas o figura en una campaña de donación.
- `POST` y `PUT /estudiantes/{id}/alergias`: `medicamentoId` pasa a ser **opcional** también para alergias de tipo
  `MEDICAMENTO`. 409 si el estudiante ya tiene esa alergia.
- `AlergiaEstudianteResponse` y `CondicionPreexistenteEstudianteResponse` ganan `sinReglas: boolean` (B04): `true` si
  ese antecedente no puede generar ninguna alerta (alergia de tipo `MEDICAMENTO` sin regla ni vínculo; condición sin
  regla). Hasta B04 el campo no llega y el cliente lo trata como `false`. Está en esos
  dos listados, no en los datos críticos.
- Contactos de emergencia: cada estudiante tiene sus propias filas (B01). El mismo teléfono puede estar en historias
  distintas; dentro de una misma historia → 409. Se conserva el alta en dos llamadas de enfermería; si se vincula un
  contacto que ya está en otra historia, el servidor enlaza una copia y el `contactoId` de la respuesta es otro.

## 4. Medicamentos (B03 → C04)

| Endpoint | Rol | Contrato |
|---|---|---|
| `GET /principios-activos` | ENFERMERIA, ALMACEN | `[{ id, nombre, gruposTerapeuticos: [{ id, nombre }], activo }]`, orden alfabético |
| `POST /principios-activos` | ALMACEN | `{ nombre, gruposTerapeuticosIds?: number[], sinGrupoTerapeutico?: boolean }` → 201; 409 si el nombre ya existe (sin distinguir mayúsculas). **400** si no trae ningún grupo y `sinGrupoTerapeutico` no es `true`, o si trae las dos cosas |
| `POST /medicamentos` | ALMACEN | Gana `principiosActivosIds: number[]`, **obligatorio y no vacío** (400) |
| `PUT /medicamentos/{id}/clasificacion` | ALMACEN | `{ principiosActivosIds: number[] (no vacío), tiposMedicamentoIds?: number[] }` → 200 `MedicamentoResponse`; 404 |
| `GET /medicamentos`, `GET /medicamentos/{id}` | como hoy | `MedicamentoResponse` gana `principiosActivos: [{ id, nombre }]` y `clasificado: boolean` (tiene al menos un principio activo). `tiposMedicamento` (nombres) no cambia. |

«Grupo terapéutico» es el nombre en pantalla de los actuales tipos de medicamento (`/tipos-medicamento`, tabla
`tipos_medicamento`): no se crea otra tabla. Los grupos efectivos de un medicamento son los suyos más los de sus
principios activos.

- **Por qué se exige declarar «sin grupo»:** un principio activo creado sin su grupo deja mudas las reglas por grupo, y
  ninguna alerta avisaría. `sinGrupoTerapeutico` solo valida la petición; no se guarda.
- En `…/clasificacion`, omitir `tiposMedicamentoIds` conserva los grupos del medicamento; una lista vacía los quita.
- Un principio activo no se edita ni se desactiva por la API. Un grupo que falte se corrige asignándolo al medicamento.

## 5. Alerta de existencia mínima (B06 → C09)

| Endpoint (ALMACEN) | Contrato |
|---|---|
| `GET /insumos/alertas-existencia-minima?estado` | Lista. Sin `estado`, las abiertas (`PENDIENTE` y `ATENDIDA`; primero las pendientes, luego la más reciente). |
| `POST /insumos/alertas-existencia-minima/{alertaId}/atender` | `{ nota?: string (máx. 500) }` → 200. 404 si no existe; 409 si ya está atendida o resuelta. |

```ts
type AlertaExistenciaMinima = {
  id: number; insumoId: number; insumoNombre: string; stockActual: number; stockMinimo: number; unidadMedida: string | null
  estado: 'PENDIENTE' | 'ATENDIDA' | 'RESUELTA'
  saldoAlAbrir: number; minimoAlAbrir: number; fechaApertura: string
  fechaAtencion: string | null; atendidaPor: string | null; notaAtencion: string | null; fechaCierre: string | null
}
```

El cuerpo de `/atender` puede faltar. No se listan las alertas de un artículo dado de baja (su alerta se resuelve sola).
Una sola alerta abierta por artículo. Atenderla no la quita de la lista; se resuelve sola cuando el saldo supera el
mínimo. Si vuelve a cruzarlo, se abre otra.

## 6. Mi historia clínica (B07 → C10)

Cuentas con el rol ESTUDIANTE. Ningún endpoint recibe el id del estudiante: sale de la cuenta que inició sesión.

| Endpoint | Contrato |
|---|---|
| `GET /mi-historia` | `DatosCriticosResponse`, la misma forma que `/estudiantes/{id}/datos-criticos` |
| `GET /mi-historia/visitas?page&size` | `Page<{ id, fechaHora, motivoConsulta, atencionBrindada, estadoVisita }>` |
| `GET /mi-historia/contactos` | `ContactoEstudianteResponse[]`, el principal primero y luego por nombre |
| `POST /mi-historia/contactos` · `PUT /mi-historia/contactos/{id}` | `{ nombre, telefono, email?, parentesco?, esPrincipal }` → 201 · 200 |
| `DELETE /mi-historia/contactos/{id}` | 204; 409 si es el único contacto |

403 (y fila en la bitácora) si el contacto es de otro estudiante; 404 si no existe; 409 si la cuenta no está
vinculada, si el teléfono ya está en su historia o si se quita la marca al contacto principal sin marcar otro. Una cuenta sin el rol
ENFERMERIA que pide `/estudiantes/{id}/…` recibe 403 y queda registrada, aunque el id sea el suyo (CP-05).

## 7. Reportes y bitácora (B08 → C07, C08)

- `GET /reportes/visitas-por-mes?desde=AAAA-MM&hasta=AAAA-MM` → `[{ mes, cantidad }]` (sin cambio; meses sin visitas
  con 0; no cuenta canceladas).
- `GET /reportes/medicamentos-mas-administrados?desde=AAAA-MM-DD&hasta=AAAA-MM-DD&limite=1..50` →
  `[{ medicamentoId, medicamentoNombre, administraciones, unidades, unidadMedida }]`, ordenado por **unidades**.
- `GET /auditoria`: filtros de hoy (`usuario`, `estudianteId`, `accion`, `resultado`, `recurso`, `desde`, `hasta`,
  `page`, `size`) más `rol` y `matricula`. La fila gana `estudianteMatricula: string | null`. Una matrícula inexistente
  da una página vacía. Desde B15, `rol` lleva todos los roles de la cuenta en ese momento, y el filtro `rol` busca las
  filas que contienen ese rol (§13).
- `GET /auditoria/exportacion` (mismos filtros, sin paginar) → `text/csv;charset=UTF-8` con BOM, `Content-Disposition`
  con nombre `bitacora_AAAA-MM-DD.csv`; 400 si supera 50 000 filas. Consultar o exportar la bitácora no añade filas en
  ella: solo administración puede hacerlo y no es un acceso a una historia clínica.

## 8. Requisiciones y campañas de donación, valor agregado (B09 → C11)

- `GET /ordenes-requisicion/articulos` (ENFERMERIA, ALMACEN, ADMIN; nuevo) → `[{ id, nombre, tipo, unidadMedida }]`,
  sin saldo ni mínimo. Existe porque enfermería y administración piden artículos y no pueden leer `/insumos`.
- El resto de `/ordenes-requisicion` no cambia. `POST {id}/rechazar` con `{ motivo }` obligatorio (máx. 500). Recibir una orden
  **no** mueve el saldo: almacén registra la entrada aparte, y la pantalla lo dice.
- `GET /campanias-donacion` (listado): para enfermería llegan `estudianteObjetivoId` y `estudianteObjetivoNombre`, pero
  `grupoSanguineo` y `notificaciones` van en null; el detalle por id los trae. Para administración, ningún dato del
  estudiante, ni en el listado ni en el detalle.
- `POST /campanias-donacion/{id}/rechazar` exige `{ motivo }` (400 si falta; máx. 500). Una campaña rechazada queda en
  `CANCELADA` con `motivoRechazo`. `POST /campanias-donacion` responde 200.
- `mensaje` admite 500 caracteres, lo lee administración y llega por correo a los donantes: la pantalla advierte que no
  lleve nombres ni datos de salud.
- Desde B15, `POST /campanias-donacion/{id}/aprobar` responde 409 a quien solicitó esa campaña (§13).

## 9. Migraciones Flyway (backend)

La última escrita es V24 (no existe V6). Nunca se edita una aplicada. Cada plan usa **solo** su número y sube el
conteo esperado en `data/MigracionesEncadenadasDesdeV11Test`.

El SQL de los planes **se probó el 27-dic-2026** en PostgreSQL 16: V18 a V23 sobre V1–V17, con la base vacía y con datos
conflictivos, con V18 completa y sin sus tareas recortables, y con los usuarios separados de B10. Cópialo tal cual; si
cambias algo, vuelve a probarlo.

| Versión | Plan | Contenido |
|---|---|---|
| V18 | B01 | Reparación de datos y restricciones; contactos propios por estudiante |
| V19 | B03 | Principios activos, su relación con medicamentos y grupos, alergias sin duplicados |
| V20 | B04 | `reglas_alerta` |
| V21 | B05 | `alertas_clinicas` |
| V22 | B06 | `alertas_existencia_minima` y su disparador |
| V23 | B10 | Permisos del usuario de la aplicación sobre la bitácora |
| V24 | B15 | Varios roles por usuario; `registros_auditoria.rol` admite la lista de roles |

El SQL de V24 se probó al ejecutar B15, en PostgreSQL 16, sobre V1–V23 con cuentas y filas de la bitácora ya creadas.

## 10. Bitácora

No se añaden valores a `RecursoAuditoria` ni a `AccionAuditoria` (los limita un CHECK de V13). Correspondencias nuevas:
`/mi-historia` → `DATOS_CRITICOS`; `/mi-historia/visitas` → `VISITA`; `/mi-historia/contactos` → `CONTACTO_EMERGENCIA`;
`/principios-activos` → `CATALOGO`.

## 11. Nombres que comparten varios planes

| Nombre | Qué es | Planes |
|---|---|---|
| `src/main/resources/catalogo/reglas-alerta.json` | Única fuente de las reglas de alerta | B04, B05, B11, B13 |
| `src/main/resources/catalogo/conflictos-sembrados.csv` y `data/escenario/CasoCatalogo` | Los 30 casos clínicos del criterio 3. Los diez de existencia mínima (CS-031 a CS-040) son artículos de B11 y están en la matriz de B13 | B05, B11, B13 |
| `histomed_propietario`, `histomed_app`, base `histomed_evaluacion` | Usuarios y base de la evaluación | B10, B11 |
| `pnpm evaluacion`, puerto 5173, `HISTOMED_API` | Cliente servido en la red local | B10, C12 |
| `.env.evaluacion` | **Dos archivos distintos:** el del backend lleva secretos y no se versiona; el del cliente se versiona y no lleva ninguno | B10, C12 |

## 12. Pares que se integran a la vez

Un cambio de contrato rompe al otro repositorio hasta que su par esté listo. No los separes en entregas distintas:
**B02 con C02** (listados) · **B03 con C04** (principio activo obligatorio, alergia sin medicamento) · **B05 con C06**
(confirmación de alertas) · **B06 con C09** (alertas de existencia mínima) · **B15 con C13** (roles).

## 13. Usuarios, sesión y roles (B15 → C13)

Una cuenta tiene uno o varios de los cuatro roles (D-17). Actúa con todos a la vez: sus permisos son la **unión** de los
de sus roles, sin elegir un rol activo. Se admite cualquier combinación.

`roles` es una lista de `ADMIN`, `ENFERMERIA`, `ALMACEN` y `ESTUDIANTE`, sin repetir y **siempre en ese orden**.

| Dónde | Hoy | Desde B15 |
|---|---|---|
| Cuerpo de `POST /usuarios` y `PUT /usuarios/{id}` | `rol: string` | `roles: string[]` |
| Toda respuesta de `/usuarios` (listado, detalle, alta, edición, activar y desactivar) | `rol: string \| null` | `roles: string[]` |
| `POST /auth/login`, `POST /auth/renovar`, `GET /auth/me` | `rol: string \| null` | `roles: string[]` |
| Token | `rol` y `roles` | solo `roles`, con el formato de hoy: `"ROLE_ADMIN,ROLE_ENFERMERIA"` |
| `GET /auditoria` y columna `rol` del CSV | un rol | los mismos campos: `"ADMIN,ENFERMERIA"`, o null si no había sesión |

- **`rol` desaparece** de `/usuarios` y de `/auth`: no se envía ni se acepta. Un `PUT` antiguo con `rol` recibe 400. Si se
  aceptara, borraría en silencio los demás roles de la cuenta.
- **Lista vacía en una respuesta:** solo en cuentas que se quedaron sin rol (las que eran CONSULTA). No pueden entrar.
- **Al guardar, 400:** si `roles` falta o está vacía, con `fieldErrors[].field = "roles"`; si trae un valor desconocido,
  con el motivo en `message` y sin `fieldErrors`. Un valor repetido cuenta una vez y el orden de la petición no importa.
- **Estudiante vinculado:** `estudianteId` es obligatorio si `roles` incluye `ESTUDIANTE` y no se admite si no lo incluye
  (400). Al crear una cuenta con `ESTUDIANTE`, con o sin más roles, el nombre de usuario es la matrícula. Al editarla no
  cambia nunca. Las respuestas de `/usuarios` ganan `estudianteNombre: string | null`, junto a `estudianteMatricula`: el
  nombre de la cuenta puede no ser el del estudiante, y sin él no se ve a quién está vinculada. Es identificación, no un
  dato clínico: administración ya lo ve al buscar al estudiante.
- **409 al guardar un usuario:**
  - si alguien cambia los roles de **su propia** cuenta, en cualquier sentido;
  - si alguien cambia el estudiante vinculado a su propia cuenta;
  - si el cambio deja al sistema sin una cuenta de administración activa.
- **Sesiones:** cambiar el conjunto de roles cierra las sesiones de esa cuenta. Enviar los mismos en otro orden, no.
- **Baja de un estudiante** (`DELETE /estudiantes/{id}`): si su cuenta solo tiene `ESTUDIANTE`, se desactiva, como hoy. Si
  tiene más roles, pierde `ESTUDIANTE` y el vínculo, y conserva los demás. En los dos casos se cierran sus sesiones. 409 si
  el registro es el de quien hace la petición: sería otra forma de cambiar los propios roles.
- **`POST /campanias-donacion/{id}/aprobar`:** 409 si la campaña la solicitó la misma cuenta. Se compara con
  `solicitadaPor`, que es el nombre de usuario. Rechazarla o cancelarla sí se puede.
- **Bitácora:** cada fila guarda todos los roles que la cuenta tenía **en ese momento**, separados por comas y en el orden
  de arriba. No dice con cuál de ellos actuó la persona. Las filas anteriores a V24 tienen un solo rol. El filtro `rol`
  admite uno y devuelve las filas que lo contienen.
