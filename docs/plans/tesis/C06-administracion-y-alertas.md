# C06 · Administrar medicamentos y confirmar alertas clínicas

> **Para el agente que lo ejecuta:** usa superpowers:subagent-driven-development o superpowers:executing-plans, tarea por
> tarea, y omite sus pasos de git. Antes lee «Antes de ejecutar un plan» y «Reglas para todos los planes» en 00-indice.md.

**Objetivo:** que enfermería administre un medicamento dentro de la visita y que ninguna alerta clínica —al registrar la
visita o al administrar— se pierda, se cierre sola o se confirme sin querer.
**Atiende:** RF-04, RF-06, D-03, D-13 · A3, A5, C5, D4 · CP-01 · criterios 1 y 3 ·
**Requiere:** C04, C05 · **Va con:** B05 (se integran a la vez, `contratos.md` §12)

## Por qué

- No existe pantalla de administración: tras C05, `AdministracionesVisitaCard` es de solo lectura. Sin ella no se puede
  hacer CP-01 desde la interfaz y falla la función 3 del alcance.
- El cliente no distingue una alerta clínica de otro 409. `ApiError` (`src/lib/api-client.ts:6-19`) no tiene `alertas` y su
  comentario dice que `codigo` solo llega con los 401; una alerta se vería como un error más del formulario.
- Al registrar la visita no se muestra ninguna alerta, aunque D-03 ya decidió que debe mostrarse y confirmarse.
- Una alerta omitida o que no se ve es un **fallo crítico** del estudio (criterio 3).

> **Ejecutado el 27-dic-2026.** El código manda donde difiera de este plan: el foco y la espera de media segundo del aviso
> usan `useLayoutEffect`; los textos de rechazo dicen «… porque hay una alerta clínica sin confirmar»; `AvisoEnvio` muestra
> cómo terminó el envío; los campos quedan en solo lectura mientras se guarda; y las mutaciones llevan clave por visita y
> por estudiante para no repetir un envío en curso. Los siete pasos de la verificación final se recorrieron en Chromium con
> datos sintéticos. **No comprobado:** lector de pantalla y Safari.

## Diseño

- **Contratos:** `contratos.md` §1 (error con alertas) y §2 (visitas y administraciones). El servidor decide y guarda; el
  cliente muestra y confirma. `confirmarPeseAAlergia` y `motivoOverride` ya **no** existen en la petición.
- **Se decide por `codigo`, nunca por el texto.** Solo un 409 con `ALERTA_CLINICA` y al menos una alerta abre el aviso.
  Los demás 409 (saldo, visita cancelada, versión) y un `ALERTA_CLINICA` sin lista son errores normales del formulario:
  nada se guardó y no se ofrece confirmar lo que no se puede mostrar.
- **La primera petición nunca lleva confirmación**, tampoco al volver a enviar el formulario después de rechazar.
- **Un componente y un hook para los dos momentos:**

| | Al registrar la visita | Al administrar |
|---|---|---|
| Motivo | No se pide | Obligatorio, máximo 500 |
| Botón que rechaza (foco inicial) | «No registrar la visita» | «No administrar» |
| Botón que confirma | «Revisé la alerta, registrar la visita» | «Administrar de todos modos» |

- **Escape y el clic fuera no hacen nada.** Solo los dos botones cierran el aviso. No hay casilla «ya lo revisé»: el botón
  es la confirmación explícita, y en la visita D-03 pide un solo clic.
- **Segundo 409:** el servidor recalcula siempre. Si llega una alerta que no estaba, el aviso **sigue abierto** con la lista
  completa, las nuevas primero y marcadas «Nueva», conserva el motivo, lleva el foco al botón que rechaza (así una tecla
  Enter repetida no confirma algo que nadie leyó) y exige otra confirmación.
- **Se confirman solo las claves que se mostraron** en el último aviso. La clave cambia si cambia lo que se muestra (por
  ejemplo, la severidad): esa alerta llega como «Nueva» y hay que confirmarla otra vez. Es lo que se busca.
- **Confirmar en la visita no exime al administrar:** no guardes las claves confirmadas para reutilizarlas.
- **Medicamento sin clasificar (D-13):** llega como una alerta `SIN_CLASIFICAR` y se trata igual que las demás. El aviso que
  se adelanta bajo el selector informa; no la sustituye.
- **Resultado incierto** (status 0 o 5xx al confirmar): no se sabe si se guardó. Se vuelve al formulario con sus datos y un
  mensaje que pide comprobar antes de repetir, para no administrar dos veces.
- El rojo se reserva para alertas clínicas (`AptitudDonacionCard.tsx:8-11`).

## Archivos

