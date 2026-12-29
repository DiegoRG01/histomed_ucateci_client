import type { ReactNode } from 'react'
import { useForm, useWatch, type Path } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { esResultadoIncierto } from '@/lib/resultado-incierto'
import { useExistenciaArticulo } from '../hooks/useInventario'
import { mostrarErrorServidor } from '../form-utils'
import { movimientoSchema, type MovimientoFormValues } from '../inventario-schemas'
import type { ArticuloInventario } from '../types'

const CAMPOS: ReadonlyArray<Path<MovimientoFormValues>> = ['insumoId', 'tipo', 'cantidad', 'motivo']

type MovimientoFormProps = {
  /** Artículos de inventario (GET /insumos); `undefined` mientras no se han podido cargar. */
  articulos: ArticuloInventario[] | undefined
  /** Aviso de que los artículos no se pudieron cargar; va debajo del selector. */
  errorArticulos?: ReactNode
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
  errorArticulos,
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
  const saldo = useExistenciaArticulo(insumoId || null)
  const existencia = saldo.data
  const articulo = articulos?.find((a) => a.id === insumoId)

  const articuloOptions: ComboboxOption[] = (articulos ?? []).map((a) => ({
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
      if (esResultadoIncierto(error)) {
        // Repetirlo a ciegas duplicaría el movimiento y descuadraría el saldo (criterio 2).
        form.setError('root.servidor', {
          message: `No se pudo saber si la ${values.tipo === 'SALIDA' ? 'salida' : 'entrada'} se guardó. Cierre este formulario y compruebe en la tabla del artículo si aparece antes de registrarla otra vez.`,
        })
        return
      }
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
          // Sin la lista, el saldo dice qué artículo es el que ya venía elegido.
          placeholder={existencia?.nombre ?? 'Seleccione un artículo'}
          searchPlaceholder="Buscar artículo…"
          emptyText="No hay artículos con ese nombre. Créelo en Artículos de inventario."
          disabled={articulos === undefined}
          aria-invalid={!!errors.insumoId}
          aria-describedby={errors.insumoId ? 'movimiento-articulo-error' : undefined}
        />
        {existencia ? (
          <p className="text-xs text-muted-foreground">
            Saldo disponible: {existencia.stockActual} {articulo?.unidadMedida ?? ''}
          </p>
        ) : null}
        <ErrorCampo id="movimiento-articulo-error" mensaje={errors.insumoId?.message} />
        {errorArticulos}
        {/* Solo avisa: el servidor valida el saldo al guardar. */}
        {saldo.isError && (
          <ErrorCarga
            error={saldo.error}
            contexto="No se pudo consultar el saldo disponible"
            onReintentar={() => void saldo.refetch()}
            reintentando={saldo.isFetching}
          />
        )}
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
          <SelectTrigger
            id="movimiento-tipo"
            className="w-full"
            aria-invalid={!!errors.tipo}
            aria-describedby={errors.tipo ? 'movimiento-tipo-error' : undefined}
          >
            <SelectValue placeholder="Seleccione entrada o salida" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ENTRADA">Entrada</SelectItem>
            <SelectItem value="SALIDA">Salida</SelectItem>
          </SelectContent>
        </Select>
        <ErrorCampo id="movimiento-tipo-error" mensaje={errors.tipo?.message} />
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
          aria-describedby={errors.cantidad ? 'movimiento-cantidad-error' : undefined}
          {...form.register('cantidad', { valueAsNumber: true })}
        />
        <ErrorCampo id="movimiento-cantidad-error" mensaje={errors.cantidad?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="movimiento-motivo" required>
          Motivo
        </Label>
        <Textarea
          id="movimiento-motivo"
          aria-invalid={!!errors.motivo}
          aria-describedby={errors.motivo ? 'movimiento-motivo-error' : undefined}
          {...form.register('motivo')}
          placeholder={tipo === 'SALIDA' ? 'Por ejemplo, Uso en dispensario' : 'Por ejemplo, Compra'}
        />
        <ErrorCampo id="movimiento-motivo-error" mensaje={errors.motivo?.message} />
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
