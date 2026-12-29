import { useCallback, useState } from 'react'
import { useForm, useWatch, type Path } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { useUnidadesMedida } from '@/features/catalogos/hooks/useUnidadesMedida'
import { TIPO_ARTICULO_LABELS } from '../labels'
import { enfocarPrimerError, mostrarErrorServidor } from '../form-utils'
import { useGruposHeredados } from '../hooks/usePrincipiosActivos'
import {
  EXISTENCIA_MINIMA_AYUDA,
  PRINCIPIO_SIN_AGREGAR,
  articuloInventarioSchema,
  type ArticuloInventarioFormValues,
} from '../inventario-schemas'
import type { TipoInsumo } from '../types'
import { GruposTerapeuticosField } from './GruposTerapeuticosField'
import { SelectorPrincipiosActivos } from './SelectorPrincipiosActivos'

const CAMPOS: ReadonlyArray<Path<ArticuloInventarioFormValues>> = [
  'nombre',
  'tipo',
  'unidadMedidaId',
  'stockMinimo',
  'controlado',
  'concentracion',
  'viaAdministracion',
  'principiosActivosIds',
  'tiposMedicamentoIds',
]

/** Campos que validan y el id de su control, en el orden en que se ven. */
const ORDEN_EN_PANTALLA: ReadonlyArray<[Path<ArticuloInventarioFormValues>, string]> = [
  ['nombre', 'articulo-nombre'],
  ['tipo', 'articulo-tipo'],
  ['principiosActivosIds', 'articulo-principios'],
  ['unidadMedidaId', 'articulo-unidad'],
  ['stockMinimo', 'articulo-existencia-minima'],
]

const VALORES_INICIALES: ArticuloInventarioFormValues = {
  nombre: '',
  tipo: 'MEDICAMENTO',
  unidadMedidaId: 0,
  stockMinimo: 0,
  controlado: false,
  concentracion: '',
  viaAdministracion: '',
  principiosActivosIds: [],
  tiposMedicamentoIds: [],
}

type ArticuloInventarioFormProps = {
  /** Guarda el artículo; si el servidor rechaza, debe lanzar el error para mostrarlo aquí. */
  onSubmit: (values: ArticuloInventarioFormValues) => Promise<void>
  onCancel: () => void
}

/**
 * Alta de un artículo de inventario (RF-05, §3: solo almacén). Los datos propios de un medicamento
 * (principio activo, concentración, vía, controlado y grupos terapéuticos) solo se piden si el artículo
 * es un medicamento; de ellos, solo el principio activo es obligatorio (RF-04, D-13).
 * Un artículo nace con saldo 0; el saldo cambia solo con entradas y salidas.
 */
