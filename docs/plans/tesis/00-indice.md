# Planes del cliente para completar lo que pide la tesis

Origen: comparación de la tesis (13-dic-2026) con la rama `dev` de los dos repositorios, el 27-dic-2026. Cada plan
tiene **un objetivo** y lo ejecuta un agente en una sesión propia. El backend tiene su índice en
`tesis/planes/00-indice.md` de su repositorio, que es la carpeta hermana `../HistoMed UCATECI` (lleva un espacio: escribe la
ruta entre comillas). Los demás archivos de `docs/plans/` son anteriores a la tesis: no los
sigas.

## Antes de ejecutar un plan

1. Lee, en este orden: `LINEAMIENTOS_SOFTWARE.md`, `CLAUDE.md`, este índice, [`contratos.md`](contratos.md) y el plan.
2. Comprueba que los planes de «Requiere» están en «Listo para revisión» o «Aceptado» y que `pnpm lint` y `pnpm build`
   pasan antes de empezar (ejecútalos a la vez). Si no, detente y avisa.
   Si lo que falta es el plan de «Va con», haz las tareas con la API simulada, deja el plan «En curso» y pide el
   recorrido manual cuando el otro esté listo.
3. Abre los archivos que cita el plan. Las líneas son del 27-dic-2026 y pueden haberse movido: busca por el nombre.

## Reglas para todos los planes

- **Sin git de escritura:** nada de `git add`, `commit`, `push`, ramas, worktrees ni PR. Los skills de superpowers los
  incluyen en su flujo: omite esos pasos. El usuario decide cuándo se guarda.
- **Sin pruebas automáticas en el cliente** (D-16, 27-dic-2026). C01 está descartado: no instales Vitest, jsdom ni Testing
  Library, ni ningún otro paquete sin permiso del usuario. Esta regla manda sobre los planes C02 a C12, que se escribieron
  antes:
  - no crees archivos `*.test.ts(x)` ni `src/test/`, y omite `pnpm test`; en su lugar ejecuta `pnpm lint` y `pnpm build`;
  - ignora «Requiere: C01» y toda instrucción de ampliar una prueba suya;
  - **el caso que describe cada prueba sigue siendo obligatorio como comportamiento.** Léelo como criterio de aceptación y
    compruébalo en el navegador con la API en marcha. En el informe, una línea por caso: qué hiciste y qué viste;
  - lo que no se pueda provocar a mano (por ejemplo, un segundo 409 con una alerta nueva) se revisa leyendo el código y se
    declara en el informe como **no comprobado en ejecución**. En los planes de alertas (C06) y de permisos (C08, C10),
    enséñalo al usuario antes de dar el plan por listo.
- **Contratos:** `contratos.md` manda sobre el plan. No inventes campos ni cambies un contrato por tu cuenta.
- **Permisos:** una pantalla o acción nueva empieza por su clave en `src/app/permissions.ts`; la ruta va con
  `RoleGuard` y los botones con `usePermiso`. No llames a un endpoint que el rol no puede usar: cada 403 crea una fila
  en la bitácora. La única excepción es la petición que `RoleGuard` hace a propósito, desde C08, cuando alguien abre una
  ruta prohibida: así el servidor registra el intento (CP-03, CP-05). No la quites.
- **Estados de carga:** «no se pudo cargar» y «no hay datos» son mensajes distintos, siempre. Un fallo nunca se muestra
  como «Sin alergias registradas».
- **Alertas clínicas:** ninguna se oculta, se resume ni se confirma sola.
- **Datos:** no guardes datos de salud en `localStorage`, `sessionStorage`, la URL ni la consola. Solo datos sintéticos.
- **Interfaz:** glosario de la §12, trato de usted, campos obligatorios con `<Label required>`, errores que dicen qué
  pasó y cómo corregirlo. Todo se puede hacer con teclado.
- **Decisiones abiertas** (§11 de los lineamientos): no las cierres. Si el plan depende de una, detente y pregunta.
  **Excepción:** D-01, D-08, D-10 y D-11. Los planes ya siguen la propuesta de la §11: no te detengas por ellas y
  recuérdalas en el informe final.
- **Alcance:** haz solo lo del plan. Si encuentras otro defecto, anótalo en el informe y no lo corrijas.
- **Al terminar:** `pnpm lint` y `pnpm build` en verde; recorrido manual con la API en marcha; actualiza
  las filas de la §10 de `LINEAMIENTOS_SOFTWARE.md` que cambien (el backend tiene la misma copia: deben quedar
  idénticas; la tercera está en la carpeta de la tesis y la actualiza el usuario) y lo que ya no sea cierto en
  `CLAUDE.md`; pon el plan en «Listo para revisión».

- **Archivos que están en los dos repositorios** (`LINEAMIENTOS_SOFTWARE.md`, los `CLAUDE.md`): el agente del otro puede
  estar editándolos. Vuelve a leer cada archivo justo antes de cambiarlo, edita solo tus filas en cada copia y nunca copies
  un archivo entero sobre el otro. Después comprueba con `cmp`; si difieren, conserva los dos cambios.

## Informe final de cada plan

Archivos creados y cambiados · casos comprobados en el navegador y resultado de `lint` y `build` · recorrido manual hecho y con
qué rol · requisito atendido · lo que no se hizo o quedó distinto del plan, y por qué · preguntas pendientes.

## Planes y orden

Estados: Pendiente · En curso · Listo para revisión (lo pone el agente) · Aceptado (solo el usuario).

