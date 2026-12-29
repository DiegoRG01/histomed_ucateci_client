import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'

import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { useEnPantalla } from '@/hooks/use-en-pantalla'
import { getErrorMessage } from '@/lib/form-errors'
import { mostrarErrorServidor } from '../form-utils'
import { atenderAlertaSchema, type AtenderAlertaFormValues } from '../inventario-schemas'
import type { AlertaExistenciaMinima } from '../types'

type AtenderAlertaFormProps = {
  alerta: AlertaExistenciaMinima
  /** Marca la alerta; si el servidor rechaza, debe lanzar el error para mostrarlo aquí. */
  onSubmit: (values: AtenderAlertaFormValues) => Promise<void>
  onCancel: () => void
}

/**
 * Deja constancia de que almacén se ocupa de la alerta (RF-05, A6). No cambia el saldo ni la resuelve, y se dice antes
 * de guardar: la alerta sigue en la lista.
 */
export function AtenderAlertaForm({ alerta, onSubmit, onCancel }: AtenderAlertaFormProps) {
  const enPantalla = useEnPantalla()
  const form = useForm<AtenderAlertaFormValues>({
    resolver: zodResolver(atenderAlertaSchema),
    defaultValues: { nota: '' },
  })
  const { errors, isSubmitting } = form.formState

  async function enviar(values: AtenderAlertaFormValues) {
    form.clearErrors('root.servidor')
    try {
      await onSubmit(values)
    } catch (error) {
      if (!enPantalla.current) {
        toast.error(getErrorMessage(error, `No se pudo atender la alerta de «${alerta.insumoNombre}»`))
        return
      }
      mostrarErrorServidor(error, form, ['nota'])
    }
  }

  return (
    <form onSubmit={form.handleSubmit(enviar)} className="space-y-4" noValidate>
      <div className="space-y-1 text-sm text-muted-foreground">
        <p>
          Saldo {alerta.stockActual}
          {alerta.unidadMedida ? ` ${alerta.unidadMedida}` : ''} · Existencia mínima {alerta.stockMinimo}
        </p>
        <p>La alerta seguirá en la lista, como atendida, hasta que el saldo supere la existencia mínima.</p>
      </div>

      {/* Sin autoFocus: el diálogo ya lleva el foco aquí y así lo devuelve al botón que lo abrió. */}
      <div className="space-y-2">
        <Label htmlFor="alerta-nota">Nota (opcional)</Label>
        <Textarea
          id="alerta-nota"
          readOnly={isSubmitting}
          aria-invalid={!!errors.nota}
          aria-describedby={errors.nota ? 'alerta-nota-error' : 'alerta-nota-ayuda'}
          {...form.register('nota')}
        />
        <p id="alerta-nota-ayuda" className="text-xs text-muted-foreground">
          Por ejemplo, qué se pidió y a quién.
        </p>
        <ErrorCampo id="alerta-nota-error" mensaje={errors.nota?.message} />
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
          {isSubmitting ? 'Guardando…' : 'Marcar como atendida'}
        </Button>
      </div>
    </form>
  )
}
