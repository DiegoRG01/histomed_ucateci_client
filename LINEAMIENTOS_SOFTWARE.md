# Lineamientos de desarrollo del software — HistoMed UCATECI

> Versión 1 · 13 de diciembre de 2026 · Derivado de la tesis «Sistema de información de historias clínicas y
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
      `03-roadmap.md`, `planes/*` y `frontend/*`; en el cliente, `plans/*`, `cruds/*` y `superpowers/*`. Describen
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
- Si la administración descuenta existencias es la decisión D-04 (hoy el backend descuenta una unidad fija).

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
- Se evalúan **al registrar una visita y al administrar un medicamento**. Interpretación adoptada: la evaluación
  se ejecuta cada vez que se registra un medicamento para un estudiante, dentro de la visita o como
  administración; ninguna administración se guarda sin pasar por las reglas (confirmar, ver decisión D-03).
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
- Exactamente **cuatro roles**: `ENFERMERIA`, `ALMACEN`, `ADMINISTRACION` y `ESTUDIANTE` (nombres técnicos
  sugeridos; el rol `ADMIN` actual equivale a administración). **No hay otros roles** en la versión evaluada.
- Administración **gestiona usuarios y permisos**. Interpretación adoptada (propuesta): crear, editar y desactivar
  usuarios y asignarles o cambiarles el rol; la matriz rol–permiso de la sección 3 es fija en el código. Sin
  autorregistro (ver D-07).
- Cada rol ve un menú adaptado a sus tareas [D3]. Los permisos de cada rol están en la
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
- Su **única** acción de escritura es **actualizar sus propios contactos de emergencia**. No puede modificar sus
  datos clínicos.
- Cualquier intento de ver la historia de otro estudiante se deniega y queda en la bitácora.

---

## 3. Matriz de roles y permisos

Fuente: Capítulo 1, párrafo «Los permisos por rol son los siguientes». Lo que no figura como permitido está
**denegado** (mínimo privilegio). Cada celda «No» es candidata a caso de prueba de acceso no autorizado
(criterio 4: al menos cinco intentos por rol).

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

Notas:
- **Administración no abre historias clínicas.** La tesis le asigna reportes, bitácora y usuarios; los reportes
  son agregados. Si el dispensario necesita otra cosa, es un requisito nuevo del catálogo (decisión D-05).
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
| Alerta de alergia o condición / de existencia mínima | DetectedIssue con AllergyIntolerance o Condition / Flag o Task |
| Rol y permiso | Practitioner / PractitionerRole (personal); Patient (rol estudiante); Permission (reglas de acceso) |
| Bitácora de auditoría | AuditEvent |

Mantén un documento de correspondencia entidad → recurso (y, donde aplique, campo → elemento) que el Panel B
pueda revisar junto con el modelo entidad-relación.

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
- órdenes de requisición;
- carné de emergencia con QR;
- jornadas de donación de sangre y envío de correos a estudiantes;
- el rol `CONSULTA` o cualquier rol distinto de los cuatro;
- reportes distintos de los dos de RF-09 y paneles analíticos adicionales;
- clasificación ABC/VED del inventario, arquitectura en la nube, salud móvil y analítica (la tesis los deja como
  horizonte). El hospedaje temporal opcional para demostraciones que prevé el presupuesto sí está permitido; la
  evaluación se hace en el servidor de pruebas local;
- copias de respaldo, registro informatizado de firmas y plazos de conservación del expediente (5 y 10 años):
  la tesis los «considera en el diseño», pero no los implementa. El diseño no debe impedirlos.

**Código que ya existe fuera de alcance (propuesta, decisión D-02):** no se borra sin autorización del usuario.
Se **desactiva en la versión evaluada** (perfil, bandera de configuración o rama aparte) de forma que no aparezca
en el menú, no exponga endpoints y no altere los datos del escenario de prueba. Si una función del alcance
depende de él (por ejemplo, un saldo calculado por lotes), se refactoriza para que el alcance funcione sin él.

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
- Cada caso se documenta con una evidencia (captura de pantalla o registro del sistema) asociada a su fila de la
  matriz. El ingeniero de software del Panel B revisa una muestra.

### Tareas de la prueba de usabilidad (Anexo 7)

El sistema debe permitir completar, **sin ayuda**, estas tareas por rol:

| Rol | Tareas |
|---|---|
| Enfermería | Consultar los datos críticos de un estudiante; registrar una visita; administrar un medicamento que genera una alerta de alergia |
| Almacén | Registrar una entrada de inventario; registrar una salida; atender una alerta de existencia mínima |
| Administración | Generar el reporte mensual; consultar la bitácora; crear un usuario con su rol |

