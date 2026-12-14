import type { UseFormReturn } from 'react-hook-form'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { useMedicamentos } from '@/features/inventario/hooks/useInventario'
import { SEVERIDADES, SEVERIDAD_LABELS, TIPO_ALERGIA_LABELS } from '../labels'
import type { AlergiaCatalogo, Severidad } from '../types'

export type AlergiaFormValues = {
  alergiaId: number
  severidad: '' | Severidad
  medicamentoId: number | null
  /** La alergia elegida es a un medicamento: el backend exige el medicamento. */
  requiereMedicamento: boolean
}

type AlergiaFormProps = {
  form: UseFormReturn<AlergiaFormValues, object, AlergiaFormValues>
  onSubmit: (values: AlergiaFormValues) => Promise<void>
  onCancel: () => void
  isPending: boolean
  /** Catálogo de alergias (GET /alergias). */
  catalogo: AlergiaCatalogo[]
  /** Alergias ya registradas al estudiante: no se ofrecen de nuevo. */
  alergiaIdsExcluidas: number[]
  editando: boolean
}

/**
 * Alergia del estudiante elegida del catálogo (RF-01, D4) con su severidad. Si la alergia es a un
 * medicamento, se toma el medicamento vinculado en el catálogo y se puede cambiar.
 */
export function AlergiaForm({
  form,
  onSubmit,
  onCancel,
  isPending,
  catalogo,
  alergiaIdsExcluidas,
  editando,
}: AlergiaFormProps) {
  const { data: medicamentosData } = useMedicamentos()
  const medicamentos = medicamentosData ?? []
  const alergiaId = form.watch('alergiaId')
  const severidad = form.watch('severidad')
  const medicamentoId = form.watch('medicamentoId')
  const errors = form.formState.errors
  const validarAlCambiar = { shouldValidate: form.formState.isSubmitted }

  const seleccionada = catalogo.find((a) => a.id === alergiaId)
  const esDeMedicamento = form.watch('requiereMedicamento')

  const alergiaOptions: ComboboxOption[] = catalogo
    .filter((a) => a.id === alergiaId || (a.activo !== false && !alergiaIdsExcluidas.includes(a.id)))
    .map((a) => ({
      value: String(a.id),
      label: a.nombre,
      keywords: [TIPO_ALERGIA_LABELS[a.tipoAlergia] ?? a.tipoAlergia],
    }))

  const severidadOptions: ComboboxOption[] = SEVERIDADES.map((s) => ({
    value: s,
    label: SEVERIDAD_LABELS[s],
  }))

  const medicamentoOptions: ComboboxOption[] = medicamentos.map((medicamento) => ({
    value: String(medicamento.id),
    label: medicamento.nombre,
  }))

  function elegirAlergia(value: string) {
    const id = value === '' ? 0 : Number(value)
    const entrada = catalogo.find((a) => a.id === id)
    form.setValue('requiereMedicamento', entrada?.tipoAlergia === 'MEDICAMENTO')
    form.setValue('alergiaId', id, validarAlCambiar)
    form.setValue(
      'medicamentoId',
      entrada?.tipoAlergia === 'MEDICAMENTO' ? (entrada.medicamentoId ?? null) : null,
      validarAlCambiar,
    )
  }

  return (
    <form onSubmit={form.handleSubmit((v) => onSubmit(v))} className="space-y-4" noValidate>
      <LeyendaObligatorios />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="alergia-catalogo" required>
            Alergia
          </Label>
          <Combobox
            id="alergia-catalogo"
            options={alergiaOptions}
            value={alergiaId ? String(alergiaId) : ''}
            onChange={elegirAlergia}
            placeholder="Seleccione la alergia"
            searchPlaceholder="Buscar alergia..."
            emptyText="No está en el catálogo; pida que la agreguen."
            aria-invalid={Boolean(errors.alergiaId)}
            aria-describedby={errors.alergiaId ? 'alergia-catalogo-error' : undefined}
          />
          {seleccionada && (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              Tipo:
              <Badge variant="outline">
                {TIPO_ALERGIA_LABELS[seleccionada.tipoAlergia] ?? seleccionada.tipoAlergia}
              </Badge>
            </p>
          )}
          <ErrorCampo id="alergia-catalogo-error" mensaje={errors.alergiaId?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="alergia-severidad" required>
            Severidad
          </Label>
          <Combobox
            id="alergia-severidad"
            options={severidadOptions}
            value={severidad}
            onChange={(value) => form.setValue('severidad', value as Severidad, validarAlCambiar)}
            placeholder="Seleccione la severidad"
            aria-invalid={Boolean(errors.severidad)}
            aria-describedby={errors.severidad ? 'alergia-severidad-error' : undefined}
          />
          <ErrorCampo id="alergia-severidad-error" mensaje={errors.severidad?.message} />
        </div>

        {esDeMedicamento && (
          <div className="space-y-2">
            <Label htmlFor="alergia-medicamento" required>
              Medicamento
            </Label>
            <Combobox
              id="alergia-medicamento"
              options={medicamentoOptions}
              value={medicamentoId ? String(medicamentoId) : ''}
              onChange={(value) =>
                form.setValue('medicamentoId', value === '' ? null : Number(value), validarAlCambiar)
              }
              placeholder="Seleccione el medicamento"
              searchPlaceholder="Buscar medicamento..."
              aria-invalid={Boolean(errors.medicamentoId)}
              aria-describedby={errors.medicamentoId ? 'alergia-medicamento-error' : undefined}
            />
            <p className="text-xs text-muted-foreground">
              {seleccionada?.medicamentoId
                ? 'Se tomó del catálogo de alergias; cámbielo solo si el estudiante es alérgico a otro.'
                : 'Indique a qué medicamento es alérgico el estudiante.'}
            </p>
            <ErrorCampo id="alergia-medicamento-error" mensaje={errors.medicamentoId?.message} />
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          {editando ? 'Cancelar edición' : 'Limpiar'}
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Guardando…' : editando ? 'Guardar cambios' : 'Agregar alergia'}
        </Button>
      </div>
    </form>
  )
}
