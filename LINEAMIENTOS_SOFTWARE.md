# Lineamientos de desarrollo del software — HistoMed UCATECI

> Versión 1.5 · 29 de diciembre de 2026 (§6, §8 y §10 precisadas con la tesis; decisiones D-03 y D-13 a D-17 resueltas) · Derivado de la tesis «Sistema de información de historias clínicas y
> dispensario médico para estudiantes de la Universidad Católica del Cibao, 2026-2027» (versión guardada el
> 13-dic-2026, 20:06).
>
> Este documento es de lectura obligatoria para cualquier persona o agente que trabaje en el backend
> (`HistoMed UCATECI`, Spring Boot) o en el cliente (`histomed-ucateci-client`, React). Traduce lo que la tesis
> promete a requisitos verificables. Si algo de lo que vas a hacer no aparece aquí, no lo hagas sin preguntar.
>
> El mismo archivo está en la raíz de los dos repositorios y en la carpeta de la tesis. Si cambias uno, copia el
> cambio a los otros dos para que sigan idénticos.

---

## 0. Reglas de uso

1. **La tesis es el contrato.** El sistema se evaluará exactamente contra lo que la tesis declara: los criterios
   de la Tabla 2, la lista de cotejo del Panel B (Anexo 5) y la matriz de casos de prueba (Anexo 7). Lo que la
   tesis no promete no suma puntos y sí añade riesgo de fallos.
2. **Orden de precedencia cuando dos fuentes chocan:**
   1. la tesis (el .docx);
   2. este documento;
   3. el `CLAUDE.md` de cada repositorio;
   4. la carpeta `docs/` de cada repositorio: en el backend, `00-vision-y-alcance.md`, `02-modelo-dominio.md`,
      `03-roadmap.md`, `planes/*` y `frontend/*`; en el cliente, `plans/*` (salvo
      `plans/tesis/`, que son los planes vigentes), `cruds/*` y `superpowers/*`. Describen
      un diseño anterior a la tesis y quedan **sustituidos** en todo lo que contradigan a este documento.