Las tareas se ejecutan en el orden indicado. Una tarea es exitosa cuando la persona la completa sin ayuda y el
sistema muestra el resultado esperado. Los estudiantes no participan en la prueba de usabilidad; su módulo se
verifica con pruebas funcionales y de acceso, y con el ítem B2 del Panel B.

### Protocolo de cronometraje (Anexo 7)
- Cada persona de enfermería hace primero una consulta de práctica, sin cronometrar, con un caso que no se
  reutiliza.
- Después se hacen al menos 10 consultas en total, el mismo número por persona, con casos nuevos asignados por
  sorteo.
- El tiempo va desde que se inicia la búsqueda del estudiante hasta que se ven los cuatro datos críticos.
- Los datos sintéticos deben incluir, por tanto, al menos un caso de práctica por persona y al menos 10 casos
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

Para los agentes se añade: pruebas automáticas en verde con la salida observada, autorización verificada en el
backend para cada rol y, si toca historias clínicas, lecturas y escrituras registradas en la bitácora.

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
100 % de historias terminadas vinculadas a un ítem del alcance y a un caso de prueba.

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
- matriz de casos de prueba (versión congelada en la semana 4 y versión ejecutada en la semana 11).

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

## 10. Estado del código frente a la tesis (13-dic-2026)

Foto tomada por revisión estática del código (sin ejecutarlo). **Verifica cada punto antes de actuar**: el
código puede haber cambiado.

### Advertencias generales
- El código se construyó entre julio y septiembre de 2026 con el diseño anterior, **antes** del levantamiento de
  requisitos que la tesis sitúa en las semanas 1–2. La tesis describe la construcción en tres sprints a partir
  del catálogo validado y no menciona un código previo. Trátalo como **base técnica previa**: el registro de
  sprints debe reflejar con fechas reales qué se hizo y cuándo, sin retroactivos. Cómo declararlo en la tesis es
  la decisión D-09.
- `docs/03-roadmap.md` marca todo como pendiente aunque M1–M6 y E1–E3 están implementados: no lo uses como
  estado del proyecto.
- En el backend, `docs/` está en `.gitignore`: los planes no se versionan. Por eso este documento está en la
  raíz del repositorio, y los artefactos de la sección 8 deben ir en otra ruta versionada (sección 8).

### Backend (`HistoMed UCATECI`, rama `dev`, commit `bb587bc`)

| Requisito | Estado | Qué falta o qué choca |
|---|---|---|
| RF-01 Historia clínica | Cumple en lo esencial | Los antecedentes están repartidos en `Enfermedad` y `CondicionFisica`; hay que unificarlos como «condiciones preexistentes» o justificar ambos. |
| RF-02 Datos críticos | Parcial | `/estudiantes/{id}/ficha` devuelve solo las enfermedades crónicas y **un único** contacto, y añade seguro, médico de referencia y aptitud para donar. La búsqueda es un único filtro `LIKE`. No hay registro de tiempos. |
| RF-03 Visitas | Parcial | La «atención brindada» no se puede guardar (las columnas existen, ningún endpoint las escribe). No hay historial de visitas por estudiante. |
| RF-04 Administración | Cumple con defectos | Descuenta **1 unidad** de stock sea cual sea la dosis (decisión D-04). Permite administrar en una visita cancelada. |
| RF-05 Inventario | Parcial | El saldo es la suma de los lotes, no de los movimientos. Una entrada sin lote falla (NPE). La alerta usa `<` en vez de `≤`, es un reporte a demanda abierto a cualquier usuario y no un aviso a almacén. La existencia mínima no se puede editar. |
| RF-06 Alertas | Parcial | Solo revisa alergias a medicamentos y solo al administrar. No hay catálogo de reglas, ni principio activo, ni grupo terapéutico, ni estado de validación, ni revisión de condiciones. La alergia sembrada «Penicilina» nunca dispara. Sí exige confirmación (409 + `confirmarPeseAAlergia`). |
| RF-07 Roles | Contradice | Roles `ADMIN`, `ENFERMERIA`, `ALMACEN`, `CONSULTA`; no existe `ESTUDIANTE`. Administración no puede editar, desactivar ni cambiar el rol de un usuario. |
| RF-08 Bitácora | **No funciona** | Existen la tabla y el endpoint de consulta, pero **nada llama a `AuditoriaService.registrar`**: la bitácora está siempre vacía. No registra lecturas ni denegaciones. Hereda `@SoftDelete`, `@Version` y `updated_at`, y la base de datos no impide modificarla. |
| RF-09 Reportes | Parcial | Existe el de medicamentos más administrados (sin rango de fechas). No hay visitas **por mes** (agrupa por día). Ambos cargan todo en memoria. |
| RF-10 Estudiante | No existe | Sin rol, sin vínculo usuario–estudiante, sin endpoints de «mi historia» y sin comprobación de propiedad. |
| RNF-04 Bitácora inmutable | No cumple | Ver RF-08. |
| RNF-05 Contraseñas | Cumple | BCrypt, sin contraseñas en las respuestas. El administrador sembrado es `admin/admin` por defecto: cámbialo por variable de entorno. |
| RNF-06 Inactividad | No cumple | JWT de 1 h sin cierre por inactividad, sin cierre de sesión ni revocación. |
| RNF-07 Minimización | No cumple | Recoge cédula, fecha de nacimiento, sexo, correo, teléfono, carrera (obligatoria), seguro, medicamentos habituales, médicos de referencia, signos vitales, reacciones adversas, traslados y datos de donación. |
| RNF-11 FHIR | No existe | El mapeo es factible; faltan entidades para las alertas (DetectedIssue, Flag/Task) y para el tipo de sangre como Observation. |
| Autorización | Parcial | `GET /api/v1/carne/**` es **público y devuelve datos clínicos sin autenticación**. Los GET de catálogos e inventario y los reportes solo piden estar autenticado (almacén ve diagnósticos en `seguimiento-especial`). Administración tiene acceso clínico, lo que choca con la sección 3. |
| Datos sintéticos | Parcial | Cinco seeders sin `@Profile` que corren en todos los entornos; no siembran estudiantes ni visitas; no hay generador ni restablecimiento. |
| Pruebas | Parcial | ~32 clases y ~326 pruebas; **ninguna** cubre visitas, alertas, movimientos, reportes, bitácora, usuarios ni reglas de acceso. |

