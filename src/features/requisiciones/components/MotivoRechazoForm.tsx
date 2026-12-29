import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { mostrarErrorServidor } from '@/features/inventario/form-utils'
import { motivoRechazoSchema, type MotivoRechazoFormValues } from '../requisicion-schema'

type MotivoRechazoFormProps = {
  /** Qué se rechaza: «Rechazar la requisición». */
  etiquetaEnviar: string
  /** Rechaza con ese motivo; si el servidor no lo acepta, debe lanzar el error para mostrarlo aquí. */
  onSubmit: (motivo: string) => Promise<void>
  onCancel: () => void
}

/** Motivo obligatorio de un rechazo: es lo que lee quien hizo la solicitud. */
export function MotivoRechazoForm({ etiquetaEnviar, onSubmit, onCancel }: MotivoRechazoFormProps) {
  const form = useForm<MotivoRechazoFormValues>({
    resolver: zodResolver(motivoRechazoSchema),
    defaultValues: { motivo: '' },
  })
  const { errors, isSubmitting } = form.formState

  async function enviar({ motivo }: MotivoRechazoFormValues) {
    form.clearErrors('root.servidor')
    try {
      await onSubmit(motivo)
    } catch (error) {
      mostrarErrorServidor(error, form, ['motivo'])
    }
  }

  return (
    <form onSubmit={form.handleSubmit(enviar)} className="space-y-4" noValidate>
      <LeyendaObligatorios />

      <div className="space-y-2">
        <Label htmlFor="rechazo-motivo" required>
          Motivo del rechazo
        </Label>
        <Textarea
          id="rechazo-motivo"
          // Sustituye al botón que se acaba de pulsar, que tenía el foco.
          autoFocus
          readOnly={isSubmitting}
          aria-invalid={!!errors.motivo}
          aria-describedby={errors.motivo ? 'rechazo-motivo-error' : undefined}
          {...form.register('motivo')}
        />
        <ErrorCampo id="rechazo-motivo-error" mensaje={errors.motivo?.message} />
      </div>

      {errors.root?.servidor?.message ? (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.servidor.message}
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" variant="destructive" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : etiquetaEnviar}
        </Button>
      </div>
    </form>
  )
}
