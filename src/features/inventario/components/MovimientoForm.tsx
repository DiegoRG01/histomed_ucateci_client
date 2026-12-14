import { useForm, useWatch, type Path } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { useExistenciaArticulo } from '../hooks/useInventario'
import { mostrarErrorServidor } from '../form-utils'
import { movimientoSchema, type MovimientoFormValues } from '../inventario-schemas'
import type { ArticuloInventario } from '../types'

const CAMPOS: ReadonlyArray<Path<MovimientoFormValues>> = ['insumoId', 'tipo', 'cantidad', 'motivo']

type MovimientoFormProps = {
  articulos: ArticuloInventario[]
  /** Artículo y tipo con que se abre el diálogo. */
  valoresIniciales: Pick<MovimientoFormValues, 'insumoId' | 'tipo'>
  /** Registra el movimiento; si el servidor rechaza, debe lanzar el error para mostrarlo aquí. */
  onSubmit: (values: MovimientoFormValues) => Promise<void>
  onCancel: () => void
  /** Avisa del cambio de tipo (el título del diálogo lo refleja). */
  onTipoChange?: (tipo: MovimientoFormValues['tipo']) => void
}

/**
 * Registro de una entrada o una salida (RF-05). Antes de enviar una salida se compara con el saldo
 * del artículo; el backend sigue siendo la autoridad y responde 409 si no alcanza.
 */
export function MovimientoForm({
  articulos,
  valoresIniciales,
  onSubmit,
  onCancel,
  onTipoChange,
}: MovimientoFormProps) {
  const form = useForm<MovimientoFormValues>({
    resolver: zodResolver(movimientoSchema),
    defaultValues: {
      insumoId: valoresIniciales.insumoId,
      tipo: valoresIniciales.tipo,
      // Vacío a propósito: el usuario escribe la cantidad.
      cantidad: undefined as unknown as number,
      motivo: '',
    },
  })
  const { errors, isSubmitting, isSubmitted } = form.formState

  const insumoId = useWatch({ control: form.control, name: 'insumoId' })
  const tipo = useWatch({ control: form.control, name: 'tipo' })
  const { data: existencia } = useExistenciaArticulo(insumoId || null)
  const articulo = articulos.find((a) => a.id === insumoId)

  const articuloOptions: ComboboxOption[] = articulos.map((a) => ({
    value: String(a.id),
    label: a.nombre,
  }))

  async function enviar(values: MovimientoFormValues) {
    form.clearErrors('root.servidor')
    if (values.tipo === 'SALIDA' && existencia && values.cantidad > existencia.stockActual) {
      form.setError('cantidad', {
        message: `La salida (${values.cantidad}) supera el saldo disponible (${existencia.stockActual}). Reduzca la cantidad o registre antes una entrada.`,
      })
      return
    }
    try {
      await onSubmit(values)
    } catch (error) {
      mostrarErrorServidor(error, form, CAMPOS)
    }
  }

  return (
    <form onSubmit={form.handleSubmit(enviar)} className="space-y-4" noValidate>
      <LeyendaObligatorios />

      <div className="space-y-2">
        <Label htmlFor="movimiento-articulo" required>
          Artículo de inventario
        </Label>
        <Combobox
          id="movimiento-articulo"
          options={articuloOptions}
          value={insumoId ? String(insumoId) : ''}
          onChange={(valor) =>
            form.setValue('insumoId', Number(valor), { shouldDirty: true, shouldValidate: isSubmitted })
          }
          placeholder="Seleccione un artículo"
          searchPlaceholder="Buscar artículo..."
          emptyText="No hay artículos con ese nombre. Créelo en Artículos de inventario."
          aria-invalid={!!errors.insumoId}
        />
        {existencia ? (
          <p className="text-xs text-muted-foreground">
            Saldo disponible: {existencia.stockActual} {articulo?.unidadMedida ?? ''}
          </p>
        ) : null}
        {errors.insumoId && <p className="text-sm text-destructive">{errors.insumoId.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="movimiento-tipo" required>
          Tipo
        </Label>
        <Select
          value={tipo}
          onValueChange={(valor) => {
            const nuevo = valor as MovimientoFormValues['tipo']
            form.setValue('tipo', nuevo, { shouldDirty: true, shouldValidate: isSubmitted })
            onTipoChange?.(nuevo)
          }}
        >
          <SelectTrigger id="movimiento-tipo" className="w-full" aria-invalid={!!errors.tipo}>
            <SelectValue placeholder="Seleccione entrada o salida" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ENTRADA">Entrada</SelectItem>
            <SelectItem value="SALIDA">Salida</SelectItem>
          </SelectContent>
        </Select>
        {errors.tipo && <p className="text-sm text-destructive">{errors.tipo.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="movimiento-cantidad" required>
          Cantidad
        </Label>
        <Input
          id="movimiento-cantidad"
          type="number"
          min={1}
          step={1}
          aria-invalid={!!errors.cantidad}
          {...form.register('cantidad', { valueAsNumber: true })}
        />
        {errors.cantidad && <p className="text-sm text-destructive">{errors.cantidad.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="movimiento-motivo" required>
          Motivo
        </Label>
        <Textarea
          id="movimiento-motivo"
          aria-invalid={!!errors.motivo}
          {...form.register('motivo')}
          placeholder={tipo === 'SALIDA' ? 'Por ejemplo, Uso en dispensario' : 'Por ejemplo, Compra'}
        />
        {errors.motivo && <p className="text-sm text-destructive">{errors.motivo.message}</p>}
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
          {isSubmitting ? 'Guardando…' : tipo === 'SALIDA' ? 'Registrar salida' : 'Registrar entrada'}
        </Button>
      </div>
    </form>
  )
}
