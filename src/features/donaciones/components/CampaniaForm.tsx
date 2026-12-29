import { useEffect, useRef, useState } from 'react'
import { useForm, type Path } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { BuscadorEstudiante } from '@/features/estudiantes/components/BuscadorEstudiante'
import type { EstudianteResumenResponse } from '@/features/estudiantes/types'
import { enfocarPrimerError, mostrarErrorServidor } from '@/features/inventario/form-utils'
import { esResultadoIncierto } from '@/features/visitas/resultado-incierto'
import { useEnPantalla } from '@/hooks/use-en-pantalla'
import { getErrorMessage } from '@/lib/form-errors'
import { campaniaSchema, type CampaniaFormValues } from '../campania-schema'

const CAMPOS: ReadonlyArray<Path<CampaniaFormValues>> = ['estudianteObjetivoId', 'mensaje']

/** El buscador y el botón «Cambiar» comparten este id: nunca están a la vez. */
const ID_ESTUDIANTE = 'campania-estudiante'
const ID_ELEGIDO = `${ID_ESTUDIANTE}-elegido`
const ID_MENSAJE = 'campania-mensaje'

const SIN_CONFIRMAR =
  'No se pudo saber si la campaña se solicitó. Búsquela en la lista de campañas antes de solicitarla otra vez.'

type CampaniaFormProps = {
  /** Solicita la campaña; si el servidor la rechaza, debe lanzar el error para mostrarlo aquí. */
  onSubmit: (values: CampaniaFormValues) => Promise<void>
  onCancel: () => void
}

/** Solicitud de una campaña de donación para un estudiante (D-15). Administración la aprueba sin saber para quién es. */
export function CampaniaForm({ onSubmit, onCancel }: CampaniaFormProps) {
  const enPantalla = useEnPantalla()
  /** A quién se eligió, para mostrarlo; al servidor solo va su id. */
  const [estudiante, setEstudiante] = useState<EstudianteResumenResponse | null>(null)
  const form = useForm<CampaniaFormValues>({
    resolver: zodResolver(campaniaSchema),
    defaultValues: { estudianteObjetivoId: 0, mensaje: '' },
    // Lo hace enfocarPrimerError, que también conoce el buscador.
    shouldFocusError: false,
  })
  const { errors, isSubmitting } = form.formState

  // Al elegir o cambiar de estudiante desaparece el control que tenía el foco. Al elegir pasa al nombre, no a «Cambiar»:
  // otro Enter quitaría al estudiante.
  const moverFoco = useRef(false)
  useEffect(() => {
    if (!moverFoco.current) return
    moverFoco.current = false
    document.getElementById(estudiante ? ID_ELEGIDO : ID_ESTUDIANTE)?.focus()
  }, [estudiante])

  function elegir(nuevo: EstudianteResumenResponse | null) {
    moverFoco.current = true
    setEstudiante(nuevo)
    form.setValue('estudianteObjetivoId', nuevo?.id ?? 0, { shouldDirty: true })
    // Eran del estudiante anterior.
    form.clearErrors('estudianteObjetivoId')
    form.clearErrors('root.servidor')
  }

  async function enviar(values: CampaniaFormValues) {
    form.clearErrors('root.servidor')
    try {
      await onSubmit(values)
    } catch (error) {
      const incierto = esResultadoIncierto(error)
      if (!enPantalla.current) {
        toast.error(incierto ? SIN_CONFIRMAR : getErrorMessage(error, 'No se pudo solicitar la campaña'))
      } else if (incierto) {
        form.setError('root.servidor', { message: SIN_CONFIRMAR })
      } else {
        mostrarErrorServidor(error, form, CAMPOS)
      }
    }
  }

  const errorEstudiante = errors.estudianteObjetivoId && `${ID_ESTUDIANTE}-error`

  return (
    <form
      onSubmit={form.handleSubmit(enviar, () =>
        enfocarPrimerError(form, [
          ['estudianteObjetivoId', ID_ESTUDIANTE],
          ['mensaje', ID_MENSAJE],
        ]),
      )}
      className="min-w-0 space-y-4"
      noValidate
    >
      <LeyendaObligatorios />

      <div className="space-y-2">
        <Label htmlFor={estudiante ? undefined : ID_ESTUDIANTE} required>
          Estudiante
        </Label>
        {estudiante ? (
          <div className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
            <p id={ID_ELEGIDO} tabIndex={-1} className="min-w-0 text-sm break-words">
              <span className="font-medium">{`${estudiante.nombre} ${estudiante.apellido}`}</span>{' '}
              <span className="text-muted-foreground">{`Matrícula ${estudiante.matricula}`}</span>
            </p>
            <Button
              id={ID_ESTUDIANTE}
              type="button"
              variant="outline"
              size="sm"
              aria-describedby={[ID_ELEGIDO, errorEstudiante].filter(Boolean).join(' ')}
              // Lo que responda el servidor es sobre el estudiante que se envió.
              disabled={isSubmitting}
              onClick={() => elegir(null)}
            >
              Cambiar
            </Button>
          </div>
        ) : (
          <BuscadorEstudiante
            id={ID_ESTUDIANTE}
            origen="campania"
            onSeleccionar={elegir}
            aria-required
            aria-invalid={!!errorEstudiante}
            aria-describedby={errorEstudiante}
          />
        )}
        <ErrorCampo id={`${ID_ESTUDIANTE}-error`} mensaje={errors.estudianteObjetivoId?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor={ID_MENSAJE}>Mensaje para los donantes (opcional)</Label>
        <Textarea
          id={ID_MENSAJE}
          readOnly={isSubmitting}
          aria-invalid={!!errors.mensaje}
          aria-describedby={[`${ID_MENSAJE}-ayuda`, errors.mensaje && `${ID_MENSAJE}-error`].filter(Boolean).join(' ')}
          {...form.register('mensaje')}
        />
        <p id={`${ID_MENSAJE}-ayuda`} className="text-xs text-muted-foreground">
          Lo leerán administración y los donantes: no escriba el nombre, la matrícula ni datos de salud del estudiante.
        </p>
        <ErrorCampo id={`${ID_MENSAJE}-error`} mensaje={errors.mensaje?.message} />
      </div>

      {errors.root?.servidor?.message ? (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.servidor.message}
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Solicitando…' : 'Solicitar campaña'}
        </Button>
      </div>
    </form>
  )
}