**Fuera de alcance presente en el backend:** lotes, vencimientos y FEFO (acoplamiento **alto**: el stock vive en
los lotes); alertas de vencimiento y trazabilidad por lote; requisiciones; carné QR (público); campañas de
donación con correo (acoplamiento medio: la ficha de emergencia usa la aptitud para donar); rol `CONSULTA`; cola
de estados de la visita; reacciones adversas y traslados; siete reportes adicionales; seguro y carrera
(`carrera_id` obligatorio). **No hay ningún `@Profile` ni `@ConditionalOn*`: hoy nada se puede desactivar por
configuración.**

### Cliente (`histomed-ucateci-client`, rama `dev`, commit `a3a06fc`)

| Requisito | Estado | Qué falta o qué choca |
|---|---|---|
| RF-01 Historia clínica | Parcial | El CRUD existe, repartido en tres pestañas. Al editar un contacto, el nombre y el teléfono quedan bloqueados. Condiciones y enfermedades son texto libre (incumple D4). |
| RF-02 Datos críticos | Parcial | La página de la historia no tiene pestañas, pero el tipo de sangre aparece en quinto lugar, detrás de correo, teléfono, carrera y seguro, y el contacto probablemente queda por debajo de lo visible. Solo se muestra el contacto principal. La búsqueda solo está en el dashboard; «Juan Pérez» no encuentra nada; desde `/estudiantes` no hay enlace a la historia. Sin registro de tiempos. |
| RF-03 y RF-04 Visitas y administración | No existe | `/visitas` es una página «Módulo en construcción». No hay pantalla de administración de medicamentos. |
| RF-05 Inventario | Parcial | Hay entradas, salidas, ajustes y mermas, pero no un saldo por artículo (solo por lote). La alerta de existencia mínima solo está en el dashboard y la ven todos los roles. **Probable fallo de integración:** el cliente llama a `/movimientos-inventario` y `/lotes-inventario`, y el backend expone `/movimientos` e `/insumos/{id}/lotes`; además, el cliente lee `.content` en listas que el backend devuelve planas. |
| RF-06 Alertas | No existe | Las alergias se ven con un distintivo neutro y no hay confirmación. Lo único en rojo es «No apto para donar». |
| RF-07 Usuarios y roles | Contradice | Roles `ADMIN`, `ENFERMERIA`, `ALMACEN`, `CONSULTA` con selección múltiple; sin `ESTUDIANTE`. Solo permite crear usuarios. |
| RF-08 Bitácora | No existe | `/auditoria` es un marcador de posición, sin control de rol. |
| RF-09 Reportes | No existe | `/reportes` es un marcador de posición. El dashboard grafica visitas por carrera y tipo de sangre, que la tesis no pide. |
| RF-10 Estudiante | No existe | Sin rol ni rutas. Ojo: `RoleGuard` redirige a `/dashboard`, y un rol que no esté en la lista del dashboard entraría en un bucle. |
| Menú por rol (D3) | Parcial | El menú se filtra por rol, pero `/visitas`, `/donaciones`, `/requisiciones`, `/reportes` y `/auditoria` no tienen guard, y el menú ofrece módulos vacíos. |
| Errores (C3) | Parcial | Mensajes genéricos que no dicen cómo corregir; el login no informa errores de red ni 500; «Network Error» en inglés. |
| Terminología (C4) | No cumple | Mezcla «Ficha de emergencia», «Historial clínico», «Referencias», «Condiciones físicas», «Enfermedades crónicas», «Insumo», textos en inglés («Dashboard», «Username») y códigos crudos (`O_POS`, `ENTRADA`). |
| Obligatorios (C6, D6) | Parcial | Zod valida antes de guardar, pero no se marcan los obligatorios. |
| Flujo de atención (D5) | No existe | Solo búsqueda → historia; no hay acción «Registrar visita». |
| Inactividad (B6) | No cumple | Token en cookie legible desde JavaScript, caduca a la hora; sin temporizador de inactividad; al cerrar sesión no se limpia la caché de consultas. |
| Contraseñas (B5) | Parcial | No se listan, pero el login tiene un botón para mostrarla. Valora quitarlo. |
| Pruebas | No existe | No hay runner ni pruebas. |

