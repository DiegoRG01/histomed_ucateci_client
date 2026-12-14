import { useForm, useWatch, type Path } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { useTiposMedicamento } from '@/features/catalogos/hooks/useTiposMedicamento'
import { useUnidadesMedida } from '@/features/catalogos/hooks/useUnidadesMedida'
import { TIPO_ARTICULO_LABELS } from '../labels'
import { mostrarErrorServidor } from '../form-utils'
import {
  EXISTENCIA_MINIMA_AYUDA,
  articuloInventarioSchema,
  type ArticuloInventarioFormValues,
} from '../inventario-schemas'
import type { TipoInsumo } from '../types'

const CAMPOS: ReadonlyArray<Path<ArticuloInventarioFormValues>> = [
  'nombre',
  'tipo',
  'unidadMedidaId',
  'stockMinimo',
  'controlado',
  'concentracion',
  'viaAdministracion',
  'tiposMedicamentoIds',
]

const VALORES_INICIALES: ArticuloInventarioFormValues = {
  nombre: '',
  tipo: 'MEDICAMENTO',
  unidadMedidaId: 0,
  stockMinimo: 0,
  controlado: false,
  concentracion: '',
  viaAdministracion: '',
  tiposMedicamentoIds: [],
}

type ArticuloInventarioFormProps = {
  /** Guarda el artículo; si el servidor rechaza, debe lanzar el error para mostrarlo aquí. */
  onSubmit: (values: ArticuloInventarioFormValues) => Promise<void>
  onCancel: () => void
}

/**
 * Alta de un artículo de inventario (RF-05, §3: solo almacén). Los datos propios de un medicamento
 * (concentración, vía, controlado y tipos) solo se piden si el artículo es un medicamento.
 * Un artículo nace con saldo 0; el saldo cambia solo con entradas y salidas.
 */
export function ArticuloInventarioForm({ onSubmit, onCancel }: ArticuloInventarioFormProps) {
  const form = useForm<ArticuloInventarioFormValues>({
    resolver: zodResolver(articuloInventarioSchema),
    defaultValues: VALORES_INICIALES,
  })
  const { errors, isSubmitting, isSubmitted } = form.formState

  const { data: tiposData } = useTiposMedicamento()
  const tiposMedicamento = tiposData ?? []
  const { data: unidadesData } = useUnidadesMedida()
  const unidadOptions: ComboboxOption[] = (unidadesData ?? []).map((u) => ({
    value: String(u.id),
    label: `${u.nombre} (${u.abreviatura})`,
  }))

  const tipo = useWatch({ control: form.control, name: 'tipo' })
  const unidadMedidaId = useWatch({ control: form.control, name: 'unidadMedidaId' })
  const controlado = useWatch({ control: form.control, name: 'controlado' })
  const tiposSeleccionados = useWatch({ control: form.control, name: 'tiposMedicamentoIds' })
  const esMedicamento = tipo === 'MEDICAMENTO'

  async function enviar(values: ArticuloInventarioFormValues) {
    form.clearErrors('root.servidor')
    try {
      await onSubmit(values)
    } catch (error) {
      mostrarErrorServidor(error, form, CAMPOS)
    }
  }

  function alternarTipoMedicamento(id: number, marcado: boolean) {
    const actuales = form.getValues('tiposMedicamentoIds')
    form.setValue(
      'tiposMedicamentoIds',
      marcado ? [...actuales, id] : actuales.filter((t) => t !== id),
      { shouldDirty: true },
    )
  }

  return (
    <form onSubmit={form.handleSubmit(enviar)} className="space-y-4" noValidate>
      <LeyendaObligatorios />

      <div className="space-y-2">
        <Label htmlFor="articulo-nombre" required>
          Nombre
        </Label>
        <Input
          id="articulo-nombre"
          aria-invalid={!!errors.nombre}
          {...form.register('nombre')}
          placeholder="Por ejemplo, Paracetamol 500 mg"
        />
        {errors.nombre && <p className="text-sm text-destructive">{errors.nombre.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="articulo-tipo" required>
          Tipo de artículo
        </Label>
        <Select
          value={tipo}
          onValueChange={(valor) =>
            form.setValue('tipo', valor as TipoInsumo, { shouldDirty: true, shouldValidate: isSubmitted })
          }
        >
          <SelectTrigger id="articulo-tipo" className="w-full" aria-invalid={!!errors.tipo}>
            <SelectValue placeholder="Seleccione el tipo" />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(TIPO_ARTICULO_LABELS) as TipoInsumo[]).map((t) => (
              <SelectItem key={t} value={t}>
                {TIPO_ARTICULO_LABELS[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.tipo && <p className="text-sm text-destructive">{errors.tipo.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="articulo-unidad" required>
          Unidad de medida
        </Label>
        <Combobox
          id="articulo-unidad"
          options={unidadOptions}
          value={unidadMedidaId ? String(unidadMedidaId) : ''}
          onChange={(valor) =>
            form.setValue('unidadMedidaId', Number(valor), {
              shouldDirty: true,
              shouldValidate: isSubmitted,
            })
          }
          placeholder="Seleccione una unidad"
          searchPlaceholder="Buscar unidad..."
          emptyText="No hay unidades con ese nombre. Créela en Catálogos > Unidades de medida."
          aria-invalid={!!errors.unidadMedidaId}
        />
        {errors.unidadMedidaId && (
          <p className="text-sm text-destructive">{errors.unidadMedidaId.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="articulo-existencia-minima" required>
          Existencia mínima
        </Label>
        <Input
          id="articulo-existencia-minima"
          type="number"
          min={0}
          step={1}
          aria-invalid={!!errors.stockMinimo}
          {...form.register('stockMinimo', { valueAsNumber: true })}
        />
        <p className="text-xs text-muted-foreground">{EXISTENCIA_MINIMA_AYUDA}</p>
        {errors.stockMinimo && (
          <p className="text-sm text-destructive">{errors.stockMinimo.message}</p>
        )}
      </div>

      {esMedicamento && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="articulo-concentracion">Concentración (opcional)</Label>
              <Input
                id="articulo-concentracion"
                {...form.register('concentracion')}
                placeholder="Por ejemplo, 500 mg"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="articulo-via">Vía de administración (opcional)</Label>
              <Input
                id="articulo-via"
                {...form.register('viaAdministracion')}
                placeholder="Por ejemplo, oral"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="articulo-controlado"
              checked={controlado}
              onCheckedChange={(marcado) =>
                form.setValue('controlado', marcado === true, { shouldDirty: true })
              }
            />
            <Label htmlFor="articulo-controlado" className="cursor-pointer">
              Medicamento controlado
            </Label>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Tipos de medicamento (opcional)</legend>
            {tiposMedicamento.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No hay tipos de medicamento registrados. Puede crearlos en Catálogos &gt; Tipos de
                medicamento.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {tiposMedicamento.map((t) => (
                  <label key={t.id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={tiposSeleccionados.includes(t.id)}
                      onCheckedChange={(marcado) => alternarTipoMedicamento(t.id, marcado === true)}
                    />
                    {t.nombre}
                  </label>
                ))}
              </div>
            )}
            {errors.tiposMedicamentoIds && (
              <p className="text-sm text-destructive">{errors.tiposMedicamentoIds.message}</p>
            )}
          </fieldset>
        </>
      )}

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
          {isSubmitting ? 'Guardando…' : 'Crear artículo'}
        </Button>
      </div>
    </form>
  )
}