| Plan | Objetivo | Atiende | Requiere | Va con | Estado |
|---|---|---|---|---|---|
| [C01](C01-pruebas-automaticas.md) | Vitest y pruebas de lo que ya existe | §9, C3 | — | — | **Descartado** (D-16) |
| [C02](C02-correcciones-de-pantallas.md) | Fallos de carga, listados nuevos y textos que confunden | RF-01, RNF-07 a RNF-10, C3, C4, C6 | — | B02 | Listo para revisión |
| [C03](C03-busqueda-y-cronometraje.md) | Buscar desde cualquier pantalla y medir los tiempos | RF-02, RNF-12, C1, C2, criterio 6 | C02 | — | Listo para revisión |
| [C04](C04-clasificacion-de-medicamentos.md) | Principio activo, grupo terapéutico y antecedentes sin reglas | RF-04, RF-01, D-13 | C02 | B03 | Listo para revisión |
| [C05](C05-visitas.md) | Registrar, atender, finalizar y consultar visitas | RF-03, A2, C2, D5 | C03, B02 | — | Listo para revisión |
| [C06](C06-administracion-y-alertas.md) | Administrar medicamentos y confirmar alertas clínicas | RF-04, RF-06, D-03, A3, A5, C5, CP-01 | C04, C05 | B05 | Listo para revisión |
| [C07](C07-reportes.md) | Pantalla de los dos reportes mensuales e Inicio de administración | RF-09, A8 | C02, B08 | B08 | Listo para revisión |
| [C08](C08-bitacora.md) | Consultar la bitácora y registrar los intentos denegados de la interfaz | RF-08, B3, CP-03, CP-05 | C02, B08 | B08 | Listo para revisión |
| [C09](C09-alertas-existencia-minima.md) | Atender la alerta de existencia mínima | RF-05, A6, CP-02 | C04 | B06 | Listo para revisión |
| [C10](C10-mi-historia-clinica.md) | Portal del estudiante | RF-10, B2, B8, CP-05 | C05 | B07 | Listo para revisión |
| [C11](C11-requisiciones-y-campanas.md) | Pantallas de requisiciones y de campañas de donación | D-15 (valor agregado) | C05 | B09 | Listo para revisión |
| [C12](C12-despliegue.md) | Servir el cliente en la red local, sin pantallas vacías | D-14, RNF-01, RNF-03, C4, D3 | C07 a C10; C11 si no se recorta | B10 | Listo para revisión |
| [C13](C13-varios-roles-por-usuario.md) | Usar y administrar cuentas con varios roles | RF-07, §3, D3, RNF-08, D-17 | C12 | B15 | Listo para revisión |

**Olas.** Un agente del backend y uno del cliente pueden trabajar a la vez; dentro de un repositorio, uno a uno.

| Ola | Backend | Cliente |
|---|---|---|
| 1 | B12 y luego B01 | — |
| 2 | B02 | C02 |
| 3 | B03, B04 | C03, C05, C04 |
| 4 | B05 | C06 |
| 5 | B06, B07, B08 | C09, C10, C07, C08 |
| 6 | B09 | C11 |
| 7 | B10, B11, B13 | C12 |
| 8 | B14 (con los dos repositorios) | — |
| 9 | B15 | C13 |

La ola 9 es posterior a los demás planes: el sustentante decidió el 29-dic-2026 que una cuenta pueda tener varios roles
(D-17). B15 y C13 cambian el contrato de usuarios y de la sesión, así que **se integran a la vez**.

**Si falta tiempo**, recorta en este orden: C11 con B09 (valor agregado) y la exportación CSV de C08 con B08. Si C11 se
recorta, C12 quita esas dos entradas del menú.

## Defectos anotados durante la ejecución

Ningún plan los corrige todavía. No los arregles de paso: el usuario decide cuándo.

| Defecto | Dónde | Arreglo probable |
|---|---|---|
| Si se pierde la respuesta de la segunda llamada, queda un contacto sin historia | Alta de contactos en dos llamadas | Alta en una sola llamada: necesita un cambio de contrato en el backend |
| «Continuar visita» solo mira las cinco visitas más recientes: una abierta más antigua no se ofrece | `useVisitaAbierta` | Un filtro por estado en `GET /estudiantes/{id}/visitas`: necesita un cambio de contrato |
| Quien sale del alta de un estudiante antes de la respuesta puede acabar en la ficha del recién creado | `IdentificacionTab.tsx` | Ignorar la respuesta si la página ya cambió |
| Si otra persona cancela la visita mientras se administra un medicamento, el error sale en el formulario, pero la página sigue mostrando la visita «En atención» hasta volver a leerla | `useAdministrarMedicamento` | Releer la visita tras ese 409, sin cerrar el formulario |
| La cantidad de una entrada o salida no tiene tope: con más de 2147483647 sale un error técnico del servidor | `inventario-schemas.ts` | El mismo tope y mensaje que `requisicion-schema.ts` |
| El catálogo de alergias se devuelve sin un orden definido; el de condiciones preexistentes sí sale por nombre | `GET /alergias` (`AlergiaServiceImpl.listar`) | Ordenar por nombre en el backend |
| Al volver a una historia ya abierta, los datos críticos muestran lo leído antes, también «Sin alergias registradas.», hasta que llega la lectura nueva: milisegundos, o hasta 15 s con el servidor colgado | `DatosCriticosPanel` y las páginas que lo usan | Pasarle `isFetching` y decir «Comprobando…» en los bloques vacíos |
| Si se cierra «Registrar entrada» o «Registrar salida» mientras se guarda, un rechazo posterior (por ejemplo, falta de saldo) no se avisa | `MovimientoInventarioListPage.tsx` | `useEnPantalla`, como en requisiciones y campañas |
| Con un `pnpm dev` abierto, `pnpm evaluacion` arranca sin avisar y `http://localhost:5173` sigue abriendo la versión de desarrollo | `vite.config.ts` | Otro puerto para `pnpm dev`. Mientras tanto lo avisan el README y la guía |