**Fuera de alcance presente en el cliente:** lotes y vencimientos (se pueden ocultar; el lote es opcional en el
cliente), marcadores de requisiciones y donaciones, donación dentro de la historia y en los formularios de
condiciones (`impideDonacionSangre` obligatorio en el tipo), rol `CONSULTA`, gráficos extra del dashboard,
seguro, médico de referencia y medicamentos habituales. El dashboard es la página de llegada y el único camino a
la historia: si se oculta, mueve antes la búsqueda.

**Documentación del cliente que contradice este documento:** `docs/plans/frontend/*` (estudiantes sin cuenta,
cuatro roles con `CONSULTA` combinables), `docs/cruds/*` (lotes, requisiciones, cola de visitas, carné y
donación; donación «de forma prominente» en la ficha) y `docs/superpowers/specs/*`. Quedan sustituidos (regla 2
de la sección 0).

### Orden de trabajo recomendado

Cada paso cita los criterios que desbloquea. No empieces el siguiente hasta que el anterior pase sus pruebas.

1. **Cerrar riesgos inmediatos:** quitar el acceso público a `GET /api/v1/carne/**` y la contraseña por defecto
   del administrador. (Seguridad, B1)
2. **Mecanismo de desactivación** de lo que está fuera de alcance: un perfil o banderas de configuración en el
   backend (`@Profile`/`@ConditionalOnProperty`) y en el cliente (menú y rutas). La versión evaluada arranca con
   todo eso apagado. (Sección 5, D-02)
3. **Bitácora operativa e inmutable:** registrar lecturas y escrituras de historias y toda denegación sobre
   cualquier función; sin
   `@SoftDelete` ni `@Version` en la entidad; base de datos que impide `UPDATE` y `DELETE`. (Criterio 5, B3, B4)
4. **Roles de la tesis:** `ESTUDIANTE` vinculado a su registro, sin `CONSULTA`, sin acceso clínico para
   administración, comprobación de propiedad y denegaciones registradas. Gestión completa de usuarios.
   (Criterio 4, A7, B1, B2, B8)
5. **Inventario por movimientos y sin lotes:** saldo = suma de movimientos; alerta con `≤` dirigida a almacén y
   atendible; existencia mínima editable. (Criterios 2 y 3, A4, A6)
6. **Catálogo de reglas de alerta:** principio activo y grupo terapéutico en los medicamentos; reglas para
   alergias y condiciones, cargadas con la referencia a su validación (D-10); evaluación al registrar el
   medicamento; confirmación registrada. (Criterio 3, A5, C5)
7. **Visitas y administración en el cliente**, con «atención brindada», historial de visitas y de medicamentos
   por estudiante y flujo en el orden de la atención. (Criterio 1, A2, A3, D1, D2, D5)
8. **Datos críticos primero:** los cuatro datos (con todos los contactos de emergencia) arriba en la historia,
   búsqueda por nombre completo y matrícula accesible desde cualquier pantalla de enfermería, e instrumentación
   de tiempos. (Criterio 6, C1, C2)
9. **Reportes** de visitas por mes y de medicamentos más administrados, con periodo y en su pantalla; pantalla de
   la bitácora. (A8, RF-08)