**Crear:** `src/types/alerta-clinica.ts`; en `src/features/visitas/`: `alerta-clinica.ts`, `administracion-schemas.ts`,
`hooks/use-envio-con-alertas.ts`, `components/AlertaClinicaDialog.tsx`, `components/AdministracionForm.tsx`,
`components/AdministrarMedicamentoDialog.tsx`.
**Crear pruebas** en `src/features/visitas/`: `alerta-clinica.test.ts`, `administracion-schemas.test.ts`,
`hooks/use-envio-con-alertas.test.ts`, `components/AlertaClinicaDialog.test.tsx`,
`components/AdministrarMedicamentoDialog.test.tsx`; **ampliar** `components/RegistrarVisitaPage.test.tsx` y
`components/VisitaDetallePage.test.tsx`.
**Modificar:** `src/lib/api-client.ts`, `src/lib/api-client.test.ts` (C01) y, en `src/features/visitas/`, `types.ts`,
`api/visitas-api.ts`, `hooks/use-visitas.ts`, `components/AdministracionesVisitaCard.tsx`,
`components/RegistrarVisitaPage.tsx`, `components/VisitaForm.tsx`, `components/VisitaDetallePage.tsx`;
`LINEAMIENTOS_SOFTWARE.md` §10; `CLAUDE.md`.

**Antes de empezar:** en el backend, `grep -rn "ALERTA_CLINICA" src/main/java` debe encontrar resultados (B05). Si no hay
ninguno, haz las tareas con la API simulada y **detente** antes del recorrido manual y de integrar.

**Ayudantes de prueba:** `simularApi`, `errorApi` y `renderConRol` (C01, `src/test/`; ejemplos en C05). Una ruta simulada puede
ser una función `(p) => …`: así la primera petición responde 409 y la confirmada, 201. No uses `toHaveTextContent` (C01 lo
excluye): usa `within(…).getByText`.

## Tareas

### Tarea 1: El error con alertas

- [ ] **Prueba** `alerta-clinica.test.ts`:

```ts
const alerta: AlertaClinica = {
  clave: 'ALERGIA-1-RG-001-5', tipo: 'ALERGIA', reglaCodigo: 'RG-001', antecedente: 'Antecedente de prueba',
  severidad: 'GRAVE', medicamentoId: 5, medicamentoNombre: 'Medicamento de prueba', contraindicado: 'Principio de prueba',
  recomendacion: null, mensaje: 'Mensaje de prueba',
}
const error = (extra: Partial<ApiError>): ApiError =>
  ({ timestamp: '', status: 409, error: 'Conflict', message: 'Alerta clínica: prueba', path: '/visitas', ...extra })

it('reconoce el 409 con código y alertas', () => {
  expect(esAlertaClinica(error({ codigo: 'ALERTA_CLINICA', alertas: [alerta] }))).toBe(true)
})
it('no se guía por el texto: un 409 sin código es un error normal', () => {
  expect(esAlertaClinica(error({ alertas: [alerta] }))).toBe(false)
})
it('sin alertas que mostrar no hay nada que confirmar', () => {
  expect(esAlertaClinica(error({ codigo: 'ALERTA_CLINICA', alertas: [] }))).toBe(false)
  expect(esAlertaClinica(error({ codigo: 'ALERTA_CLINICA' }))).toBe(false)
})
it('MOTIVO_REQUERIDO solo vale con 400', () => {
  expect(esMotivoRequerido(error({ status: 400, codigo: 'MOTIVO_REQUERIDO' }))).toBe(true)
  expect(esMotivoRequerido(error({ codigo: 'MOTIVO_REQUERIDO' }))).toBe(false)
})
```

  En `src/lib/api-client.test.ts` añade `'conserva codigo y alertas de un 409'`: una respuesta 409 con esos campos se
  rechaza con el mismo `codigo` y la misma lista.
- [ ] `pnpm test src/features/visitas/alerta-clinica.test.ts` → falla: el módulo no existe.
- [ ] **Implementa** `src/types/alerta-clinica.ts` con el tipo `AlertaClinica` de `contratos.md` §1, campo por campo (va en
  `types/` para que `lib/` no dependa de una función). En `api-client.ts`, añade `alertas?: AlertaClinica[]` a `ApiError` y
  corrige el comentario de `codigo`: también lo traen el 409 `ALERTA_CLINICA` y el 400 `MOTIVO_REQUERIDO`. `normalizar`
  (líneas 116-117) ya conserva los campos del cuerpo: no la cambies. `src/features/visitas/alerta-clinica.ts`:

