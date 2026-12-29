import { useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { TriangleAlertIcon } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { SEVERIDAD_LABELS } from '@/features/estudiantes/labels'
import type { AlertaClinica } from '@/types/alerta-clinica'
import { motivoConfirmacionSchema } from '../administracion-schemas'
import { TEXTOS_ALERTA, TIPO_ALERTA_LABELS, type MomentoAlerta } from '../alerta-clinica'

type AlertaClinicaDialogProps = {
  momento: MomentoAlerta
  estudiante: { nombreCompleto: string; matricula: string }
  alertas: AlertaClinica[]
  /** Claves de las alertas que no estaban en el aviso anterior. */
  nuevas: string[]
  enviando: boolean
  error: string | null
  errorMotivo: string | null
  onConfirmar: (motivo: string | null) => void
  onRechazar: () => void
}

/** Los botones no usan `disabled`: perderían el foco mientras se guarda. */
const BOTON_OCUPADO = 'aria-disabled:cursor-not-allowed aria-disabled:opacity-50'

/** Desde que aparece una alerta, en este tiempo (ms) nadie ha podido leerla: una tecla venía de antes. */
const ESPERA_TECLADO = 500

/**
 * Aviso de alerta clínica (RF-06, C5) para los dos momentos. Solo sus dos botones lo cierran: Escape y el clic
 * fuera no deciden nada. Se monta con la alerta y se desmonta al resolverla, así no guarda estado entre alertas.
 */
export function AlertaClinicaDialog({
  momento,
  estudiante,
  alertas,
  nuevas,
  enviando,
  error,
  errorMotivo,
  onConfirmar,
  onRechazar,
}: AlertaClinicaDialogProps) {
  const textos = TEXTOS_ALERTA[momento]
  const pideMotivo = momento === 'ADMINISTRACION'
  const [motivo, setMotivo] = useState('')
  const [errorLocal, setErrorLocal] = useState<string | null>(null)
  const contenido = useRef<HTMLDivElement>(null)
  const campoMotivo = useRef<HTMLTextAreaElement>(null)
  const botonRechazar = useRef<HTMLButtonElement>(null)
  const mostradasEn = useRef(0)
  const mensajeMotivo = errorLocal ?? errorMotivo ?? undefined
  // Las nuevas primero: son las que todavía no se han leído.
  const ordenadas = [...alertas].sort((a, b) => Number(nuevas.includes(b.clave)) - Number(nuevas.includes(a.clave)))

  useLayoutEffect(() => {
    mostradasEn.current = performance.now()
  }, [alertas])

  // Una alerta nueva no debe confirmarse con la misma tecla que confirmó la anterior: el foco cambia antes de que
  // se pueda pulsar otra. El aviso vuelve arriba, que es donde está la alerta nueva.
  useLayoutEffect(() => {
    if (nuevas.length === 0) return
    botonRechazar.current?.focus({ preventScroll: true })
    if (contenido.current) contenido.current.scrollTop = 0
  }, [nuevas])

  /**
   * El foco llega a un botón cuando la tecla que envió el formulario, o que confirmó la alerta anterior, puede seguir
   * pulsada. Ni su repetición ni una segunda pulsación inmediata deciden. Dentro del motivo, Enter escribe otra línea.
   */
  function frenarTecla(evento: KeyboardEvent<HTMLDivElement>) {
    if (!(evento.target instanceof HTMLButtonElement) || (evento.key !== 'Enter' && evento.key !== ' ')) return
    if (evento.repeat || performance.now() - mostradasEn.current < ESPERA_TECLADO) evento.preventDefault()
  }

  /** detail > 1: segundo clic de un doble clic, que empezó antes de ver lo que hay ahora en pantalla. */
  function ignorar(evento: MouseEvent<HTMLButtonElement>) {
    return enviando || evento.detail > 1
  }

  function confirmar(evento: MouseEvent<HTMLButtonElement>) {
    if (ignorar(evento)) return
    if (!pideMotivo) return onConfirmar(null)
    const resultado = motivoConfirmacionSchema.safeParse(motivo)
    if (!resultado.success) {
      setErrorLocal(resultado.error.issues[0].message)
      campoMotivo.current?.focus()
      return
    }
    setErrorLocal(null)
    onConfirmar(resultado.data)
  }

  return (
    // Sin onOpenChange: Radix ya ignora el clic fuera en un AlertDialog, y cada botón decide qué hacer.
    <AlertDialog open>
      <AlertDialogContent
        ref={contenido}
        className="max-h-[85vh] overflow-y-auto border-destructive data-[size=default]:sm:max-w-xl"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onKeyDown={frenarTecla}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <TriangleAlertIcon aria-hidden="true" className="size-5 shrink-0" />
            {alertas.length === 1 ? 'Alerta clínica' : `${alertas.length} alertas clínicas`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {estudiante.nombreCompleto} ({estudiante.matricula}). {textos.introduccion}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {nuevas.length > 0 && (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {nuevas.length === 1
              ? 'Apareció 1 alerta nueva. Revísela antes de continuar.'
              : `Aparecieron ${nuevas.length} alertas nuevas. Revíselas antes de continuar.`}
          </p>
        )}

        {/* Todas y completas: una alerta que no se ve es una alerta omitida. */}
        <ul className="min-w-0 space-y-3">
          {ordenadas.map((alerta) => (
            <li
              key={alerta.clave}
              className="space-y-1 rounded-md border border-destructive/30 p-3 text-sm break-words"
            >
              <div className="flex flex-wrap gap-2">
                <Badge variant="destructive">{TIPO_ALERTA_LABELS[alerta.tipo]}</Badge>
                {nuevas.includes(alerta.clave) && <Badge variant="outline">Nueva</Badge>}
              </div>
              <p className="font-medium">{alerta.mensaje}</p>
              {alerta.severidad !== null && <p>Severidad: {SEVERIDAD_LABELS[alerta.severidad]}</p>}
              {alerta.contraindicado !== null && <p>Contraindicado: {alerta.contraindicado}</p>}
              {alerta.recomendacion !== null && <p>Recomendación: {alerta.recomendacion}</p>}
            </li>
          ))}
        </ul>

        {pideMotivo && (
          <div className="min-w-0 space-y-2">
            <LeyendaObligatorios />
            <Label htmlFor="alerta-motivo" required>
              Motivo de la decisión
            </Label>
            <Textarea
              ref={campoMotivo}
              id="alerta-motivo"
              value={motivo}
              readOnly={enviando}
              onChange={(e) => {
                setMotivo(e.target.value)
                setErrorLocal(null)
              }}
              aria-invalid={mensajeMotivo !== undefined}
              aria-describedby={mensajeMotivo !== undefined ? 'alerta-motivo-error' : undefined}
            />
            <ErrorCampo id="alerta-motivo-error" mensaje={mensajeMotivo} />
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel
            ref={botonRechazar}
            aria-disabled={enviando}
            className={BOTON_OCUPADO}
            onClick={(evento) => {
              if (!ignorar(evento)) onRechazar()
            }}
          >
            {textos.rechazar}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            aria-disabled={enviando}
            className={BOTON_OCUPADO}
            onClick={confirmar}
          >
            {enviando ? 'Guardando…' : textos.confirmar}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