export function ArticuloInventarioForm({ onSubmit, onCancel }: ArticuloInventarioFormProps) {
  const form = useForm<ArticuloInventarioFormValues>({
    resolver: zodResolver(articuloInventarioSchema),
    defaultValues: VALORES_INICIALES,
    // Lo hace enfocarPrimerError, que también conoce los selectores.
    shouldFocusError: false,
  })
  const { errors, isSubmitting, isSubmitted } = form.formState
  const errorGeneral = errors.root?.alta?.message ?? errors.root?.servidor?.message
  const [altaSinTerminar, setAltaSinTerminar] = useState(false)
  const avisarAltaSinTerminar = useCallback(
    (sinTerminar: boolean) => {
      setAltaSinTerminar(sinTerminar)
      // El aviso pide agregarlo o cancelar: hecho eso, deja de ser cierto.
      if (!sinTerminar) form.clearErrors('root.alta')
    },
    [form],
  )

  const unidades = useUnidadesMedida()
  const unidadOptions: ComboboxOption[] = (unidades.data ?? []).map((u) => ({
    value: String(u.id),
    label: `${u.nombre} (${u.abreviatura})`,
  }))

  const tipo = useWatch({ control: form.control, name: 'tipo' })
  const unidadMedidaId = useWatch({ control: form.control, name: 'unidadMedidaId' })
  const controlado = useWatch({ control: form.control, name: 'controlado' })
  const principiosSeleccionados = useWatch({ control: form.control, name: 'principiosActivosIds' })
  const tiposSeleccionados = useWatch({ control: form.control, name: 'tiposMedicamentoIds' })
  const gruposHeredados = useGruposHeredados(principiosSeleccionados)
  const esMedicamento = tipo === 'MEDICAMENTO'

  async function enviar(values: ArticuloInventarioFormValues) {
    form.clearErrors('root.servidor')
    if (altaSinTerminar) {
      form.setError('root.alta', { message: PRINCIPIO_SIN_AGREGAR })
      return
    }
    try {
      await onSubmit(values)
    } catch (error) {
      mostrarErrorServidor(error, form, CAMPOS)
      enfocarPrimerError(form, ORDEN_EN_PANTALLA)
    }
  }

  return (
    <form
      onSubmit={form.handleSubmit(enviar, () => enfocarPrimerError(form, ORDEN_EN_PANTALLA))}
      className="space-y-4"
      noValidate
    >
      <LeyendaObligatorios />

      <div className="space-y-2">
        <Label htmlFor="articulo-nombre" required>
          Nombre
        </Label>
        <Input
          id="articulo-nombre"
          aria-invalid={!!errors.nombre}
          aria-describedby={errors.nombre ? 'articulo-nombre-error' : undefined}
          {...form.register('nombre')}
          placeholder="Por ejemplo, Paracetamol 500 mg"
        />
        <ErrorCampo id="articulo-nombre-error" mensaje={errors.nombre?.message} />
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
          <SelectTrigger
            id="articulo-tipo"
            className="w-full"
            aria-invalid={!!errors.tipo}
            aria-describedby={errors.tipo ? 'articulo-tipo-error' : undefined}
          >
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
        <ErrorCampo id="articulo-tipo-error" mensaje={errors.tipo?.message} />
      </div>

      {esMedicamento && (
        <SelectorPrincipiosActivos
          id="articulo-principios"
          value={principiosSeleccionados}
          onChange={(ids) =>
            form.setValue('principiosActivosIds', ids, { shouldDirty: true, shouldValidate: isSubmitted })
          }
          error={errors.principiosActivosIds?.message}
          onAltaSinTerminar={avisarAltaSinTerminar}
        />
      )}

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
          searchPlaceholder="Buscar unidad…"
          emptyText="No hay unidades con ese nombre. Créela en Catálogos > Unidades de medida."
          disabled={unidades.data === undefined}
          aria-invalid={!!errors.unidadMedidaId}
          aria-describedby={errors.unidadMedidaId ? 'articulo-unidad-error' : undefined}
        />
        <ErrorCampo id="articulo-unidad-error" mensaje={errors.unidadMedidaId?.message} />
        {unidades.isError && (
          <ErrorCarga
            error={unidades.error}
            contexto="No se pudieron cargar las unidades de medida"
            onReintentar={() => void unidades.refetch()}
            reintentando={unidades.isFetching}
          />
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
          aria-describedby={errors.stockMinimo ? 'articulo-existencia-minima-error' : undefined}
          {...form.register('stockMinimo', { valueAsNumber: true })}
        />
        <p className="text-xs text-muted-foreground">{EXISTENCIA_MINIMA_AYUDA}</p>
        <ErrorCampo id="articulo-existencia-minima-error" mensaje={errors.stockMinimo?.message} />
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

          <GruposTerapeuticosField
            value={tiposSeleccionados}
            onChange={(ids) =>
              form.setValue('tiposMedicamentoIds', ids, { shouldDirty: true, shouldValidate: isSubmitted })
            }
            heredados={gruposHeredados}
            error={errors.tiposMedicamentoIds?.message}
          />
        </>
      )}

      {errorGeneral ? (
        <p role="alert" className="text-sm text-destructive">
          {errorGeneral}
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