```ts
/** 'REGISTRO_VISITA': un clic, sin motivo. 'ADMINISTRACION': con motivo (D-03). */
export type MomentoAlerta = 'REGISTRO_VISITA' | 'ADMINISTRACION'

export type ErrorConAlertas = ApiError & { alertas: AlertaClinica[] }

export function esAlertaClinica(error: unknown): error is ErrorConAlertas {
  return (
    isApiError(error) && error.status === 409 && error.codigo === 'ALERTA_CLINICA' && (error.alertas?.length ?? 0) > 0
  )
}

export function esMotivoRequerido(error: unknown): boolean {
  return isApiError(error) && error.status === 400 && error.codigo === 'MOTIVO_REQUERIDO'
}

export const TIPO_ALERTA_LABELS: Record<AlertaClinica['tipo'], string> = {
  ALERGIA: 'Alergia',
  CONDICION_PREEXISTENTE: 'Condición preexistente',
  SIN_CLASIFICAR: 'Medicamento sin clasificar',
}

export const TEXTOS_ALERTA: Record<
  MomentoAlerta,
  { introduccion: string; rechazar: string; confirmar: string; rechazado: string; incierto: string }
> = {
  REGISTRO_VISITA: {
    introduccion:
      'La visita todavía no se ha registrado. Revise lo que está contraindicado para este estudiante; al administrar un medicamento se comprobará de nuevo.',
    rechazar: 'No registrar la visita',
    confirmar: 'Revisé la alerta, registrar la visita',
    rechazado: 'No se registró la visita. El motivo que escribió sigue en el formulario.',
    incierto: 'Antes de repetir, compruebe si aparece una visita abierta de este estudiante.',
  },
  ADMINISTRACION: {
    introduccion: 'Todavía no se ha administrado nada. Revise la alerta antes de decidir.',
    rechazar: 'No administrar',
    confirmar: 'Administrar de todos modos',
    rechazado: 'No se administró el medicamento. Cambie los datos, elija otro medicamento o cierre el formulario.',
    incierto:
      'Antes de repetir, cierre este formulario y compruebe si el medicamento aparece en «Medicamentos administrados».',
  },
}
```

- [ ] `pnpm test src/features/visitas/alerta-clinica.test.ts src/lib && pnpm build` → en verde.

### Tarea 2: El envío que puede pedir confirmación

- [ ] **Prueba** `use-envio-con-alertas.test.ts` con `renderHook` y `enviar = vi.fn()`. `a1` y `a2` son dos alertas
  sintéticas con claves `A1` y `A2`; `error409(alertas)` construye el `ApiError`:

```ts
it('la primera petición no lleva confirmación y la alerta queda pendiente', async () => {
  enviar.mockRejectedValueOnce(error409([a1]))
  await act(() => result.current.intentar({ dosis: '1' }))
  expect(enviar).toHaveBeenCalledWith({ dosis: '1' })
  expect(result.current.pendiente?.alertas).toEqual([a1])
  expect(onExito).not.toHaveBeenCalled()
})
it('confirmar reenvía el mismo cuerpo con las claves mostradas y el motivo', async () => {
  await act(() => result.current.confirmar('Motivo de prueba'))
  expect(enviar).toHaveBeenLastCalledWith({
    dosis: '1', alertasConfirmadas: ['A1'], motivoConfirmacion: 'Motivo de prueba',
  })
  expect(result.current.pendiente).toBeNull()
  expect(onExito).toHaveBeenCalledTimes(1)
})
it('un segundo 409 mantiene el aviso y marca solo la alerta nueva', async () => {
  // 1.ª petición → 409 [a1]; confirmar → 409 [a1, a2]
  expect(result.current.pendiente?.alertas).toEqual([a1, a2])
  expect(result.current.pendiente?.nuevas).toEqual(['A2'])
  expect(onExito).not.toHaveBeenCalled()
  await act(() => result.current.confirmar('Motivo de prueba'))
  expect(enviar.mock.lastCall?.[0].alertasConfirmadas).toEqual(['A1', 'A2'])
})
it('dos confirmaciones seguidas envían una sola petición', async () => {
  await act(() => Promise.all([result.current.confirmar('m'), result.current.confirmar('m')]))
  expect(enviar).toHaveBeenCalledTimes(2) // la primera y una confirmación
})
```

  Además: `'en la visita, confirmar(null) no envía motivoConfirmacion'` (`not.toHaveProperty('motivoConfirmacion')`);
  `'un 409 sin código rechaza intentar y no deja alerta pendiente'`; `'un 409 de saldo al confirmar deja el aviso abierto
  con el mensaje'` (`pendiente` no es null y `error` es el texto del servidor); `'MOTIVO_REQUERIDO va al campo del motivo'`
  (`errorMotivo`); `'sin respuesta al confirmar, vuelve al formulario con el aviso'` (status 0: `pendiente` null y `aviso`
  contiene «Antes de repetir»); `'rechazar no llama a la API y el siguiente intento va otra vez sin confirmación'`;
  `'rechazar no hace nada mientras se guarda'`.
- [ ] `pnpm test src/features/visitas/hooks` → falla: el hook no existe.
- [ ] **Implementa** `hooks/use-envio-con-alertas.ts`:

