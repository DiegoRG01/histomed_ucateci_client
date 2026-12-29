import type { ReactNode } from 'react'
import type { UseFormReturn } from 'react-hook-form'

import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import type { CondicionPreexistenteCatalogo } from '../types'

export type CondicionPreexistenteFormValues = {
  condicionId: number
}

type CondicionPreexistenteFormProps = {
  form: UseFormReturn<CondicionPreexistenteFormValues, object, CondicionPreexistenteFormValues>
  onSubmit: (values: CondicionPreexistenteFormValues) => Promise<void>
  onCancel: () => void
  isPending: boolean
  /** Catálogo de condiciones; `undefined` mientras no se ha podido cargar. */
  catalogo: CondicionPreexistenteCatalogo[] | undefined
  /** Aviso de que el catálogo no se pudo cargar; va debajo del selector. */
  errorCatalogo?: ReactNode
  /** Condiciones ya registradas al estudiante: no se ofrecen de nuevo. */
  condicionIdsExcluidas: number[]
  editando: boolean
}

/** Condición preexistente elegida del catálogo unificado (D-12, RF-01). */
export function CondicionPreexistenteForm({
  form,
  onSubmit,
  onCancel,
  isPending,
  catalogo: catalogoCargado,
  errorCatalogo,
  condicionIdsExcluidas,
  editando,
}: CondicionPreexistenteFormProps) {
  const catalogo = catalogoCargado ?? []
  const condicionId = form.watch('condicionId')
  const error = form.formState.errors.condicionId?.message
  const seleccionada = catalogo.find((c) => c.id === condicionId)

  const options: ComboboxOption[] = catalogo
    .filter((c) => c.id === condicionId || (c.activo !== false && !condicionIdsExcluidas.includes(c.id)))
    .map((c) => ({
      value: String(c.id),
      label: c.nombre,
      keywords: c.descripcion ? [c.descripcion] : undefined,
    }))

  return (
    <form onSubmit={form.handleSubmit((v) => onSubmit(v))} className="space-y-4" noValidate>
      <LeyendaObligatorios />
      <div className="space-y-2 sm:max-w-md">
        <Label htmlFor="condicion-catalogo" required>
          Condición preexistente
        </Label>
        <Combobox
          id="condicion-catalogo"
          options={options}
          value={condicionId ? String(condicionId) : ''}
          onChange={(value) =>
            form.setValue('condicionId', value === '' ? 0 : Number(value), {
              shouldValidate: form.formState.isSubmitted,
            })
          }
          placeholder="Seleccione la condición"
          searchPlaceholder="Buscar condición…"
          emptyText="No está en el catálogo. Avise a la persona responsable del dispensario para que se agregue."
          disabled={catalogoCargado === undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'condicion-catalogo-error' : undefined}
        />
        {seleccionada?.descripcion && (
          <p className="text-xs text-muted-foreground">{seleccionada.descripcion}</p>
        )}
        {seleccionada?.impideDonacionSangre && (
          <p className="text-xs text-muted-foreground">Esta condición impide donar sangre.</p>
        )}
        <ErrorCampo id="condicion-catalogo-error" mensaje={error} />
        {errorCatalogo}
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          {editando ? 'Cancelar edición' : 'Limpiar'}
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Guardando…' : editando ? 'Guardar cambios' : 'Agregar condición'}
        </Button>
      </div>
    </form>
  )
}
