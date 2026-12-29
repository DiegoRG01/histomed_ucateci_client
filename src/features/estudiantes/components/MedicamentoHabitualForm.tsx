import type { UseFormReturn } from 'react-hook-form'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { useMedicamentos } from '@/features/inventario/hooks/useInventario'

export type MedicamentoHabitualFormValues = {
  medicamentoId: number
  dosis: string
  frecuencia: string
}

type MedicamentoHabitualFormProps = {
  form: UseFormReturn<MedicamentoHabitualFormValues, object, MedicamentoHabitualFormValues>
  onSubmit: (values: MedicamentoHabitualFormValues) => Promise<void>
  onCancel: () => void
  isPending: boolean
  editando: boolean
}

export function MedicamentoHabitualForm({
  form,
  onSubmit,
  onCancel,
  isPending,
  editando,
}: MedicamentoHabitualFormProps) {
  const medicamentos = useMedicamentos()
  const medicamentoId = form.watch('medicamentoId')
  const errors = form.formState.errors
  const validarAlCambiar = { shouldValidate: form.formState.isSubmitted }
  const medicamentoOptions: ComboboxOption[] = (medicamentos.data ?? []).map((medicamento) => ({
    value: String(medicamento.id),
    label: medicamento.nombre,
  }))

  return (
    <form
      onSubmit={form.handleSubmit((v) => onSubmit(v as MedicamentoHabitualFormValues))}
      className="space-y-4"
      noValidate
    >
      <LeyendaObligatorios />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="medicamento-habitual-medicamento" required>
            Medicamento
          </Label>
          <Combobox
            id="medicamento-habitual-medicamento"
            options={medicamentoOptions}
            value={medicamentoId ? String(medicamentoId) : ''}
            onChange={(value) => form.setValue('medicamentoId', Number(value), validarAlCambiar)}
            placeholder="Seleccione el medicamento"
            searchPlaceholder="Buscar medicamento…"
            emptyText="No hay medicamentos con ese nombre."
            disabled={medicamentos.data === undefined}
            aria-invalid={Boolean(errors.medicamentoId)}
            aria-describedby={
              errors.medicamentoId ? 'medicamento-habitual-medicamento-error' : undefined
            }
          />
          <ErrorCampo
            id="medicamento-habitual-medicamento-error"
            mensaje={errors.medicamentoId?.message}
          />
          {medicamentos.isError && (
            <ErrorCarga
              error={medicamentos.error}
              contexto={
                medicamentos.data
                  ? 'No se pudieron actualizar los medicamentos'
                  : 'No se pudieron cargar los medicamentos'
              }
              onReintentar={() => void medicamentos.refetch()}
              reintentando={medicamentos.isFetching}
            />
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="medicamento-habitual-dosis">Dosis (opcional)</Label>
          <Input
            id="medicamento-habitual-dosis"
            {...form.register('dosis')}
            placeholder="Por ejemplo, 500 mg"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="medicamento-habitual-frecuencia">Frecuencia (opcional)</Label>
          <Input
            id="medicamento-habitual-frecuencia"
            {...form.register('frecuencia')}
            placeholder="Por ejemplo, cada 8 horas"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          {editando ? 'Cancelar edición' : 'Limpiar'}
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Guardando…' : editando ? 'Guardar cambios' : 'Agregar medicamento'}
        </Button>
      </div>
    </form>
  )
}