```ts
export type Confirmacion = { alertasConfirmadas?: string[]; motivoConfirmacion?: string }

type AlertaPendiente<B> = { cuerpo: B; alertas: AlertaClinica[]; /** Claves que no estaban en el aviso anterior. */ nuevas: string[] }

type Opciones<B, R> = {
  momento: MomentoAlerta
  enviar: (cuerpo: B & Confirmacion) => Promise<R>
  onExito: (respuesta: R) => void
}

/**
 * Envío que puede terminar en una alerta clínica (RF-06, D-03). La primera petición nunca lleva
 * confirmación; solo se confirman las alertas que se mostraron, y una alerta nueva pide confirmar otra vez.
 */
export function useEnvioConAlertas<B extends object, R>({ momento, enviar, onExito }: Opciones<B, R>) {
  const [pendiente, setPendiente] = useState<AlertaPendiente<B> | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errorMotivo, setErrorMotivo] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const enCurso = useRef(false)

  /** Rechaza con el error si no es una alerta clínica: lo muestra el formulario. */
  async function intentar(cuerpo: B): Promise<void> {
    if (enCurso.current) return
    enCurso.current = true
    setEnviando(true)
    setAviso(null)
    try {
      onExito(await enviar(cuerpo))
    } catch (e) {
      if (!esAlertaClinica(e)) throw e
      setError(null)
      setErrorMotivo(null)
      setPendiente({ cuerpo, alertas: e.alertas, nuevas: [] })
    } finally {
      enCurso.current = false
      setEnviando(false)
    }
  }

  async function confirmar(motivo: string | null): Promise<void> {
    if (!pendiente || enCurso.current) return
    enCurso.current = true
    setEnviando(true)
    setError(null)
    setErrorMotivo(null)
    try {
      const respuesta = await enviar({
        ...pendiente.cuerpo,
        alertasConfirmadas: pendiente.alertas.map((a) => a.clave),
        ...(motivo ? { motivoConfirmacion: motivo } : {}),
      })
      setPendiente(null)
      onExito(respuesta)
    } catch (e) {
      if (esAlertaClinica(e)) {
        const mostradas = new Set(pendiente.alertas.map((a) => a.clave))
        const nuevas = e.alertas.filter((a) => !mostradas.has(a.clave)).map((a) => a.clave)
        setPendiente({ cuerpo: pendiente.cuerpo, alertas: e.alertas, nuevas })
      } else if (esMotivoRequerido(e)) {
        setErrorMotivo(getErrorMessage(e))
      } else if (esResultadoIncierto(e)) {
        // Quizá se guardó. Al volver a enviar el formulario, la alerta se evalúa y se muestra de nuevo.
        setPendiente(null)
        setAviso(`${getErrorMessage(e)} ${TEXTOS_ALERTA[momento].incierto}`)
      } else {
        setError(getErrorMessage(e))
      }
    } finally {
      enCurso.current = false
      setEnviando(false)
    }
  }

  function rechazar() {
    if (enCurso.current) return
    setPendiente(null)
    setAviso(TEXTOS_ALERTA[momento].rechazado)
  }

  return { intentar, confirmar, rechazar, pendiente, enviando, error, errorMotivo, aviso }
}
```

  (`esResultadoIncierto` es de C05, `resultado-incierto.ts`.) No borres `pendiente` antes de recibir la respuesta.
- [ ] `pnpm test src/features/visitas/hooks && pnpm lint` → en verde.

### Tarea 3: El aviso

- [ ] **Prueba** `AlertaClinicaDialog.test.tsx`, con `render` de Testing Library y `userEvent.setup()` (el aviso no necesita
  sesión ni API):

```tsx
it.each(['REGISTRO_VISITA', 'ADMINISTRACION'] as const)('Escape y clic fuera no cierran ni deciden (%s)', async (momento) => {
  render(<AlertaClinicaDialog {...props} momento={momento} />)
  await usuario.keyboard('{Escape}')
  await usuario.click(document.querySelector('[data-slot="alert-dialog-overlay"]')!)
  expect(screen.getByRole('alertdialog')).toBeVisible()
  expect(onConfirmar).not.toHaveBeenCalled()
  expect(onRechazar).not.toHaveBeenCalled()
})
it('muestra todas las alertas completas, incluido un medicamento sin clasificar', () => {
  // alertas: ALERGIA grave, CONDICION_PREEXISTENTE y SIN_CLASIFICAR
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  for (const a of alertas) expect(screen.getByText(a.mensaje)).toBeVisible()
  expect(screen.getByText('Medicamento sin clasificar')).toBeVisible()
  expect(screen.getByRole('alertdialog', { name: '3 alertas clínicas' })).toBeVisible()
})
it('al administrar, sin motivo no confirma', async () => {
  await usuario.click(screen.getByRole('button', { name: 'Administrar de todos modos' }))
  expect(onConfirmar).not.toHaveBeenCalled()
  expect(screen.getByText('Escriba por qué decide administrarlo pese a la alerta.')).toBeVisible()
})
it('al registrar la visita confirma con un clic y sin pedir motivo', async () => {
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  await usuario.click(screen.getByRole('button', { name: 'Revisé la alerta, registrar la visita' }))
  expect(onConfirmar).toHaveBeenCalledExactlyOnceWith(null)
})
it('una alerta nueva conserva el motivo, se marca y devuelve el foco al botón que rechaza', async () => {
  await usuario.type(screen.getByLabelText(/Motivo de la decisión/), 'Motivo de prueba')
  rerender(<AlertaClinicaDialog {...props} alertas={[a1, a2]} nuevas={['A2']} />)
  const primera = within(screen.getAllByRole('listitem')[0])
  expect(primera.getByText('Nueva')).toBeVisible()
  expect(primera.getByText(a2.mensaje)).toBeVisible()
  expect(screen.getByRole('alert').textContent).toContain('Apareció 1 alerta nueva')
  expect(screen.getByLabelText(/Motivo de la decisión/)).toHaveValue('Motivo de prueba')
  expect(screen.getByRole('button', { name: 'No administrar' })).toHaveFocus()
})
```

  Además: `'el foco inicial está en el botón que rechaza'`; `'el motivo no admite más de 500 caracteres'`; `'mientras guarda,
  ningún botón actúa'`; `'un doble clic no confirma dos veces'` (`user.dblClick` → `onConfirmar` una vez); `'muestra el
  error del servidor sin cerrar'`.
