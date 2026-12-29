import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { mostrarErrorServidor } from '../form-utils'
import {
  EXISTENCIA_MINIMA_AYUDA,
  existenciaMinimaSchema,
  type ExistenciaMinimaFormValues,
} from '../inventario-schemas'
import type { ArticuloInventario } from '../types'

type ExistenciaMinimaFormProps = {
  articulo: ArticuloInventario
  /** Guarda el valor; si el servidor rechaza, debe lanzar el error para mostrarlo aquí. */
  onSubmit: (values: ExistenciaMinimaFormValues) => Promise<void>
  onCancel: () => void
}

/**
 * Cambia la existencia mínima de un artículo (RF-05: configurable por almacén). Es lo único
 * editable de un artículo: el saldo solo cambia con entradas y salidas.
 */
export function ExistenciaMinimaForm({ articulo, onSubmit, onCancel }: ExistenciaMinimaFormProps) {
  const form = useForm<ExistenciaMinimaFormValues>({
    resolver: zodResolver(existenciaMinimaSchema),
    defaultValues: { stockMinimo: articulo.stockMinimo },
  })
  const { errors, isSubmitting } = form.formState

  async function enviar(values: ExistenciaMinimaFormValues) {
    form.clearErrors('root.servidor')
    try {
      await onSubmit(values)
    } catch (error) {
      mostrarErrorServidor(error, form, ['stockMinimo'])
    }
  }

  return (
    <form onSubmit={form.handleSubmit(enviar)} className="space-y-4" noValidate>
      <LeyendaObligatorios />

      <p className="text-sm text-muted-foreground">
        Saldo actual: {articulo.stockActual} {articulo.unidadMedida}
      </p>

      <div className="space-y-2">
        <Label htmlFor="existencia-minima" required>
          Existencia mínima
        </Label>
        <Input
          id="existencia-minima"
          type="number"
          min={0}
          step={1}
          autoFocus
          aria-invalid={!!errors.stockMinimo}
          aria-describedby={errors.stockMinimo ? 'existencia-minima-error' : undefined}
          {...form.register('stockMinimo', { valueAsNumber: true })}
        />
        <p className="text-xs text-muted-foreground">{EXISTENCIA_MINIMA_AYUDA}</p>
        <ErrorCampo id="existencia-minima-error" mensaje={errors.stockMinimo?.message} />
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
          {isSubmitting ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </div>
    </form>
  )
}