3. **No amplíes ni recortes el alcance por tu cuenta.** Un cambio de alcance obliga a cambiar la tesis, y eso lo
   decide el sustentante con su asesor. Si encuentras un conflicto o un hueco, detente, anótalo en
   [Decisiones abiertas](#11-decisiones-abiertas) y pregunta.
4. **Reglas de trabajo que se mantienen de los repositorios:**
   - nunca hagas ni planifiques un commit si el usuario no lo pide de forma explícita;
   - TDD: primero la prueba que falla, después el código mínimo, después el refactor;
   - respeta la estructura de paquetes y las convenciones del backend (`CLAUDE.md` y
     `docs/planes/_convenciones-agente.md`) y del cliente (`CLAUDE.md`), salvo donde este documento diga otra cosa;
   - ninguna tarea está terminada hasta que su verificación pasa y has visto el resultado.
5. **Nunca uses datos reales.** Ni de estudiantes, ni del personal del dispensario, ni de los participantes del
   estudio (respuestas del cuestionario, entrevistas, escala SUS). Todo dato del sistema es sintético
   ([sección 9](#9-datos-ética-y-privacidad)).

---

## 1. Contexto en una página

- **Qué es.** Una aplicación web para el dispensario médico de UCATECI (sede La Vega) que gestiona las historias
  clínicas de los estudiantes, las visitas, la administración de medicamentos y el inventario, con alertas,
  control de acceso por rol y bitácora de auditoría.
- **Para quién.** Cuatro roles: enfermería (usuario principal), almacén, administración y estudiante.
- **Cómo se construye.** Scrum adaptado a un solo desarrollador, en tres sprints de dos semanas, a partir de un
  catálogo de requisitos levantado con el personal del dispensario.
- **Cómo se evalúa.** En un entorno controlado, con datos sintéticos y sin uso en operación real. La tesis
  formula una hipótesis de trabajo: el sistema cumplirá **los ocho criterios de aceptación** de la
  [sección 6](#6-criterios-de-aceptación-lo-que-se-medirá). Si uno falla, la hipótesis no se confirma. Hay dos
  excepciones previstas: si no se logra formar el Panel B, se contrasta con los siete criterios restantes; si en
  la prueba de usabilidad participan menos de cinco personas, la conclusión es solo orientativa.
- **Objetivos específicos y su relación con el software.**

  | Objetivo | Qué pide | Qué produce el software |
  |---|---|---|
  | OE1 | Analizar el manejo actual y los requisitos de cada rol | Nada de código: produce el catálogo de requisitos que alimenta el backlog |
  | OE2 | Diseñar el modelo de datos, los roles, las reglas de alerta y las funciones | Modelo entidad-relación, catálogo de reglas, lista de verificación del diseño, matriz de trazabilidad |
  | OE3 | Construir el sistema por iteraciones con Scrum | El sistema, el registro de sprints y la matriz de trazabilidad completa |
  | OE4 | Evaluar adecuación funcional, seguridad y usabilidad | Lo que se mide en la sección 6, con la instrumentación de la sección 7 |

---

## 2. Alcance funcional (lo que el sistema DEBE hacer)

El alcance son exactamente los **ocho ítems** de la tesis (Capítulo 1, «Delimitación y alcance del estudio»).
Cada requisito lleva entre corchetes su origen: ítem del alcance (Alc), ítem del cuestionario (E), ítem de la
lista de cotejo del Panel B (A–D) o caso de prueba de ejemplo (CP). Lo que no sale literalmente de la tesis va
marcado como **(propuesta)** o remite a una decisión abierta (D-nn).

### RF-01 · Historia clínica [Alc 1 · E1 · A1]
- Enfermería crea y actualiza la historia clínica de cada estudiante con: **tipo de sangre, alergias,
  condiciones preexistentes y contactos de emergencia**.
- **Una sola historia clínica por estudiante**: el reglamento técnico define el expediente como un conjunto
  único de información.
- La historia toma como referencia la historia clínica orientada por problemas, **sin** lista de problemas
  (exclusión expresa de la tesis).
- Las alergias se eligen de un **catálogo** o lista, no de texto libre [D4]. Las condiciones preexistentes
  también, porque las reglas de alerta las necesitan codificadas (derivado de RF-06).
- Los formularios validan los campos obligatorios antes de guardar y los señalan [C6, D6].
- Solo se piden los datos de salud necesarios para la atención [B7]; ver la regla de minimización en RNF-07.
  La tesis menciona «antecedentes» en la estructura mínima de la historia; se tratan como condiciones
  preexistentes (decisión D-12).

### RF-02 · Consulta inmediata de los datos críticos [Alc 1 · E1 · C1 · C2]
- Los cuatro **datos críticos** (tipo de sangre, alergias, condiciones preexistentes y contactos de emergencia)
  se ven en la **primera pantalla** de la historia clínica [C1]; (propuesta) sin pestañas ni desplazamiento, con
  todos los contactos de emergencia y no solo uno.
- La búsqueda de estudiantes funciona **por nombre y por matrícula** [C2].
- El camino búsqueda → datos críticos debe ser el más corto posible: este recorrido se cronometra y su mediana
  debe ser **≤ 5 s** (criterio 6). Ver la instrumentación obligatoria en la [sección 7](#7-instrumentación-que-el-software-debe-traer-para-la-evaluación).

### RF-03 · Registro de visitas [Alc 2 · E2 · A2]
- Enfermería registra cada visita con **fecha, motivo y atención brindada**.
- El formulario completa solo los datos ya conocidos, como el estudiante y la fecha [D2].
- El historial de visitas de un estudiante se recupera con rapidez [D1].
- El registro sigue el orden de la atención en el dispensario [D5], tal como quede documentado en el catálogo de
  requisitos (la entrevista pregunta por ese flujo). Orden provisional (propuesta): buscar estudiante → ver datos
  críticos → registrar visita → administrar medicamento.

### RF-04 · Administración de medicamentos [Alc 3 · E3 · A3]
- Se registra **qué medicamento se administró, a quién, cuándo y por quién** (trazabilidad de los medicamentos),
  asociado al estudiante **y a la visita**.
- El medicamento se elige de un catálogo [D4]. Cada medicamento del catálogo debe tener su **principio activo** y
  su **grupo terapéutico**, porque las reglas de alerta se expresan en esos términos (RF-06).
- Enfermería recupera con rapidez los **medicamentos administrados previamente** al estudiante [D1].
- Toda administración pasa por la evaluación de reglas de RF-06 antes de guardarse.
- La administración genera un **movimiento de salida trazable con la cantidad real** administrada (D-04,
  resuelta).

### RF-05 · Inventario con existencias mínimas [Alc 4 · E5 · E6 · A4 · A6]
- Almacén registra **movimientos de entrada y salida** y el sistema calcula el **saldo** de cada artículo.
- El saldo debe coincidir siempre con el esperado a partir de los movimientos (criterio 2: 100 %). Los
  movimientos se registran en una transacción; nunca queda un saldo a medias.
- Cada artículo tiene una **existencia mínima** configurable. Cuando el saldo es **igual o inferior** a ella, el
  sistema genera una **alerta de reposición dirigida a almacén**. Almacén debe poder **atenderla** (es una de sus
  tareas en la prueba de usabilidad), así que la alerta se guarda con su estado (propuesta).
- **Sin control de lotes ni de fechas de vencimiento** (exclusión f de la tesis).
- La tesis menciona la rotación de existencias como un índice calculado a partir de los movimientos, sin
  incluirla en el alcance; si se muestra o no es la decisión D-11.

### RF-06 · Alertas clínicas [Alc 5 · E4 · A5 · C5 · CP-01]
- Las alertas se generan a partir de un **catálogo de reglas** que relaciona cada **alergia** o **condición
  preexistente** con los **principios activos o grupos terapéuticos contraindicados**.
- Se evalúan **al registrar una visita y al administrar un medicamento** (D-03, resuelta). Al registrar la visita de
  un estudiante con alergias o condiciones que tienen reglas, la alerta muestra esos antecedentes y lo
  contraindicado, se confirma con un clic y queda guardada. Al administrar se evalúa de nuevo cada medicamento, y la
  confirmación exige un motivo; ninguna administración se guarda sin pasar por las reglas. Un medicamento sin
  principio activo registrado también genera una alerta, porque no se pudo evaluar (D-13).
- La alerta se **distingue visualmente** y **exige una confirmación explícita** para continuar [C5].
  (Propuesta) La confirmación queda registrada: quién, cuándo y qué alerta.
- Debe dispararse en el **100 %** de los conflictos sembrados de alergia y de condición preexistente. En los casos
  sin conflicto, la tesis solo informa como dato descriptivo el porcentaje de alertas indebidas; aun así, una
  alerta indebida es un defecto que conviene evitar.
- El catálogo de reglas lo elabora el sustentante a partir de una fuente farmacológica de referencia y lo
  **valida enfermería durante el diseño (semanas 3–4)**, antes de construir las alertas. La validación es una
  actividad del estudio, no una función del sistema: el catálogo validado se carga como datos semilla, cada regla
  con su `RG-nnn` y la referencia a la evidencia de su validación. Si las reglas pueden editarse dentro del
  sistema, y cómo se revalidan después, es la decisión D-10.

### RF-07 · Usuarios y roles [Alc 6 · E7 · A7 · D3]
- Exactamente **cuatro roles**: `ENFERMERIA`, `ALMACEN`, `ADMIN` (administración) y `ESTUDIANTE`. El nombre
  técnico `ADMIN` se conserva y equivale a administración; `CONSULTA` se reemplaza por `ESTUDIANTE` (decisión
  del 13-dic-2026). **No hay otros roles** en la versión evaluada.
- Cada usuario tiene **uno o varios** de esos roles, en cualquier combinación. Actúa con todos a la vez: sus permisos
  son la **unión** de los de sus roles, sin elegir un rol activo (D-17). La cuenta con el rol `ESTUDIANTE` queda
  vinculada 1:1 a su registro de estudiante.
- Administración **gestiona usuarios y permisos**. Interpretación adoptada (propuesta): crear, editar y desactivar
  usuarios y asignarles o cambiarles los roles; la matriz rol–permiso de la sección 3 es fija en el código. Sin
  autorregistro (ver D-07). **Nadie cambia los roles de su propia cuenta**: lo hace otra persona de administración
  (D-17). Por eso nadie da de baja su propio registro de estudiante: lo hace otra persona de enfermería.
- Cada usuario ve un menú adaptado a las tareas de sus roles [D3]. Los permisos de cada rol están en la
  [sección 3](#3-matriz-de-roles-y-permisos).

### RF-08 · Bitácora de auditoría [Alc 7 · E8 · B3 · B4 · CP-03 · CP-04 · CP-05]
- Registra automáticamente **qué usuario consulta o modifica cada historia clínica, qué acción realiza y en qué
  momento**, **incluidos los intentos de acceso denegados**.
- Registra también **todo intento denegado sobre cualquier función** (usuario, recurso, acción, fecha y hora). El
  escenario de prueba exige que los intentos no autorizados de los cuatro roles queden «todos registrados en la
  bitácora», y los de enfermería, que sí puede abrir historias, serán por fuerza sobre inventario, reportes,
  bitácora o usuarios.
- Cuenta como consulta cualquier lectura del contenido de una historia clínica: la vista de datos críticos, la
  historia completa, el historial de visitas y de medicamentos, y la consulta que hace el estudiante de su propia
  historia.
- Cada registro guarda **todos los roles que tenía la cuenta en ese momento** (D-17). No dice con cuál de ellos actuó.
- **Nadie puede modificarla ni borrarla**, ni siquiera administración, ni desde la API ni desde la base de datos
  con el usuario de la aplicación (RNF-04). No usa borrado lógico.
- Administración la consulta. (Propuesta) Con filtros por usuario, estudiante, acción y rango de fechas.

### RF-09 · Reportes consolidados [Alc 8 · E9 · A8]
- Para administración: **volumen de visitas por mes** y **medicamentos más administrados**, por periodo.
- Datos agregados, sin identificar a ningún estudiante.
- Son los dos reportes que promete la tesis. Otros reportes no forman parte de la versión evaluada.

### RF-10 · Módulo de consulta del estudiante [Alc 6 · E10 · B2 · B8 · CP-05]
- El estudiante **inicia sesión** y consulta **solo su propia historia**: tipo de sangre, alergias, condiciones
  preexistentes, contactos de emergencia e historial de visitas.
- Con el rol de estudiante, su **única** acción de escritura es **actualizar sus propios contactos de emergencia**. No
  puede modificar sus datos clínicos.
- Cualquier intento de ver la historia de otro estudiante se deniega y queda en la bitácora, salvo que la cuenta tenga
  además el rol de enfermería. Quien tiene los dos atiende como enfermería, también en su propia historia, y cada acceso
  queda en la bitácora (D-17).

---

## 3. Matriz de roles y permisos

Fuente: Capítulo 1, párrafo «Los permisos por rol son los siguientes». Lo que no figura como permitido está
**denegado** (mínimo privilegio). Cada celda «No» es candidata a caso de prueba de acceso no autorizado
(criterio 4: al menos cinco intentos por rol).

La tabla es por rol. Una cuenta con varios puede hacer lo que permita **cualquiera** de ellos, y nada más (D-17). Una
celda «No» dice que ese rol no da el permiso, no que la persona no pueda tenerlo por otro: por eso los casos de acceso
denegado se hacen con cuentas de un solo rol.

| Función | Enfermería | Almacén | Administración | Estudiante |
|---|---|---|---|---|
| Registrar un estudiante (datos de identificación) (D-07) | Sí | No | No | No |
| Seleccionar un estudiante por nombre o matrícula, sin datos clínicos, para vincular su cuenta (D-07) | No | No | Sí | No |
| Buscar estudiantes y ver datos críticos | Sí | No | No | Solo los suyos |
| Crear y actualizar historia clínica | Sí | No | No | No |
| Actualizar contactos de emergencia | Sí | No | No | Solo los suyos |
| Registrar visitas y ver el historial | Sí | No | No | Solo ver el suyo |
| Administrar medicamentos (con alertas) | Sí | No | No | No |
| Consultar el catálogo de medicamentos | Sí | Sí | No | No |
| Crear artículos de inventario y fijar su existencia mínima | No | Sí | No | No |
| Registrar entradas y salidas de inventario | No | Sí | No | No |
| Ver saldos y atender alertas de existencia mínima | No | Sí | No | No |
| Editar reglas de alerta en el sistema (D-10) | Por decidir | No | No | No |
| Ver reportes consolidados | No | No | Sí | No |
| Consultar la bitácora | No | No | Sí | No |
| Gestionar usuarios y roles | No | No | Sí | No |
| Mantener catálogos de carreras y seguros (D-08) | Sí | No | No | No |
| Abrir el carné de emergencia con QR (valor agregado) | Sí | No | No | No |
| Gestionar campañas de donación (valor agregado): crear, cerrar, cancelar | Sí | No | No | No |
| Aprobar o rechazar campañas de donación (valor agregado) | No | No | Sí | No |
| Crear y consultar órdenes de requisición (valor agregado) | Sí | Sí | Sí | No |
| Aprobar, rechazar y recibir órdenes de requisición (valor agregado) | No | Sí | Sí | No |

Notas:
- **El rol de administración no abre historias clínicas.** La tesis le asigna reportes, bitácora y usuarios; los
  reportes son agregados. Si el dispensario necesita otra cosa, es un requisito nuevo del catálogo (decisión D-05). Quien
  cumple las dos funciones recibe además el rol de enfermería, se lo da otra persona de administración, y sus accesos
  quedan en la bitácora (D-17).
- Las filas de registro y selección de estudiantes, catálogo de medicamentos, artículos de inventario y reglas
  de alerta no aparecen literalmente en la tesis: se derivan de RF-01, RF-04, RF-05, RF-06 y de la exclusión (d),
  que impide importar estudiantes del sistema académico. Confírmalas con el catálogo de requisitos.
- La autorización se aplica **en el backend**. Ocultar un botón en el cliente no cuenta como control de acceso.

---

## 4. Requisitos no funcionales

| ID | Requisito | Origen |
|---|---|---|
| RNF-01 | Aplicación web cliente-servidor con capas separadas de presentación, aplicación y datos. | Cap. 2 y 3 |
| RNF-02 | Gestor relacional con integridad referencial, restricciones de unicidad, transacciones y SQL (PostgreSQL cumple). | Cap. 2 y 3 |
| RNF-03 | Herramientas de código abierto, sin costo de licencia. El escenario de prueba corre en un **servidor de pruebas local**. | Cap. 3, Tabla 5 |
| RNF-04 | Bitácora inmutable: sin endpoints de edición o borrado, y con la base de datos impidiendo `UPDATE`/`DELETE` sobre la tabla (permisos del usuario de la aplicación o disparador). Debe poder demostrarse al Panel B con la tabla de usuarios y permisos. | B3, B4, Anexo 5 |
| RNF-05 | Contraseñas almacenadas con una función hash con sal (por ejemplo, **bcrypt o Argon2**); nunca se devuelven por la API ni se muestran en pantalla. (Propuesta) Tampoco se escriben en los registros técnicos. | B5 |
| RNF-06 | **Cierre automático de sesión tras inactividad** (valor configurable; ver decisión D-06). (Propuesta) Además, un vencimiento acotado del token. | B6 |
| RNF-07 | **Minimización de datos de salud**: la historia clínica solo pide lo necesario para la atención (los cuatro datos críticos, visitas y medicamentos). Cualquier otro dato de salud necesita un requisito del catálogo con su fuente; si no lo tiene, sale de la versión evaluada. | B7, Ley No. 172-13 |
| RNF-08 | Mensajes de error que dicen **cómo corregir** el problema, en español claro. | C3 |
| RNF-09 | Navegación y **terminología consistentes** en todos los módulos (ver glosario de interfaz en la sección 12). | C4 |
| RNF-10 | Campos obligatorios señalados, validación antes de guardar e indicación del paso siguiente. | C6, D6 |
| RNF-11 | **Entidades y campos con nombres y semántica compatibles con HL7 FHIR R5**: cada entidad del modelo entidad-relación se corresponde con el recurso que le asigna la Tabla 1 de la tesis (ver abajo). No se implementa una API FHIR ni integración alguna. | D7, Tabla 1 |
| RNF-12 | Rendimiento suficiente para que la consulta de datos críticos quepa holgadamente en 5 s de tarea humana. Presupuesto recomendado (no está en la tesis): búsqueda y panel de datos críticos en menos de 1 s cada uno con el volumen del escenario sintético. | Criterio 6 |
| RNF-13 | Secretos (base de datos, JWT, correo) solo en variables de entorno; nunca en el repositorio. | Convención del repo |

### Mapeo a HL7 FHIR R5 (Tabla 1 de la tesis)

| Entidad del sistema | Recurso FHIR R5 |
|---|---|
| Estudiante | Patient |
| Visita al dispensario | Encounter |
| Historia clínica | Composition / Condition / AllergyIntolerance / Observation (tipo de sangre) / Patient.contact (contactos de emergencia) |
| Medicamento administrado | MedicationAdministration |
| Inventario de medicamento | Medication / InventoryItem / InventoryReport |
| Alerta de alergia o condición / existencia mínima | DetectedIssue con AllergyIntolerance o Condition / Flag o Task |
| Rol y permiso | Practitioner / PractitionerRole (personal); Patient (rol estudiante); Permission (reglas de acceso) |
| Bitácora de auditoría | AuditEvent |

Mantén un documento de correspondencia entidad → recurso (y, donde aplique, campo → elemento) que el Panel B
pueda revisar junto con el modelo entidad-relación. Son `tesis/correspondencia-fhir.md` y
`tesis/modelo-entidad-relacion.md`, en el backend.

(Propuesta) Para que D7 se cumpla sin huecos y para que almacén pueda atender las alertas, el modelo incluye
como entidades persistentes la alerta clínica (DetectedIssue), la alerta de existencia mínima con su estado (Flag
o Task) y el rol con sus permisos (PractitionerRole / Permission), y el tipo de sangre se modela de forma
mapeable a Observation.

---

## 5. Fuera de alcance (no se construye en la versión evaluada)

**Exclusiones explícitas de la tesis:**
- (a) servicios de psicología;
- (b) gestión de citas médicas;
- (c) facturación;
- (d) integración con el sistema académico institucional o con cualquier otro sistema;
- (e) respaldos y firma electrónica (a cargo de la infraestructura institucional);
- (f) **control de lotes y fechas de vencimiento** de medicamentos (queda como trabajo futuro).

**Tampoco forman parte del alcance** (no figuran entre los ocho ítems):
- el rol `CONSULTA` o cualquier rol distinto de los cuatro (`CONSULTA` se reemplaza por `ESTUDIANTE`);
- reportes distintos de los dos de RF-09 y paneles analíticos adicionales;
- clasificación ABC/VED del inventario, arquitectura en la nube, salud móvil y analítica (la tesis los deja como
  horizonte). El hospedaje temporal opcional para demostraciones que prevé el presupuesto sí está permitido; la
  evaluación se hace en el servidor de pruebas local;
- copias de respaldo, registro informatizado de firmas y plazos de conservación del expediente (5 y 10 años):
  la tesis los «considera en el diseño», pero no los implementa. El diseño no debe impedirlos.

**Código que ya existía fuera de alcance (decisión D-02, resuelta el 13-dic-2026):**
- **Se elimina:** lotes, fechas de vencimiento, FEFO, alertas de vencimiento y trazabilidad por lote (exclusión f).
  El saldo es la suma de los movimientos.
- **Se conserva como valor agregado:** órdenes de requisición, campañas de donación con envío de correos y carné
  de emergencia con QR. El carné **exige una sesión de enfermería** y cada apertura queda en la bitácora. Las
  requisiciones y las campañas tienen sus pantallas en el cliente (D-15). Estas funciones no deben alterar los datos del escenario de prueba ni los criterios de aceptación, y conviene
  mencionarlas en la tesis como valor agregado (con el asesor).
- **Se conservan sin cambios** los datos de seguro, médico de referencia, medicamentos habituales y signos
  vitales; la historia clínica muestra primero los datos críticos (riesgo asumido frente a B7).

**Requisitos nuevos del trabajo de campo:** entran al catálogo y pueden construirse si caben en los ocho ítems del
alcance y no chocan con las exclusiones. Si no caben, deciden el sustentante y el asesor.

---

## 6. Criterios de aceptación (lo que se medirá)

Son los de la Tabla 2 de la tesis. Operacionalizan la hipótesis: **deben cumplirse todos**. Los umbrales de
90 %, 5 s y 85 % están pendientes de validación con el asesor; una vez aprobados, **no se modifican** después de
ejecutar las pruebas.

| # | Dimensión | Indicador | Criterio |
|---|---|---|---|
| 1 | Adecuación funcional | % de casos funcionales superados | ≥ 90 % y **ningún fallo crítico** |
| 2 | Inventario | % de artículos cuyo saldo coincide con el esperado tras cinco movimientos | 100 % |
| 3 | Alertas | % de conflictos sembrados (alergia, condición preexistente, existencia mínima) que generan alerta | 100 %, cero omitidas |
| 4 | Seguridad | % de intentos de acceso no autorizado bloqueados, por rol (incluido estudiante) | 100 % |
| 5 | Responsabilidad | % de accesos de prueba a historias registrados en la bitácora con usuario, acción y fecha | 100 % |
| 6 | Eficiencia (ISO 9241-11) | Mediana de segundos para que enfermería vea los cuatro datos críticos | ≤ 5 s |
| 7 | Satisfacción (ISO 9241-11) | Media de la escala SUS de todo el personal participante | ≥ 68 |
| 8 | Valoración experta | % de los 29 ítems de la lista de cotejo del Panel B cumplidos | ≥ 85 % |

**Fallo crítico** (definición de la tesis): defecto que impide completar una función del alcance, altera o pierde
datos clínicos o de inventario, omite una alerta o permite un acceso no autorizado. Un solo fallo crítico hace
fallar el criterio 1 aunque se supere el 90 % de los casos.

### Escenario de prueba (Capítulo 3, «Procesamiento y análisis de datos»)

| Componente | Contenido mínimo |
|---|---|
| Casos funcionales | ≥ 20, repartidos entre las funciones del alcance, **incluidos los reportes** |
| Inventario | 5 movimientos de entrada y salida por cada uno de ≥ 5 artículos |
| Alertas | 5 conflictos sembrados por tipo (alergia, condición preexistente, existencia mínima) + ≥ 5 casos sin conflicto por tipo |
| Seguridad y bitácora | ≥ 5 intentos de acceso no autorizado por cada uno de los 4 roles + 5 accesos autorizados a historias por cada rol con permiso (enfermería; estudiante sobre la suya), todos en la bitácora |
| Eficiencia | ≥ 10 consultas cronometradas de enfermería, con casos sintéticos **nuevos** que no se mostraron en las revisiones de sprint |

Reglas que afectan al desarrollo:
- Los casos de prueba se derivan del **catálogo de requisitos**, no de las historias de usuario, y se
  **congelan con fecha y versión al cierre del diseño (semana 4)**.
- En la semana 11 se ejecutan completos sobre la versión final. **Una función no entregada cuenta como caso no
  superado.**
- Los intentos y los accesos por rol se hacen con **cuentas de un solo rol**, y las del escenario siguen siendo así
  (D-17): con varios roles no se sabría cuál se está probando.
- Cada caso se documenta con una evidencia (captura de pantalla o registro del sistema) asociada a su fila de la
  matriz. El ingeniero de software del Panel B revisa una muestra.

### Tareas de la prueba de usabilidad (Anexo 7)

El sistema debe permitir completar, **sin ayuda**, estas tareas por rol:

| Rol | Tareas |
|---|---|
| Enfermería | Consultar los datos críticos de un estudiante; registrar una visita; administrar un medicamento que genera una alerta de alergia |
| Almacén | Registrar una entrada de inventario; registrar una salida; atender una alerta de existencia mínima |
| Administración | Generar el reporte mensual; consultar la bitácora; crear un usuario con su rol |

Las tareas de cada rol se hacen con una cuenta que solo tiene ese rol (D-17). Se ejecutan en el orden indicado. Una
tarea es exitosa cuando la persona la completa sin ayuda y el
sistema muestra el resultado esperado. Los estudiantes no participan en la prueba de usabilidad; su módulo se
verifica con pruebas funcionales y de acceso, y con el ítem B2 del Panel B.

### Protocolo de cronometraje (Anexo 7)
- Cada persona de enfermería hace primero la misma consulta de práctica, sin cronometrar, con un caso que no se
  reutiliza.
- Después se hacen al menos 10 consultas en total, el mismo número por persona, con casos nuevos asignados por
  sorteo.
- El tiempo va desde que se inicia la búsqueda del estudiante hasta que se ven los cuatro datos críticos.
- Los datos sintéticos deben incluir, por tanto, un caso de práctica común y al menos 10 casos
  nuevos para la medición.

### Lista de cotejo del Panel B (Anexo 5, 29 ítems)

Diseña pensando en estos ítems; cada uno es un punto del criterio 8.
- Un ítem cuenta como cumplido solo si lo marca así **la mayoría de los expertos que lo evalúan, con un mínimo de
  dos**. Un experto puede declarar un ítem fuera de su perfil.
- El 85 % de 29 exige **25 ítems cumplidos**: solo pueden fallar cuatro.
- Los tres perfiles son ingeniería de software, clínico y seguridad de la información. Prepara para B3–B6 y D7
  evidencias que pueda comprobar en pantalla una persona no especialista, para que al menos dos expertos puedan
  evaluarlos.

- **A. Adecuación funcional:** A1 historia clínica con los cuatro datos · A2 visitas con fecha, motivo y atención ·
  A3 administración asociada a estudiante y visita · A4 entradas, salidas y saldo · A5 alerta de alergia o
  condición al registrar visita y al administrar · A6 alerta de existencia mínima · A7 usuarios con los cuatro
  roles · A8 reportes de visitas por mes y medicamentos más administrados.
- **B. Seguridad y protección de datos:** B1 cada rol solo accede a lo autorizado · B2 el estudiante solo ve su
  historia · B3 la bitácora registra usuario, acción y fecha · B4 nadie modifica ni borra la bitácora ·
  B5 contraseñas con bcrypt o Argon2, nunca en pantalla · B6 cierre de sesión por inactividad · B7 solo los
  datos de salud necesarios · B8 el estudiante actualiza sus contactos, no sus datos clínicos.
- **C. Capacidad de interacción:** C1 datos críticos en la primera pantalla · C2 búsqueda por nombre y matrícula ·
  C3 errores que dicen cómo corregir · C4 navegación y terminología consistentes · C5 alertas visibles con
  confirmación explícita · C6 validación de obligatorios antes de guardar.
- **D. Calidad del registro clínico (Cahill et al., 2025):** D1 búsqueda rápida de visitas y medicamentos previos ·
  D2 autocompletado de estudiante y fecha · D3 menú por rol · D4 catálogos para alergias y medicamentos ·
  D5 flujo en el orden de la atención · D6 obligatorios señalados y paso siguiente · D7 correspondencia con FHIR
  según la Tabla 1.

---

## 7. Instrumentación que el software debe traer para la evaluación

Estas piezas no son funciones del alcance ni las evalúa el Panel B: sirven para medir los criterios. El punto 1
sale de la tesis; los demás son **propuestas de estos lineamientos** para que la medición sea fiable y repetible.

1. **Marcas de tiempo de la consulta cronometrada (tesis, Anexo 7).** El tiempo se obtiene «de las marcas de
   tiempo que registra el sistema al iniciar la búsqueda y al mostrar los cuatro datos críticos o, si no están
   disponibles, de la grabación de la pantalla». Implementación propuesta en el cliente:
   - inicio: el primer carácter escrito en el buscador de estudiantes (o la acción que se defina como inicio);
   - fin: el momento en que el panel con los **cuatro** datos críticos queda visible con datos cargados;
   - la duración calculada en el propio cliente (para evitar desfases de reloj) y el identificador del caso
     sintético.

   Para identificar a la persona se usa **solo su código de participante**: la tesis registra al personal sin
   identificadores directos, así que la evaluación se hace con cuentas seudónimas. Estos registros se guardan
   aparte de la bitácora, se pueden exportar (CSV), no contienen datos de salud y se activan solo durante la
   evaluación.
2. **Generador de datos sintéticos reproducible** (semilla fija) que cree estudiantes, historias, alergias,
   condiciones, medicamentos con principio activo y grupo terapéutico, artículos con existencias mínimas,
   reglas de alerta, usuarios de los cuatro roles (incluidas cuentas de estudiante) y **todos los componentes
   del escenario de prueba** de la sección 6.
   - Debe producir **dos conjuntos disjuntos**: uno para demostraciones y revisiones de sprint, y otro para la
     evaluación. Los casos cronometrados no se muestran al personal del dispensario antes de la sesión de
     usabilidad (la tesis exige que sean nuevos y no mostrados en las revisiones de sprint). Las pruebas
     funcionales y el Panel B de la semana 11 sí usan el escenario de evaluación.
   - Debe poder **restablecer** la base al estado inicial del escenario para repetir pruebas.
3. **Exportación de la bitácora** (CSV) con filtros, para contar los accesos registrados (criterio 5).
4. **Evidencia por caso de prueba**: registro del sistema o captura asociada al ID del caso (esto sí lo pide la
   tesis).
5. **Material para el Panel B** (lo pide el Anexo 5): modelo entidad-relación actualizado, tabla de usuarios y
   permisos sobre la bitácora y acceso al sistema con los datos sintéticos del escenario de prueba. Se añade la
   correspondencia con FHIR para el ítem D7.

---

## 8. Proceso de desarrollo

### Sprints (Tabla 4 de la tesis)

| Semanas | Contenido |
|---|---|
| Fase previa | Panel A, ética, autorización, prueba piloto (sin código) |
| 1–2 | Análisis: cuestionario, entrevistas, revisión documental → **catálogo de requisitos validado** |
| 3–4 | Diseño: modelo de datos, roles, funciones, catálogo de reglas validado por enfermería, lista de verificación, backlog priorizado; el Panel A revisa el catálogo de conflictos sembrados y la matriz de casos de prueba; **se congela la matriz de casos** |
| 5–6 | **Sprint 1:** historia clínica (cuatro datos críticos), usuarios con roles, autenticación y bitácora |
| 7–8 | **Sprint 2:** visitas, administración de medicamentos y alertas de alergias y condiciones |
| 9–10 | **Sprint 3:** inventario con alertas de existencia mínima, reportes y módulo del estudiante; matriz de trazabilidad completa |
| 11 | Pruebas funcionales y de acceso por rol; evaluación del Panel B |
| 12 | Prueba de usabilidad (cronometraje y SUS); procesamiento de datos |
| 13–14 | Redacción de los Capítulos 4 y 5; devolución al dispensario |

### Scrum adaptado
- El dueño del producto es la persona responsable del dispensario (o el asesor si no está disponible): **solo
  esa persona prioriza el backlog y acepta o rechaza incrementos.** Un agente nunca da un incremento por
  aceptado.
- El sustentante es Scrum Master y desarrollador. El scrum diario se sustituye por un **registro de avance**.
- Cada sprint tiene planificación, revisión con el personal y retrospectiva. **En las revisiones no se ensayan
  las tareas que después se cronometran**; usa solo el conjunto de datos de demostración.

### Definición de Terminado (tesis)
Una historia de usuario está terminada cuando:
1. su código está integrado;
2. supera sus criterios de aceptación y sus casos de prueba;
3. queda vinculada en la matriz de trazabilidad.

Para los agentes se añade: pruebas automáticas del backend en verde con la salida observada (el cliente no las lleva,
D-16: sus casos se comprueban en el navegador), `pnpm lint` y `pnpm build` en verde en el cliente, autorización verificada en el
backend para cada rol (y para una cuenta con varios, si cambian los permisos) y, si toca historias clínicas, lecturas y
escrituras registradas en la bitácora.

### Trazabilidad e identificadores
Usa identificadores estables y referencialos en planes, pruebas y mensajes:

| Prefijo | Qué es |
|---|---|
| `RQ-nnn` | Requisito del catálogo (con rol, fuente y prioridad) |
| `HU-nnn` | Historia de usuario |
| `CP-01`, `CP-02`… | Caso de prueba de la matriz del Anexo 7 (formato del anexo; tres dígitos si pasan de 99) |
| `RG-nnn` | Regla de alerta del catálogo |
| `CS-nnn` | Conflicto sembrado |
| `Alc 1–8` | Ítem del alcance |

La matriz de trazabilidad vincula cada requisito con: **fuente** (entrevista, cuestionario, revisión documental
o antecedentes y marco teórico), **entidad** del modelo, **rol** autorizado, **historia de usuario**, **sprint**,
**ítem del alcance** y **caso de prueba**. Indicadores de V3 que salen de ella: 8 de 8 ítems del alcance
cubiertos; 100 % de requisitos trazados; ≥ 90 % de historias terminadas y 100 % de las de prioridad alta;
100 % de historias terminadas vinculadas a un ítem del alcance y a un caso de prueba; 100 % de las reglas de
alerta validadas por enfermería. Las historias de prioridad alta al cierre de la semana 4 son la línea base de V3.

### Catálogo preliminar de requisitos
Hasta que exista el catálogo validado de la semana 2, el catálogo preliminar es la sección E del cuestionario
(Anexo 1), que coincide con el alcance:

| Ítem | Requisito preliminar | RF |
|---|---|---|
| E1 | Consultar en una sola pantalla los cuatro datos críticos | RF-01, RF-02 |
| E2 | Registrar cada visita con fecha, motivo y atención brindada | RF-03 |
| E3 | Registrar los medicamentos administrados a cada estudiante | RF-04 |
| E4 | Alerta de alergia o condición al registrar visita o administrar medicamento | RF-06 |
| E5 | Registrar entradas y salidas del inventario y conocer el saldo | RF-05 |
| E6 | Alerta cuando las existencias sean iguales o inferiores a la existencia mínima | RF-05 |
| E7 | Restringir el acceso según el rol | RF-07 |
| E8 | Registrar quién consulta o modifica cada historia y cuándo | RF-08 |
| E9 | Reportes mensuales de visitas y de medicamentos administrados | RF-09 |
| E10 | El estudiante consulta su historia y actualiza sus contactos de emergencia | RF-10 |

Un requisito nuevo que surja del trabajo de campo (ítem E11, entrevistas o revisión documental) entra al
catálogo con su fuente y su prioridad, y solo entonces puede construirse, siempre que quepa en el alcance
(sección 5).

Reglas del catálogo que afectan al backlog:
- Un requisito preliminar queda validado con una **mediana ≥ 4** en la sección E del cuestionario. Uno surgido de
  las entrevistas o de la revisión documental queda validado cuando se aprueba en la sesión de validación, con
  acta.
- **Prioridad alta:** mediana igual a 5 (imprescindible) en la sección E, o calificado como imprescindible por el
  dueño del producto. La clasificación se cierra al final de la semana 4; las repriorizaciones posteriores se
  anotan en el registro de sprints.
- El catálogo tiene requisitos para los cuatro roles; los del estudiante, que no participa en el levantamiento,
  citan la entrevista, el ítem E10 o los antecedentes.

### Artefactos que hay que mantener
Propuesta de ubicación: carpeta `tesis/` en la raíz del repositorio del backend (no dentro de `docs/`, que está
en `.gitignore`).
- catálogo de requisitos;
- modelo entidad-relación y correspondencia con FHIR;
- lista de verificación del diseño (los ocho ítems del alcance contra entidad, rol y función);
- matriz de trazabilidad;
- product backlog con prioridades e historias de usuario con criterios de aceptación;
- registro de sprints y registro de avance (con fechas reales, sin retroactivos);
- catálogo de reglas de alerta con su estado de validación;
- catálogo de conflictos sembrados;
- matriz de casos de prueba (versión congelada en la semana 4 y versión ejecutada en la semana 11);
- nota de decisiones de diseño (respaldos, firmas, conservación, minimización y consentimiento);
- tabla de permisos sobre la bitácora, para el Panel B;
- cruces entre V1, V2 y V3, para el Capítulo 4.

`tesis/README.md` explica qué es cada artefacto y quién rellena cada columna.

---

## 9. Datos, ética y privacidad

- **Solo datos sintéticos** en el sistema, en las pruebas y en las capturas. No uses nombres, matrículas ni datos
  de salud reales, ni «datos de ejemplo» copiados de expedientes.
- **Nada del estudio entra en los repositorios:** ni respuestas del cuestionario, ni transcripciones o notas de
  entrevistas, ni escalas SUS, ni consentimientos. Esos datos los custodian solo el sustentante y el asesor.
- Los registros técnicos (logs) no deben contener datos de salud ni contraseñas.
- El marco legal es la Ley No. 172-13 (protección de datos personales; los datos de salud son sensibles) y el
  Reglamento técnico para la gestión del expediente clínico (2023). Del reglamento entran al alcance el acceso
  restringido, la base de datos relacional y el registro de consultas y modificaciones. Las copias de respaldo
  y el registro informatizado de firmas se consideran en el diseño, pero no se implementan.

---

## 10. Estado del código frente a la tesis (28-dic-2026)

Foto de la rama `dev` de los dos repositorios, con la adaptación (etapas 0 a 13) ya fusionada; la suite del backend
tiene, tras los planes B01 a B13 y B15, 130 clases y 3173 pruebas en verde. El 27-dic-2026 se comparó de nuevo con la tesis, ítem por ítem, y
varias filas que decían «Cumple» se corrigieron. Lo que falta está repartido en planes ejecutables: en el backend,
`tesis/planes/00-indice.md`; en el cliente, `docs/plans/tesis/00-indice.md`. **Verifica cada punto antes de actuar**:
el código puede haber cambiado.

### Advertencias generales
- El código se construyó entre julio y septiembre de 2026 con el diseño anterior, **antes** del levantamiento de
  requisitos que la tesis sitúa en las semanas 1–2, y se adaptó a este documento en diciembre de 2026. La tesis
  describe la construcción en tres sprints a partir del catálogo validado y no menciona un código previo.
  Trátalo como **base técnica previa**: el registro de sprints debe reflejar con fechas reales qué se hizo y
  cuándo, sin retroactivos. Cómo declararlo en la tesis es la decisión D-09.
- `docs/03-roadmap.md` (backend) y los planes de `docs/` de los dos repositorios, salvo `docs/plans/tesis/` del
  cliente, describen el diseño anterior: no los uses como estado del proyecto.
- En el backend, `docs/` está en `.gitignore`: un archivo nuevo ahí no se versiona; los 16 anteriores a esa regla sí. Los planes vigentes están en
  `tesis/planes/`. Los artefactos de la sección 8 y la
  evidencia de las pruebas van también en la carpeta versionada `tesis/` (por ejemplo,
  `tesis/evidencias/criterios-4-y-5-bitacora.md`).

### Backend (`HistoMed UCATECI`, rama `dev`)

| Requisito | Estado | Qué falta o qué choca |
|---|---|---|
| RF-01 Historia clínica | Cumple en el backend | Enfermedades y condiciones físicas se unificaron en «condiciones preexistentes» (D-12, V17), con la aptitud para donar. Alergias y condiciones se eligen de un catálogo. Una alergia a un medicamento se registra aunque no exista en el inventario, y un estudiante no puede tener la misma dos veces (V19, plan B03). Cada estudiante tiene sus propios contactos de emergencia desde V18 (plan B01). |
| RF-02 Datos críticos | Cumple en el backend | `/estudiantes/{id}/datos-criticos` devuelve el tipo de sangre, las alergias, las condiciones preexistentes y **todos** los contactos de emergencia. La búsqueda acepta el nombre completo en cualquier orden y la matrícula, sin distinguir tildes. El registro de tiempos (sección 7) lo hace el cliente. |
| RF-03 Visitas | Cumple en el backend | Se guarda la «atención brindada» (obligatoria para finalizar, V16) y hay historial de visitas por estudiante. No se da de baja a un estudiante con visitas ni se cancela una visita con medicamentos administrados (409, plan B01). Cada visita trae la matrícula y el nombre completo, y el listado no lleva datos clínicos (plan B02). **Límite conocido:** dos acciones casi simultáneas sobre la misma visita o el mismo estudiante no se bloquean entre sí («Defectos anotados» en `tesis/planes/00-indice.md`). |
| RF-04 Administración | Cumple en el backend | Descuenta la cantidad real como una salida trazable enlazada a la administración (D-04, V15). No se administra en visitas canceladas. Hay historial de medicamentos administrados por estudiante. Cada medicamento tiene principio activo (obligatorio al crearlo) y grupos terapéuticos; almacén clasifica los anteriores (V19, plan B03). Las reglas de alerta usan esa clasificación antes de guardar cada administración (V21, plan B05). |
| RF-05 Inventario | Cumple en el backend | Sin lotes ni vencimientos. El saldo es la suma de los movimientos, actualizado con una operación atómica que impide quedar en negativo. La alerta usa `≤`, es solo para almacén (`GET /insumos/alertas-existencia-minima`) y la existencia mínima es editable. Cada alerta se guarda con su estado (pendiente, atendida o resuelta): la abre y la resuelve un disparador en la misma transacción que cambia el saldo o el mínimo, y almacén la atiende con `POST /insumos/alertas-existencia-minima/{alertaId}/atender` (V22, plan B06). |
| RF-06 Alertas | Parcial | Las 13 reglas de `src/main/resources/catalogo/reglas-alerta.json` (V20, plan B04) se evalúan al registrar la visita y al administrar, para alergias y condiciones preexistentes. También alertan el medicamento vinculado a la alergia y el medicamento sin principio activo (D-13). Sin confirmar no se guarda nada (409); al administrar, el motivo es obligatorio. Cada alerta queda guardada con quién, cuándo y por qué se confirmó (V21, plan B05). Con los 30 casos sembrados se detectaron 15 de 15 conflictos, con 0 omitidas y 0 indebidas (`tesis/evidencias/criterio-3-alertas.md`): es una prueba técnica, con reglas sin validar. **Falta:** que personas escriban la fuente farmacológica de cada regla y la validen con enfermería (`tesis/ficha-validacion-reglas.md`), y que enfermería revise los casos. |
| RF-07 Roles | Cumple | Cuatro roles; cada usuario tiene uno o varios y puede lo que permita cualquiera de ellos (V24, D-17, plan B15). Administración crea, edita, cambia los roles, desactiva y reactiva usuarios; nadie cambia los de su propia cuenta y el último administrador está protegido; la cuenta de estudiante se vincula 1:1 a su registro (D-07). |
| RF-08 Bitácora | Cumple en el backend | Registra cada lectura y escritura de una historia clínica y **todo** intento denegado (403, y 401 con un token rechazado), con usuario, los roles que tenía la cuenta, acción, recurso, estudiante, resultado y fecha y hora. Administración la consulta con filtros, también por rol y por matrícula (`GET /api/v1/auditoria`), y la descarga en un CSV de hasta 50 000 filas (`GET /api/v1/auditoria/exportacion`). La matrícula es el único dato del estudiante que ve (D-05, plan B08). La autorización por ruta deniega antes de leer o validar el cuerpo, así que ningún intento denegado queda sin registrar. Pruebas: `MatrizPermisosIntegrationTest` y `BitacoraHistoriaClinicaIntegrationTest` (criterios 4 y 5). Los listados de estudiantes y de visitas dejan una sola fila sin estudiante, pero ya no entregan datos de salud: se leen por id, con el estudiante registrado (plan B02). |
| RF-09 Reportes | Cumple en el backend | Visitas por mes y medicamentos más administrados, con periodo y agregados en la base de datos en la zona horaria del dispensario. Solo administración. Los medicamentos se ordenan por unidades administradas, que es lo que mide el Anexo 3, y cada fila trae su unidad de medida (plan B08). |
| RF-10 Estudiante | Cumple en el backend | En `/api/v1/mi-historia` la cuenta `ESTUDIANTE` consulta sus datos críticos y sus visitas, y agrega, edita y elimina sus propios contactos de emergencia. Ningún endpoint recibe el id del estudiante: sale de la sesión. La historia o el contacto de otro dan 403 y quedan en la bitácora (CP-05). Los cambios simultáneos de una misma historia, suyos o de enfermería, no la dejan sin contacto principal (plan B07). |
| RNF-04 Bitácora inmutable | Cumple | Un disparador de V13 rechaza `UPDATE`, `DELETE` y `TRUNCATE`; la entidad no tiene borrado lógico ni versión. En la evaluación, la aplicación se conecta con `histomed_app`, que no es dueño de las tablas y en la bitácora solo puede leer y añadir (V23, plan B10). La tabla de usuarios y permisos para el Panel B está en `tesis/evidencias/panel-b/permisos-bitacora.md`, con la salida de una base de comprobación: hay que repetirla en el servidor definitivo. **Límite:** `postgres` y `histomed_propietario` sí podrían alterarla; sus contraseñas las custodia el sustentante. |
| RNF-05 Contraseñas | Cumple | BCrypt, sin contraseñas en las respuestas, sin `admin/admin`: el primer administrador sale de variables de entorno (contraseña de al menos 12 caracteres). Una contraseña de más de 72 bytes, el límite de BCrypt, se rechaza con una explicación (plan B08). |
| RNF-06 Inactividad | Cumple | Cierre por inactividad (15 min, configurable), sesión máxima de 8 h, renovación (`POST /auth/renovar`) y cierre de sesión con revocación (`POST /auth/logout`). |
| RNF-07 Minimización | No cumple (riesgo asumido) | Se conservan seguro, médico de referencia, medicamentos habituales y signos vitales (riesgo asumido frente a B7, sección 5). |
| RNF-11 FHIR | Cumple | `tesis/correspondencia-fhir.md` relaciona cada entidad con el recurso de la Tabla 1 y sus campos con elementos de FHIR R5; `tesis/modelo-entidad-relacion.md` se genera del esquema (plan B13). No hay API FHIR. El Panel B todavía no los ha revisado (ítem D7). |
| Autorización | Cumple | Matriz de la sección 3 en `Permisos` y en todas las `@PreAuthorize`, más reglas por ruta generadas de ellas en la cadena de filtros. El carné exige una sesión de enfermería. Swagger solo con bandera. Lo que no figura se deniega. |
| Datos sintéticos | Cumple en el backend | Datos de demostración (usuarios por rol, estudiante vinculado, inventario y catálogos) solo con `app.seed.demo=true`; el perfil `evaluacion` arranca sin ellos. En todos los perfiles se cargan el catálogo de reglas de alerta y las alergias, condiciones, grupos y principios activos que nombra. El escenario de la tesis tiene dos conjuntos disjuntos y reproducibles, `DEMO` y `EVAL` (300 estudiantes, 1000 visitas, 32 cuentas, 21 artículos y 30 casos de alerta), con sus respuestas esperadas en CSV. Se carga solo con `APP_ESCENARIO_ACTIVO=true` y una fecha base obligatoria; `scripts/evaluacion/restablecer.sh` vuelve al inicio sin borrar nada (plan B11). El 28-dic-2026 se cargó `DEMO` con el perfil `evaluacion` en una base desechable y coincidieron las respuestas esperadas. **Falta** el ensayo del sustentante en el servidor (plan B14). |
| Pruebas | Cumple | 130 clases y 3173 pruebas: visitas, administración, alertas clínicas de alergia y de condición preexistente, movimientos, saldo y alertas de existencia mínima, reportes, bitácora, «mi historia clínica», sesión, usuarios y reglas de acceso, con PostgreSQL real (Testcontainers). |

**Fuera de alcance que sigue en el backend (valor agregado, D-02):** requisiciones (la recepción no genera
entradas de inventario), campañas de donación con correo (sale solo cuando la aprobación ya está guardada y
avisa solo a estudiantes aptos con el mismo tipo de sangre, ABO y Rh, hasta que enfermería confirme la compatibilidad entre
tipos: plan B09), carné QR con sesión de enfermería, cola de estados de la visita, reacciones adversas
y traslados, y seis reportes adicionales (solo administración; `seguimiento-especial` sin datos que identifiquen).
Lotes, vencimientos, FEFO, alertas de vencimiento, trazabilidad por lote y el rol `CONSULTA` **se eliminaron**.

### Cliente (`histomed-ucateci-client`, rama `dev`)

| Requisito | Estado | Qué falta o qué choca |
|---|---|---|
| RF-01 Historia clínica | Cumple | «Identificación» e «Historia clínica»; alergias y condiciones preexistentes del catálogo; nombre, teléfono y correo del contacto editables. Un fallo de carga se distingue de «no hay datos» y nunca abre un formulario vacío (plan C02). Una alergia a un medicamento no necesita que esté en el inventario, y los antecedentes sin reglas de alerta se señalan (plan C04). |
| RF-02 Datos críticos | Cumple | Los cuatro datos críticos van arriba, con todos los contactos; el bloque de donación va debajo y sin rojo. Enfermería busca por nombre completo o matrícula desde «Inicio», la lista de estudiantes y la cabecera de las demás pantallas, también solo con el teclado. El registro de tiempos está en `/cronometraje`, apagado por defecto (`VITE_CRONOMETRAJE`, plan C03). **El tiempo todavía no se ha medido con personas** (criterio 6). |
| RF-03 y RF-04 Visitas y administración | Cumple | Registrar, atender, finalizar (con la atención brindada obligatoria), cancelar y consultar visitas; la historia muestra las visitas y los medicamentos administrados previos (plan C05). En la visita se administran medicamentos con dosis y cantidad; si no hay existencias, se explica qué hacer sin mostrar el saldo (plan C06). |
| RF-05 Inventario | Cumple | «Artículos de inventario» con saldo y existencia mínima editable, «Entradas y salidas» por artículo y alertas de existencia mínima solo para almacén. Sin lotes. Almacén indica el principio activo de cada medicamento y clasifica los que ya existían (plan C04). Almacén atiende las alertas desde «Inicio» o «Alertas de existencia mínima», con una nota opcional; la lista se actualiza sola cada minuto y las resueltas se consultan en su pestaña (plan C09). |
| RF-06 Alertas | Cumple en la interfaz | Al registrar la visita y al administrar, un aviso muestra todas las alertas completas. Solo sus dos botones lo cierran; al administrar se pide el motivo. Si aparece una alerta nueva antes de confirmar, se avisa y se confirma otra vez (plan C06). CP-01 se recorrió el 27-dic-2026 en un navegador (Chromium) con datos sintéticos; no se probó con lector de pantalla ni en Safari. Las reglas siguen sin validar. |
| RF-07 Usuarios y roles | Cumple | Uno o varios roles por usuario, con casillas (D-17); vínculo con el estudiante si uno de ellos es `ESTUDIANTE`; edición, desactivación y reactivación. Nadie cambia los roles de su propia cuenta (plan C13). |
| RF-08 Bitácora | Cumple | Administración consulta la bitácora con filtros por usuario, rol, matrícula, acción, resultado, tipo de dato y fechas, ve cuántos registros hay y la exporta en CSV. Cada registro muestra todos los roles que tenía la cuenta; el filtro por rol encuentra también las cuentas con varios. Es de solo lectura (B4). Los intentos de abrir una pantalla prohibida también quedan registrados: el cliente hace una petición a ese recurso y el servidor la niega y la guarda (plan C08). |
| RF-09 Reportes | Cumple | «Reportes mensuales» genera, por periodos de hasta 24 meses, las visitas por mes y los medicamentos más administrados con su unidad, sin datos de estudiantes. «Inicio» de administración muestra las visitas de este mes y los accesos a reportes, bitácora y usuarios (plan C07). |
| RF-10 Estudiante | Cumple | «Mi historia clínica» muestra los datos críticos y las visitas propias, sin ningún botón para cambiarlos, y permite agregar, editar y eliminar los contactos de emergencia propios; el único contacto no se puede eliminar. Ninguna petición lleva el id del estudiante (plan C10). |
| Menú por rol (D3) | Cumple | Matriz única (`PERMISOS`) para rutas, menú y acciones; todas las rutas con guard; página 404. Con varios roles, el menú reúne las entradas de todos, sin repetir (D-17). Todas las entradas del menú abren una pantalla que funciona, también requisiciones y campañas (plan C11). El estudiante tiene su entrada, «Mi historia clínica». |
| Errores (C3) | Cumple | Errores normalizados en español que dicen cómo corregir, también los de red y los 500. Un fallo de carga muestra su aviso con «Reintentar», distinto de «no hay datos» (plan C02). Si el servidor no responde en 15 s, se dice; y si se estaba guardando, se pide comprobarlo antes de repetir. Las listas se vuelven a leer solas; una visita abierta no, para no perder el texto escrito (plan C12). |
| Despliegue en la red local (RNF-03, D-14) | Cumple en el propio servidor | `pnpm evaluacion` compila y sirve el cliente en el puerto 5173 y reenvía `/api` al backend: una sola dirección, sea `http://localhost:5173` o `http://<IP>:5173`. La limitación de http está escrita en el README (plan C12). El 28-dic-2026 se recorrió con los cuatro roles en `localhost` (Chromium). **Falta:** iniciar sesión en un navegador desde un segundo equipo, y el recorrido sin internet. |
| Terminología (C4) | Cumple | Glosario de la sección 12 y trato de usted en las pantallas existentes, también en los textos para lectores de pantalla (plan C02). |
| Obligatorios (C6, D6) | Cumple | Un único marcador de campo obligatorio con su leyenda. |
| Flujo de atención (D5) | Cumple | Búsqueda → datos críticos → «Registrar visita» → administrar un medicamento, si corresponde → atención brindada → finalizar, con los pasos a la vista (planes C05 y C06). |
| Inactividad (B6) | Cumple | Cookie de sesión, aviso y cierre por inactividad con el valor del servidor, renovación ante actividad y limpieza de la caché al salir. |
| Contraseñas (B5) | Cumple | El login no permite mostrar la contraseña. |
| Pruebas | No aplica | Sin pruebas automáticas por decisión del sustentante (D-16; plan C01 descartado). Se comprueba con `pnpm lint`, `pnpm build` y recorridos en el navegador. |

**Fuera de alcance presente en el cliente (valor agregado, D-15):** requisiciones (recibir una no cambia el saldo, y la pantalla lo
dice), campañas de donación (con un aviso fijo: no son para uso real hasta que enfermería valide la compatibilidad), ruta del carné
(`/carne/:token`, solo enfermería), bloque de aptitud para donar en la historia, seguro, médico de referencia y medicamentos habituales.

**Documentación del cliente que contradice este documento:** `docs/plans/frontend/*`, `docs/cruds/*` y
`docs/superpowers/specs/*` (diseño anterior). Quedan sustituidos (regla 2 de la sección 0);
`docs/plans/adaptacion-auth-roles-navegacion.md` describe la adaptación de autenticación, roles y navegación.

### Orden de trabajo recomendado

Hecho en la adaptación (13 y 14-dic-2026): riesgos inmediatos (B1), desactivación de lo que está fuera de alcance
y seeders por perfil, bitácora operativa e inmutable (criterio 5, B3, B4), roles de la tesis y gestión de
usuarios (criterio 4), inventario por movimientos sin lotes (criterio 2), datos críticos primero en el backend y
en la historia del cliente, reportes en el backend, cierre por inactividad (B6), terminología, errores y
obligatorios (C3, C4, C6), y las pruebas de backend de visitas, alertas de alergia, movimientos, reportes,
bitácora, usuarios y reglas de acceso.

Los planes del 27-dic-2026 (`tesis/planes/00-indice.md` en el backend y `docs/plans/tesis/00-indice.md` en el cliente) están
listos para revisión, menos el B14: su guion está en `tesis/evidencias/ensayo-general.md` y falta que el sustentante lo ejecute.
Lo que queda depende de personas («Lo que ningún agente puede hacer», en el índice del backend). No empieces un plan hasta que los que figuran como
requisito hayan pasado sus pruebas. Al cerrar un plan, actualiza las filas de esta sección que correspondan, en las
copias de los dos repositorios (la de la carpeta de la tesis la actualiza el sustentante), y los `CLAUDE.md` si cambia lo que describen.

---

## 11. Decisiones abiertas

Ningún agente las resuelve por su cuenta. Se registran aquí con la fecha y quién decidió.

| ID | Decisión | Propuesta | Quién decide |
|---|---|---|---|
| D-01 | Umbrales de 90 %, 5 s y 85 % | Mantenerlos | Sustentante con el asesor |
| D-02 | Qué hacer con los módulos fuera de alcance que ya existen | **Resuelta (13-dic-2026, sustentante):** lotes y vencimientos se eliminan; requisiciones, campañas de donación y carné QR (con sesión de enfermería) se conservan como valor agregado; `CONSULTA` se reemplaza por `ESTUDIANTE` | Sustentante |
| D-03 | Cómo se dispara la alerta «al registrar una visita» | **Resuelta (27-dic-2026, sustentante):** al registrar la visita de un estudiante con alergias o condiciones que tienen reglas, el sistema muestra la alerta, que se confirma con un clic y queda guardada; al administrar se evalúa de nuevo cada medicamento, con motivo obligatorio para continuar | Sustentante |
| D-04 | Si administrar un medicamento descuenta existencias automáticamente (hoy el backend descuenta una unidad fija) | **Resuelta (13-dic-2026, sustentante):** sí, como movimiento de salida trazable con la cantidad real, sin alterar los cinco movimientos de prueba del criterio 2 | Sustentante |
| D-05 | Acceso de administración a las historias clínicas | **Resuelta (13-dic-2026, sustentante):** sin acceso (mínimo privilegio). Se refiere al rol: ver D-17 para quien además es de enfermería | Sustentante |
| D-06 | Minutos de inactividad antes del cierre de sesión | **Resuelta (13-dic-2026, sustentante):** 15 minutos, configurable, con renovación del token y cierre de sesión en el servidor | Sustentante |
| D-07 | Quién registra a los estudiantes y cómo obtienen su cuenta (no hay integración con el sistema académico) | **Resuelta (13-dic-2026, sustentante):** enfermería registra los datos de identificación; administración crea la cuenta y la vincula 1:1 al registro, sin ver datos clínicos; usuario = matrícula al crear la cuenta. Ver D-17 para las cuentas con más roles | Sustentante |
| D-08 | Quién mantiene los catálogos de medicamentos, alergias y condiciones | Medicamentos (con su principio activo y su grupo terapéutico): almacén; alergias y condiciones: enfermería. Los planes usan esta propuesta; confirmar | Sustentante y catálogo de requisitos |
| D-09 | Cómo se declara en la tesis el código construido antes del estudio | Ver sección 10 | Sustentante con el asesor |
| D-10 | Si las reglas de alerta se pueden editar en el sistema y cómo se revalidan | Cargarlas desde un archivo versionado, sin pantalla de edición. Una regla pendiente de validación también alerta; la evaluación formal se hace solo con reglas validadas. Los planes usan esta propuesta; confirmar | Sustentante |
| D-11 | Si se muestra la rotación de existencias (índice calculado a partir de los movimientos) | No mostrarla en la versión evaluada; no está en el alcance | Sustentante |
| D-12 | Si los «antecedentes» de la historia equivalen a las condiciones preexistentes | **Resuelta (13-dic-2026, sustentante):** sí, unificar `Enfermedad` y `CondicionFisica` como condiciones preexistentes, conservando los datos de aptitud para donar | Sustentante |
| D-13 | Qué hace el sistema si el medicamento no tiene principio activo registrado | **Resuelta (27-dic-2026, sustentante):** genera una alerta de que no se pudo evaluar y exige confirmación con motivo; no impide la administración. En los medicamentos nuevos el principio activo es obligatorio | Sustentante |
| D-14 | En qué equipos se hace la evaluación | **Resuelta (27-dic-2026, sustentante):** un servidor macOS con el cliente y la API en la misma dirección. La idea principal es que evalúe una sola persona en ese mismo equipo (`http://localhost:5173`); también se puede entrar por `http` y dirección IP desde otro equipo de la red local. **Limitación aceptada:** `http` no cifra lo que viaja por la red; es aceptable solo porque la red es local, los datos son sintéticos, las cuentas son de evaluación y todo se borra después. Con datos reales haría falta `https` | Sustentante |
| D-15 | Qué se hace con las pantallas vacías de requisiciones y campañas de donación | **Resuelta (27-dic-2026, sustentante):** se construyen sus pantallas en el cliente como valor agregado, después de lo que la tesis exige | Sustentante |
| D-16 | Si el cliente lleva pruebas automáticas | **Resuelta (27-dic-2026, sustentante):** no. No se instalan paquetes para probarlo; se comprueba con lo que ya hay (`lint`, `build` y el navegador). Además, las pruebas automáticas no formarán parte de la entrega que se presenta | Sustentante |
| D-17 | Si un usuario puede tener más de un rol | **Resuelta (29-dic-2026, sustentante):** sí, de uno a los cuatro, en cualquier combinación. La cuenta actúa con todos a la vez, con un solo inicio de sesión y sin elegir un rol activo: sus permisos son la unión de los de sus roles. Quien tiene administración y enfermería abre historias por el rol de enfermería, y queda en la bitácora. Nadie cambia los roles de su propia cuenta: lo hace otra persona de administración; por eso nadie da de baja su propio registro de estudiante. Sustituye «un solo rol por usuario» de RF-07 y la indicación del plan B12 de no cambiarlo. **Pendiente:** el visto bueno del asesor, porque cambia el texto de la tesis. Detiene los Capítulos 1 a 3 del libro, no el código. Hasta que se edite el libro, esta decisión prevalece sobre su frase «Cada usuario tiene un solo rol»: no hay que detenerse por las reglas 2 y 3 de la §0 | Sustentante |

---

## 12. Glosario de interfaz

Usa siempre estos términos en pantallas, mensajes y documentación de usuario (C4):

| Usa | No uses |
|---|---|
| Historia clínica | Ficha médica, ficha clínica, expediente (en la interfaz) |
| Datos críticos | Ficha de emergencia, resumen |
| Visita | Consulta, atención (como nombre del registro) |
| Administración de medicamento | Despacho, entrega |
| Artículo de inventario | Insumo, producto (en la interfaz) |
| Entrada / Salida | Ingreso, egreso |
| Existencia mínima | Stock mínimo |
| Alerta clínica / Alerta de existencia mínima | Aviso, notificación |
| Bitácora de auditoría | Log, historial de cambios |
| Rol, roles | Perfil, tipo de usuario |

Definiciones clave de la tesis:
- **Datos críticos:** tipo de sangre, alergias, condiciones preexistentes y contactos de emergencia.
- **Conflicto sembrado:** caso preparado con datos sintéticos que debe hacer que el sistema genere una alerta.
- **Existencia mínima:** cantidad de referencia; con saldo igual o inferior se alerta a almacén.
- **Trazabilidad de los medicamentos:** qué se administró, a quién, cuándo y por quién.
- **Datos sintéticos:** datos ficticios con estructura realista que no corresponden a ninguna persona.

---

## 13. Lista de comprobación antes de cerrar una tarea

- [ ] La tarea se traza a un `RF`, un `RQ` o una decisión registrada; no añade nada fuera de alcance.
- [ ] La autorización se comprueba en el backend para los cuatro roles, y para una cuenta con varios si cambian los
      permisos, con prueba de acceso denegado.
- [ ] Si toca historias clínicas, las lecturas, las escrituras y los intentos denegados quedan en la bitácora.
- [ ] Los textos de la interfaz usan el glosario de la sección 12 y los errores dicen cómo corregir.
- [ ] Solo se usaron datos sintéticos.
- [ ] Las pruebas del backend pasan y viste la salida real; en el cliente, `lint` y `build`, y el recorrido en el navegador.
- [ ] Indicaste qué `HU`, `CP` y artefactos de la sección 8 hay que actualizar.
- [ ] No hiciste commit sin que el usuario lo pidiera.