- [ ] `pnpm test src/features/visitas/components/AlertaClinicaDialog.test.tsx` → falla: no existe.
- [ ] **Implementa** `administracion-schemas.ts` (patrón `inventario-schemas.ts:1-19` y `:52`; `z` de `'zod/v4'`):

```ts
export const motivoConfirmacionSchema = z
  .string()
  .trim()
  .min(1, 'Escriba por qué decide administrarlo pese a la alerta.')
  .max(500, 'El motivo admite como máximo 500 caracteres; resúmalo.')

export const administracionSchema = z.object({
  medicamentoId: z.number({ error: MSG.medicamento }).int().min(1, MSG.medicamento),
  dosis: z.string().trim().min(1, MSG.dosis).max(200, MSG.dosisLarga),
  cantidad: z.number({ error: MSG.cantidad }).int(MSG.cantidad).min(1, MSG.cantidad),
})
export type AdministracionFormValues = z.infer<typeof administracionSchema>
```

  con `MSG.medicamento` «Seleccione el medicamento que va a administrar.», `MSG.dosis` «Escriba la dosis administrada (por
  ejemplo, 500 mg).», `MSG.dosisLarga` «La dosis admite como máximo 200 caracteres; acórtela.» y `MSG.cantidad` «Escriba una
  cantidad entera mayor que 0.».
- [ ] **Implementa** `AlertaClinicaDialog.tsx`:

```tsx
type AlertaClinicaDialogProps = {
  momento: MomentoAlerta
  estudiante: { nombreCompleto: string; matricula: string }
  alertas: AlertaClinica[]
  nuevas: string[]
  enviando: boolean
  error: string | null
  errorMotivo: string | null
  onConfirmar: (motivo: string | null) => void
  onRechazar: () => void
}

/**
 * Aviso de alerta clínica (RF-06, C5) para los dos momentos. Solo sus dos botones lo cierran: Escape y el clic
 * fuera no deciden nada. Se monta con la alerta y se desmonta al resolverla, así no guarda estado entre alertas.
 */
export function AlertaClinicaDialog({
  momento, estudiante, alertas, nuevas, enviando, error, errorMotivo, onConfirmar, onRechazar,
}: AlertaClinicaDialogProps) {
  const textos = TEXTOS_ALERTA[momento]
  const pideMotivo = momento === 'ADMINISTRACION'
  const [motivo, setMotivo] = useState('')
  const [errorLocal, setErrorLocal] = useState<string | null>(null)
  const botonRechazar = useRef<HTMLButtonElement>(null)
  const mensajeMotivo = errorLocal ?? errorMotivo ?? undefined
  // Las nuevas primero: son las que todavía no se han leído.
  const ordenadas = [...alertas].sort((a, b) => Number(nuevas.includes(b.clave)) - Number(nuevas.includes(a.clave)))

  // Una alerta nueva no debe confirmarse con la misma tecla que confirmó la anterior.
  useEffect(() => {
    if (nuevas.length > 0) botonRechazar.current?.focus()
  }, [nuevas])

  function confirmar(evento: MouseEvent<HTMLButtonElement>) {
    // detail > 1: segundo clic de un doble clic.
    if (enviando || evento.detail > 1) return
    if (!pideMotivo) return onConfirmar(null)
    const resultado = motivoConfirmacionSchema.safeParse(motivo)
    if (!resultado.success) return setErrorLocal(resultado.error.issues[0].message)
    setErrorLocal(null)
    onConfirmar(resultado.data)
  }

  return (
    <AlertDialog open>
      <AlertDialogContent
        className="max-h-[85vh] overflow-y-auto border-destructive"
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <TriangleAlertIcon aria-hidden="true" className="size-5" />
            {alertas.length === 1 ? 'Alerta clínica' : `${alertas.length} alertas clínicas`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {estudiante.nombreCompleto} ({estudiante.matricula}). {textos.introduccion}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {/* aviso de nuevas, lista, motivo, error y botones */}
      </AlertDialogContent>
    </AlertDialog>
  )
}
```

  Dentro, en este orden:
  1. Si `nuevas.length > 0`, `<p role="alert">`: «Apareció 1 alerta nueva. Revísela antes de continuar.» o «Aparecieron N
     alertas nuevas. Revíselas antes de continuar.»
  2. `<ul>` con un `<li key={clave}>` por alerta, sin recortar, plegar ni limitar: `Badge` `destructive` con
     `TIPO_ALERTA_LABELS[tipo]`, `Badge` `outline` «Nueva» si corresponde, `mensaje` en `font-medium` y, solo si no son
     null, «Severidad: …» (`SEVERIDAD_LABELS`, `src/features/estudiantes/labels.ts:34`), «Contraindicado: …» y
     «Recomendación: …».
  3. Si `pideMotivo`: `LeyendaObligatorios`, `Label required` «Motivo de la decisión», `Textarea` controlado (`aria-invalid`,
     `aria-describedby`) y `ErrorCampo` con `mensajeMotivo`.
  4. Si `error`, `<p role="alert" className="text-sm text-destructive">`.
  5. `AlertDialogFooter`: `AlertDialogCancel` (`ref={botonRechazar}`, `onClick={onRechazar}`, `textos.rechazar`) y `Button
     type="button" variant="destructive" onClick={confirmar}` con `textos.confirmar` o «Guardando…». Los dos usan
     `aria-disabled={enviando}` en vez de `disabled`, para no perder el foco mientras se guarda.

  No pases `onOpenChange` (patrón `InactivityWarningDialog.tsx:28-32`): Radix ya ignora el clic fuera en un `AlertDialog`.
