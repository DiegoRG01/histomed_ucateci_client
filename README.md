# HistoMed UCATECI · Cliente

Cliente web (React, TypeScript y Vite) del sistema de historias clínicas y dispensario médico para estudiantes de UCATECI.
Solo se usa con datos sintéticos.

- [`LINEAMIENTOS_SOFTWARE.md`](LINEAMIENTOS_SOFTWARE.md): qué debe hacer el sistema, según la tesis. Manda sobre lo demás.
- [`CLAUDE.md`](CLAUDE.md): cómo está construido el cliente.
- [`docs/plans/tesis/00-indice.md`](docs/plans/tesis/00-indice.md): los planes y su estado.

## Desarrollo

Hacen falta Node 22.12 o posterior, pnpm 10.33.0 (la versión de `packageManager` en `package.json`) y el backend en marcha
en el puerto 8080.

```bash
pnpm install
pnpm dev      # http://localhost:5173; reenvía /api al backend
pnpm lint
pnpm build    # comprueba los tipos y compila en dist/
```

Para cambiar una variable en su equipo, copie `.env.example` como `.env`, que no se versiona. El cliente no lleva pruebas
automáticas (decisión D-16): se comprueba con `pnpm lint`, `pnpm build` y el navegador.

## Servidor de evaluación

La guía completa, con la base de datos y el backend, está en el repositorio del backend:
`tesis/evaluacion/GUIA_EVALUACION.md`. Aquí solo está la parte del cliente.

1. **Con internet, antes:**

   ```bash
   pnpm install --frozen-lockfile
   ```

2. **El día de la evaluación, con el backend ya arrancado.** Cierre antes cualquier `pnpm dev`. Después:

   ```bash
   pnpm evaluacion
   ```

   Compila el cliente y lo sirve en el puerto 5173 hasta que pulse Control y C. Está listo cuando muestra las líneas «Local»
   y «Network»; la IP del servidor sale en «Network».

3. **Compruebe que llega al backend.** En otra terminal del servidor, esta orden debe responder `{"status":"ok"}`:

   ```bash
   curl -s http://localhost:5173/api/v1/ping
   ```

4. **Abra el cliente en el navegador:**

   | Desde dónde | Dirección |
   |---|---|
   | El mismo equipo del servidor (uso normal: evalúa una sola persona) | `http://localhost:5173` |
   | Otro equipo de la red local | `http://<IP del servidor>:5173` |

Tenga en cuenta:

- **No hay que declarar la dirección en ningún archivo.** `/api` se reenvía conservando el nombre que escribió el navegador, así que el
  backend no la trata como de otro origen. Quien limita la entrada es el cortafuegos, no `APP_CORS_ALLOWED_ORIGINS`.
- **En cada equipo, use siempre la misma dirección.** Para el navegador son dos sitios distintos: ni la sesión ni los tiempos
  medidos en uno aparecen en el otro.
- **Durante las mediciones de tiempo, tenga una sola pestaña de HistoMed por equipo.** Recargar la página anula la consulta en
  curso.
- **Cortafuegos.** El del servidor solo debe permitir el puerto 5173. El de macOS autoriza programas y no puertos: si pregunta
  si `node` puede aceptar conexiones entrantes, permítalo solo si se va a entrar desde otro equipo. Si no pregunta, puede haberlo
  admitido por su cuenta: compruébelo en las opciones del Firewall, o abra la dirección con la IP desde un teléfono. El backend y la base de
  datos solo deben escuchar en el propio servidor.
- **Tras cambiar el código o una variable `VITE_…`** hay que volver a ejecutar `pnpm evaluacion`. No ejecute `pnpm build`
  mientras se evalúa: sustituye los archivos que se están sirviendo por una compilación sin el cronometraje.
- **No sirva `pnpm dev` en la evaluación.** El modo de desarrollo altera los tiempos que se miden.

## Variables

| Variable | Cuándo se fija | Valor por defecto | Para qué sirve |
|---|---|---|---|
| `VITE_API_BASE_URL` | Al compilar | `/api/v1` | Dirección de la API. Con el valor por defecto es la misma del cliente, que la reenvía. |
| `VITE_INACTIVITY_MINUTES` | Al compilar | `15` | Respaldo de los minutos de inactividad. Manda el valor que envía el servidor al iniciar sesión. |
| `VITE_CRONOMETRAJE` | Al compilar | Apagado | Con `true`, mide los tiempos de consulta y añade la página «Cronometraje» de enfermería. |
| `HISTOMED_API` | Al arrancar | `http://127.0.0.1:8080` | Backend al que se reenvía `/api`. |
| `HISTOMED_HOST` | Al arrancar | Ninguno | Nombre de equipo, si se entra por un nombre y no por `localhost` o la IP. |

`pnpm evaluacion` toma las tres primeras de `.env.evaluacion`, que se versiona, no lleva secretos y manda sobre un `.env` de
desarrollo. El backend tiene otro archivo con el mismo nombre que **sí** lleva secretos y no se versiona: no copie uno sobre
el otro. Las dos últimas se escriben delante de la orden:

```bash
HISTOMED_HOST=servidor.local pnpm evaluacion
```

## Seguridad: se sirve por http, sin cifrar

**Limitación.** http no cifra lo que viaja por la red. Quien pueda escuchar el tráfico de esa red puede leer las contraseñas,
los tokens de sesión y los datos, y con un token puede usar la sesión de otra persona mientras siga abierta.

**Por qué se acepta aquí.** Es aceptable **solo** porque se cumplen cuatro condiciones a la vez: la red es local, los datos son
sintéticos, las cuentas son de la evaluación y todo se borra después. Si falta una, no es aceptable.

**Con datos reales no lo sería.** Haría falta https, con un certificado en el que confíen los equipos. La cookie de la sesión
se marca como segura (`Secure`) por sí sola en cuanto la página se abre por https.

Es la decisión D-14 de los lineamientos. `vite preview`, que es lo que sirve `pnpm evaluacion`, atiende a unos pocos equipos
durante la evaluación; no está pensado para publicarse en internet.

## Problemas frecuentes

| Qué se ve | Causa y arreglo |
|---|---|
| «Port 5173 is already in use» | Otro proceso usa el puerto, por ejemplo otro `pnpm evaluacion`. Ciérrelo; `lsof -nP -iTCP:5173 -sTCP:LISTEN` dice cuál es. |
| Con `localhost`, enfermería no ve «Cronometraje»; con la IP, sí | Quedó abierto un `pnpm dev`: responde él en `localhost`, y Vite no avisa. Ciérrelo y recargue la página. |
| «Blocked request. This host is not allowed» | Se entró por un nombre de equipo. Use la IP o arranque con `HISTOMED_HOST`. |
| «Ocurrió un error en el servidor» en todas las pantallas | El backend no está arrancado, o `HISTOMED_API` no es su dirección. |
| La página no abre desde otro equipo | Compruebe la IP, que los dos equipos estén en la misma red y que el cortafuegos permita a `node` aceptar conexiones. |
| El navegador avisa de que el sitio no es seguro | Es cierto: se sirve por http. Vea [la sección anterior](#seguridad-se-sirve-por-http-sin-cifrar). |