10. **Cierre de sesión por inactividad** y limpieza de la sesión en el cliente. (B6)
11. **Minimización, terminología y errores:** ocultar los campos de salud sin requisito, aplicar el glosario,
    mensajes que dicen cómo corregir y obligatorios marcados. (B7, C3, C4, C6, D6)
12. **Generador de datos sintéticos** con dos conjuntos y restablecimiento; seeders limitados por perfil.
    (Sección 7)
13. **Correspondencia con FHIR** documentada junto al modelo entidad-relación. (D7)
14. **Pruebas:** en el backend, cubrir visitas, alertas, movimientos, reportes, bitácora, usuarios y reglas de
    acceso; en el cliente, añadir un runner (Vitest) para los flujos críticos. Corregir las rutas del cliente que
    no coinciden con la API.
15. **Mantener la documentación al día:** los `CLAUDE.md` de ambos repositorios ya remiten a este documento;
    actualízalos cuando cambie el estado del código, y no sigas lo que diga `docs/` si contradice este documento.

---

## 11. Decisiones abiertas

Ningún agente las resuelve por su cuenta. Se registran aquí con la fecha y quién decidió.

| ID | Decisión | Propuesta | Quién decide |
|---|---|---|---|
| D-01 | Umbrales de 90 %, 5 s y 85 % | Mantenerlos | Sustentante con el asesor |
| D-02 | Qué hacer con los módulos fuera de alcance que ya existen | Desactivarlos en la versión evaluada, sin borrarlos | Sustentante |
| D-03 | Cómo se dispara la alerta «al registrar una visita» | Evaluar las reglas cada vez que se registra un medicamento, dentro o fuera de la visita | Sustentante |
| D-04 | Si administrar un medicamento descuenta existencias automáticamente (hoy el backend descuenta una unidad fija) | No está en la tesis. Si se hace, debe quedar como movimiento de salida trazable, con la cantidad real, y no alterar los cinco movimientos de prueba del criterio 2 | Sustentante |
| D-05 | Acceso de administración a las historias clínicas | Sin acceso (mínimo privilegio) | Sustentante |
| D-06 | Minutos de inactividad antes del cierre de sesión | 15 minutos, configurable | Sustentante |
| D-07 | Quién registra a los estudiantes y cómo obtienen su cuenta (no hay integración con el sistema académico) | Enfermería registra los datos de identificación; administración crea la cuenta y la vincula al registro, sin ver datos clínicos; usuario = matrícula | Sustentante |
| D-08 | Quién mantiene los catálogos de medicamentos, alergias y condiciones | Medicamentos: almacén; alergias y condiciones: enfermería | Sustentante y catálogo de requisitos |
| D-09 | Cómo se declara en la tesis el código construido antes del estudio | Ver sección 10 | Sustentante con el asesor |
| D-10 | Si las reglas de alerta se pueden editar en el sistema y cómo se revalidan | Cargarlas como semilla validada; si se editan, la regla editada vuelve a «pendiente de validación» | Sustentante |
| D-11 | Si se muestra la rotación de existencias (índice calculado a partir de los movimientos) | No mostrarla en la versión evaluada; no está en el alcance | Sustentante |
| D-12 | Si los «antecedentes» de la historia equivalen a las condiciones preexistentes | Sí: unificar `Enfermedad` y `CondicionFisica` como condiciones preexistentes | Sustentante |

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

Definiciones clave de la tesis:
- **Datos críticos:** tipo de sangre, alergias, condiciones preexistentes y contactos de emergencia.
- **Conflicto sembrado:** caso preparado con datos sintéticos que debe hacer que el sistema genere una alerta.
- **Existencia mínima:** cantidad de referencia; con saldo igual o inferior se alerta a almacén.
- **Trazabilidad de los medicamentos:** qué se administró, a quién, cuándo y por quién.
- **Datos sintéticos:** datos ficticios con estructura realista que no corresponden a ninguna persona.

---

## 13. Lista de comprobación antes de cerrar una tarea

- [ ] La tarea se traza a un `RF`, un `RQ` o una decisión registrada; no añade nada fuera de alcance.
- [ ] La autorización se comprueba en el backend para los cuatro roles, con prueba de acceso denegado.
- [ ] Si toca historias clínicas, las lecturas, las escrituras y los intentos denegados quedan en la bitácora.
- [ ] Los textos de la interfaz usan el glosario de la sección 12 y los errores dicen cómo corregir.
- [ ] Solo se usaron datos sintéticos.
- [ ] Las pruebas pasan y viste la salida real.
- [ ] Indicaste qué `HU`, `CP` y artefactos de la sección 8 hay que actualizar.
- [ ] No hiciste commit sin que el usuario lo pidiera.