- [ ] `pnpm test src/features/visitas/components/AlertaClinicaDialog.test.tsx && pnpm lint && pnpm build` → en verde.

### Tarea 4: Administrar un medicamento

- [ ] **Prueba** `AdministrarMedicamentoDialog.test.tsx` (rol ENFERMERIA; `GET /medicamentos` con uno clasificado y otro con
  `clasificado: false`):

```tsx
it('sin conflicto, administra sin mostrar ningún aviso', async () => {
  await completar({ medicamento: 'Medicamento A', dosis: '500 mg', cantidad: '1' })
  await usuario.click(screen.getByRole('button', { name: 'Administrar' }))
  await waitFor(() => expect(onCerrar).toHaveBeenCalled())
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  const [alta] = api.peticiones.filter((p) => p.method === 'post')
  expect(alta.cuerpo).toEqual({ medicamentoId: 5, dosis: '500 mg', cantidad: 1 })
})
it('con alerta, no cierra el formulario hasta que alguien decide', async () => {
  // POST → 409 ALERTA_CLINICA [a1]
  expect(await screen.findByRole('alertdialog')).toBeVisible()
  expect(onCerrar).not.toHaveBeenCalled()
  await usuario.click(screen.getByRole('button', { name: 'No administrar' }))
  expect(screen.getByText(/No se administró el medicamento/)).toBeVisible()
  expect(screen.getByLabelText(/Dosis/)).toHaveValue('500 mg')
  expect(api.peticiones.filter((p) => p.method === 'post')).toHaveLength(1)
})
it('un 409 de saldo se ve en el formulario y no abre el aviso', async () => {
  // POST → 409 sin codigo, message 'No se registró la administración: no hay existencias suficientes…'
  expect(await screen.findByText(/no hay existencias suficientes/)).toBeVisible()
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
})
it('Escape en el formulario no lo cierra mientras espera la respuesta', async () => {
  // POST pendiente; Escape; el POST responde 409 ALERTA_CLINICA
  expect(onCerrar).not.toHaveBeenCalled()
  expect(await screen.findByRole('alertdialog')).toBeVisible()
})
```

  Además: `'valida medicamento, dosis y cantidad sin llamar a la API'` (cantidad 0, -1 y 1.5); `'confirma con motivo y cierra'`
  (cuerpo con `alertasConfirmadas` y `motivoConfirmacion`); `'dos 409 seguidos: el segundo muestra la alerta nueva y exige
  confirmar de nuevo'`; `'un medicamento sin clasificar avisa bajo el selector y sigue mostrando la alerta del servidor'`;
  `'si no cargan los medicamentos ofrece reintentar y no dice que no hay'`.
  En `VisitaDetallePage.test.tsx`: `'ofrece administrar en atención y finalizada, no en espera ni cancelada'` y
  `'administrar no borra la atención que se estaba escribiendo'`.
- [ ] `pnpm test src/features/visitas/components` → falla: no hay formulario de administración.
- [ ] **Datos.** En `types.ts`:

```ts
/** AdministracionMedicamentoRequest. Las alertas se confirman solo después de que el servidor las muestre. */
export type AdministracionMedicamentoRequest = {
  medicamentoId: number
  dosis: string
  cantidad: number
  alertasConfirmadas?: string[]
  motivoConfirmacion?: string
}
```

  y `alertasConfirmadas?: string[]` en `VisitaRequest`. En `visitas-api.ts`, `administrarMedicamento(visitaId, body)` →
  `POST /visitas/{id}/administraciones` → `AdministracionMedicamento`. En `use-visitas.ts`:

