import type { ReactNode } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { useMedicamentos } from '@/features/inventario/hooks/useInventario'
import { SEVERIDADES, SEVERIDAD_LABELS, TIPO_ALERGIA_LABELS } from '../labels'
import type { AlergiaCatalogo, Severidad } from '../types'

export type AlergiaFormValues = {
  alergiaId: number
  severidad: '' | Severidad
  /** Opcional: el medicamento puede no estar en el inventario (contratos §3). */
  medicamentoId: number | null
}

/** Valor del selector cuando no se indica el medicamento. */
const SIN_ESPECIFICAR = '0'

type AlergiaFormProps = {
  form: UseFormReturn<AlergiaFormValues, object, AlergiaFormValues>
  onSubmit: (values: AlergiaFormValues) => Promise<void>
  onCancel: () => void
  isPending: boolean
  /** Catálogo de alergias (GET /alergias); `undefined` mientras no se ha podido cargar. */
  catalogo: AlergiaCatalogo[] | undefined
  /** Aviso de que el catálogo no se pudo cargar; va debajo del selector. */
  errorCatalogo?: ReactNode
  /** Alergias ya registradas al estudiante: no se ofrecen de nuevo. */
  alergiaIdsExcluidas: number[]
  editando: boolean
}

/**
 * Alergia del estudiante elegida del catálogo (RF-01, D4) con su severidad. Si la alergia es a un
 * medicamento, se toma el medicamento vinculado en el catálogo; se puede cambiar o dejar sin especificar.
 */
export function AlergiaForm({
  form,
  onSubmit,
  onCancel,
  isPending,
  catalogo: catalogoCargado,
  errorCatalogo,
  alergiaIdsExcluidas,
  editando,
}: AlergiaFormProps) {
  const catalogo = catalogoCargado ?? []
  const consultaMedicamentos = useMedicamentos()
  const medicamentos = consultaMedicamentos.data ?? []
  const alergiaId = form.watch('alergiaId')
  const severidad = form.watch('severidad')
  const medicamentoId = form.watch('medicamentoId')
  const errors = form.formState.errors
  const validarAlCambiar = { shouldValidate: form.formState.isSubmitted }

  const seleccionada = catalogo.find((a) => a.id === alergiaId)
  // El segundo término conserva el campo a la vista si ya hay un medicamento registrado y el catálogo de
  // alergias no cargó.
  const esDeMedicamento = seleccionada?.tipoAlergia === 'MEDICAMENTO' || medicamentoId !== null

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

  const medicamentoOptions: ComboboxOption[] = [
    { value: SIN_ESPECIFICAR, label: 'Sin especificar' },
    ...medicamentos.map((m) => ({ value: String(m.id), label: m.nombre })),
    // Si no está en la lista (no cargó o se desactivó), se dice que existe: el campo parecería «sin medicamento».
    ...(medicamentoId !== null && !medicamentos.some((m) => m.id === medicamentoId)
      ? [{ value: String(medicamentoId), label: 'Medicamento indicado (nombre no disponible)' }]
      : []),
  ]

  function elegirAlergia(value: string) {
    const id = value === '' ? 0 : Number(value)
    // Volver a elegir la misma no borra el medicamento que ya se había indicado.
    if (id === alergiaId) return
    const entrada = catalogo.find((a) => a.id === id)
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
            searchPlaceholder="Buscar alergia…"
            emptyText="No está en el catálogo. Avise a la persona responsable del dispensario para que se agregue."
            disabled={catalogoCargado === undefined}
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
          {errorCatalogo}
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
            <Label htmlFor="alergia-medicamento">Medicamento (opcional)</Label>
            <Combobox
              id="alergia-medicamento"
              options={medicamentoOptions}
              value={medicamentoId ? String(medicamentoId) : SIN_ESPECIFICAR}
              onChange={(value) => form.setValue('medicamentoId', Number(value) || null, validarAlCambiar)}
              searchPlaceholder="Buscar medicamento…"
              emptyText="No está en la lista. Déjelo sin especificar: la alergia se guarda igual."
              disabled={consultaMedicamentos.data === undefined}
              aria-invalid={Boolean(errors.medicamentoId)}
              aria-describedby={errors.medicamentoId ? 'alergia-medicamento-error' : undefined}
            />
            <p className="text-xs text-muted-foreground">
              {medicamentoId !== null && medicamentoId === seleccionada?.medicamentoId
                ? 'Se tomó del catálogo de alergias; cámbielo solo si el estudiante es alérgico a otro.'
                : 'Elíjalo si está en la lista. Si no está, déjelo sin especificar: la alergia se guarda igual.'}
            </p>
            <ErrorCampo id="alergia-medicamento-error" mensaje={errors.medicamentoId?.message} />
            {consultaMedicamentos.isError && (
              <ErrorCarga
                error={consultaMedicamentos.error}
                contexto={
                  consultaMedicamentos.data
                    ? 'No se pudieron actualizar los medicamentos'
                    : 'No se pudieron cargar los medicamentos'
                }
                onReintentar={() => void consultaMedicamentos.refetch()}
                reintentando={consultaMedicamentos.isFetching}
              />
            )}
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