```ts
export function useAdministrarMedicamento(visita: Pick<Visita, 'id' | 'estudianteId'>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: AdministracionMedicamentoRequest) => administrarMedicamento(visita.id, body),
    // Ni la visita ni los datos críticos cambian: no se vuelven a leer (cada lectura va a la bitácora).
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CLAVES_VISITA.administraciones(visita.id) })
      void qc.invalidateQueries({ queryKey: CLAVES_ESTUDIANTE.administraciones(visita.estudianteId) })
    },
    onError: (error) => {
      if (esResultadoIncierto(error)) {
        void qc.invalidateQueries({ queryKey: CLAVES_VISITA.administraciones(visita.id) })
      }
    },
  })
}
```

- [ ] **`AdministracionForm.tsx`** (`onSubmit: (v: AdministracionFormValues) => Promise<void>`, `onCancel`, `aviso: string |
  null`), con la estructura de `MovimientoForm.tsx`: `LeyendaObligatorios`; «Medicamento» (`Combobox`, como `:81-103`, opciones
  de `useMedicamentos()` con `activo !== false` y `keywords: [...tiposMedicamento, ...principiosActivos.map((p) => p.nombre)]`);
  «Dosis» (`Input`, «Por ejemplo, 500 mg»); «Cantidad» (como `:128-141`, etiqueta «Cantidad (<unidad de medida>)» con un
  medicamento elegido); `aviso` y `root.servidor` con `role="alert"`; «Cancelar» y «Administrar» / «Guardando…».
  - Bajo el medicamento, su concentración y vía si vienen. Si `!clasificado`: «Este medicamento no tiene principio activo
    registrado y el sistema no puede comprobar si está contraindicado. Al administrarlo deberá confirmarlo y escribir el
    motivo. Pida a almacén que lo clasifique.»
  - Mientras cargan, el selector va desactivado con «Cargando medicamentos…». Con error, `ErrorCarga` (C02) con «No se pudieron
    cargar los medicamentos» en lugar del selector. Con la lista vacía: «Almacén todavía no ha registrado medicamentos.».
    No muestres saldos (§3).
  - Errores con `mostrarErrorServidor`; si `esResultadoIncierto(error)`, añade `TEXTOS_ALERTA.ADMINISTRACION.incierto`.
- [ ] **`AdministrarMedicamentoDialog.tsx`** (`visita: Visita`, `onCerrar: () => void`). El envío vive aquí, por encima del
  formulario, para que una alerta que llega tarde siempre tenga dónde mostrarse:

```tsx
const administrar = useAdministrarMedicamento(visita)
const envio = useEnvioConAlertas<AdministracionFormValues, AdministracionMedicamento>({
  momento: 'ADMINISTRACION',
  enviar: administrar.mutateAsync,
  onExito: () => {
    toast.success('Medicamento administrado', {
      description: 'Quedó registrado en la visita y en la historia clínica del estudiante.',
    })
    onCerrar()
  },
})
return (
  <>
    <FormDialog
      open
      onOpenChange={(abierto) => {
        if (!abierto && !envio.enviando && !envio.pendiente) onCerrar()
      }}
      title="Administrar medicamento"
      description={`${visita.estudianteNombreCompleto} (${visita.estudianteMatricula})`}
    >
      <AdministracionForm onSubmit={envio.intentar} onCancel={onCerrar} aviso={envio.aviso} />
    </FormDialog>
    {envio.pendiente && (
      <AlertaClinicaDialog
        momento="ADMINISTRACION"
        estudiante={{ nombreCompleto: visita.estudianteNombreCompleto, matricula: visita.estudianteMatricula }}
        alertas={envio.pendiente.alertas}
        nuevas={envio.pendiente.nuevas}
        enviando={envio.enviando}
        error={envio.error}
        errorMotivo={envio.errorMotivo}
        onConfirmar={envio.confirmar}
        onRechazar={envio.rechazar}
      />
    )}
  </>
)
```

  «Cancelar» del formulario va con `disabled={isSubmitting}`, por la misma razón.
- [ ] `AdministracionesVisitaCard` recibe `visita: Visita` en lugar de `visitaId` (ajusta `VisitaDetallePage`) y muestra
  «Administrar medicamento» en `EN_ATENCION` y `ATENDIDO` si `usePermiso('visitas')`; el diálogo se monta solo al abrirlo.
- [ ] `pnpm test src/features/visitas && pnpm lint && pnpm build` → en verde.

### Tarea 5: La alerta al registrar la visita

- [ ] **Prueba,** en `RegistrarVisitaPage.test.tsx`:

```tsx
it('con antecedentes contraindicados, avisa y registra con un clic y sin motivo', async () => {
  // POST /visitas → 409 ALERTA_CLINICA [a1]; con alertasConfirmadas → 201; /atender → 200
  await usuario.click(await screen.findByRole('button', { name: 'Revisé la alerta, registrar la visita' }))
  await waitFor(() => expect(ubicacion()).toBe('/visitas/9'))
  const altas = api.peticiones.filter((p) => p.url === '/visitas')
  expect(altas[0].cuerpo).toEqual({ estudianteId: 7, motivoConsulta: 'Dolor de cabeza' })
  expect(altas[1].cuerpo).toEqual({ estudianteId: 7, motivoConsulta: 'Dolor de cabeza', alertasConfirmadas: ['A1'] })
})
it('«No registrar la visita» conserva el motivo y no comienza ninguna atención', async () => {
  await usuario.click(await screen.findByRole('button', { name: 'No registrar la visita' }))
  expect(screen.getByLabelText(/Motivo de la visita/)).toHaveValue('Dolor de cabeza')
  expect(api.peticiones.some((p) => p.url.endsWith('/atender'))).toBe(false)
})
```

  Además: `'una alerta nueva al confirmar vuelve a pedir la confirmación'` y `'sin antecedentes con reglas no aparece ningún
  aviso'`.
- [ ] `pnpm test src/features/visitas/components/RegistrarVisitaPage.test.tsx` → falla: el 409 se ve como error del formulario.
- [ ] **Implementa.** En `RegistrarVisitaPage`, `useEnvioConAlertas<VisitaRequest, VisitaRegistrada>` con `momento:
  'REGISTRO_VISITA'`, `enviar: registrar.mutateAsync` y en `onExito` el toast y el `navigate` que C05 dejó tras `mutateAsync`.
  `VisitaForm` recibe además `aviso: string | null` y lo muestra con `role="alert"`; su `onSubmit` llama a `envio.intentar({
  estudianteId, motivoConsulta })`. `{envio.pendiente && <AlertaClinicaDialog momento="REGISTRO_VISITA" … />}` con nombre y
  matrícula de los datos críticos. En `VisitaForm`, el texto literal que C05 puso para el resultado incierto pasa a ser
  `TEXTOS_ALERTA.REGISTRO_VISITA.incierto`. La alerta sale de `crearVisita`: el `try/catch` de `/atender` no debe tragársela.
- [ ] `pnpm test && pnpm lint && pnpm build` → en verde.

### Tarea 6: Cierre

- [ ] §10 de `LINEAMIENTOS_SOFTWARE.md`, en los dos repositorios y con el mismo texto: «RF-03 y RF-04 Visitas y
  administración» y «RF-06 Alertas» → Cumple en la interfaz, y di si CP-01 se recorrió o sigue pendiente. No escribas que las
  reglas están validadas.
- [ ] `CLAUDE.md`: endpoint de administraciones, y que una acción que pueda responder `ALERTA_CLINICA` usa
  `useEnvioConAlertas` con `AlertaClinicaDialog`, sin otro diálogo ni comparación de textos.

## No hacer

- No evalúes reglas en el cliente ni ocultes medicamentos contraindicados del selector: la regla la aplica el servidor.
- No agrupes ni resumas alertas, no añadas «no volver a mostrar» ni confirmes con un `toast` o `window.confirm`.
- No reintentes solo una administración ni un alta de visita que falló.
- No escribas en pruebas ni datos de ejemplo relaciones reales entre medicamentos y antecedentes: usa nombres de prueba.
- No añadas otro momento de alerta (medicamentos habituales, carné) ni registro de reacciones adversas.

## Verificación final

- [ ] `pnpm lint && pnpm test && pnpm build` en verde; anota la salida.
- [ ] Manual con B05 en marcha, como enfermería y con datos sintéticos. Usa **las reglas que ya estén en `reglas_alerta`**;
  si no hay ninguna que sirva, **detente y pregunta** cuál usar: no inventes ni insertes reglas. Si el medicamento no tiene
  existencias (en la demostración solo las tienen dos), registra antes una entrada con la cuenta de almacén.
  1. Estudiante con una alergia con regla → «Registrar visita» → aviso «Alerta clínica», foco en «No registrar la visita».
     Escape y clic fuera: nada cambia. Un clic en «Revisé la alerta, registrar la visita» → visita «En atención».
  2. **CP-01:** «Administrar medicamento» con uno contraindicado → aviso con antecedente y contraindicación. Sin motivo no
     deja continuar. «No administrar» → la tabla sigue vacía. Repetir, escribir el motivo y «Administrar de todos modos» → fila
     con «Alerta confirmada», motivo, usuario, fecha y cantidad.
  3. Repetir 1 y 2 con una condición preexistente que tenga regla.
  4. Medicamento sin principio activo → aviso «Medicamento sin clasificar»; se administra solo con motivo. Desde B03 no hay
     ninguno: usa el `DELETE` de la «Verificación final» de B05 en la base de desarrollo **local**, sin reiniciar la API.
  5. Con almacén, clasifica ese medicamento (C04) y adminístralo a un estudiante sin conflicto con él → sin aviso.
  6. Cantidad mayor que el saldo → error en el formulario, sin aviso de alerta, y ninguna fila nueva.
  7. Con el aviso abierto, detener la API y confirmar → vuelve al formulario y pide comprobar antes de repetir.
- [ ] Repetir el paso 2 solo con teclado y a 1366 × 768: con varias alertas, el aviso se desplaza y los botones se alcanzan.
