import { useForm, useWatch, type Path } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { enfocarPrimerError, mostrarErrorServidor } from '@/features/inventario/form-utils'
import { useMedicamentos } from '@/features/inventario/hooks/useInventario'
import { administracionSchema, type AdministracionFormValues } from '../administracion-schemas'
import { AvisoEnvio } from './AvisoEnvio'

const CAMPOS: ReadonlyArray<Path<AdministracionFormValues>> = ['medicamentoId', 'dosis', 'cantidad']

const ORDEN_EN_PANTALLA: ReadonlyArray<[Path<AdministracionFormValues>, string]> = [
  ['medicamentoId', 'administrar-medicamento'],
  ['dosis', 'administrar-dosis'],
  ['cantidad', 'administrar-cantidad'],
]

type AdministracionFormProps = {
  /** Administra el medicamento; si el servidor lo rechaza, debe lanzar el error para mostrarlo aquí. */
  onSubmit: (values: AdministracionFormValues) => Promise<void>
  onCancel: () => void
  /**
   * Se espera la respuesta del servidor. Los campos no se cambian: si llega una alerta, se confirma lo que se envió.
   * No es `isSubmitting`, que incluye la validación: un campo desactivado no puede recibir el foco si tiene un error.
   */
  guardando: boolean
  /** Cómo terminó el envío anterior: con una alerta sin confirmar o sin saber si se administró. */
  aviso: string | null
}

/**
 * Administración de un medicamento (RF-04). No oculta ningún medicamento ni evalúa reglas: si está contraindicado, lo
 * dice el servidor con una alerta. Tampoco muestra saldos: enfermería no los ve (§3).
 */
export function AdministracionForm({ onSubmit, onCancel, guardando, aviso }: AdministracionFormProps) {
  const medicamentos = useMedicamentos()
  const form = useForm<AdministracionFormValues>({
    resolver: zodResolver(administracionSchema),
    defaultValues: {
      medicamentoId: 0,
      dosis: '',
      // Vacío a propósito: enfermería escribe la cantidad.
      cantidad: undefined as unknown as number,
    },
    shouldFocusError: false,
  })
  const { errors, isSubmitting, isSubmitted } = form.formState

  const medicamentoId = useWatch({ control: form.control, name: 'medicamentoId' })
  const disponibles = (medicamentos.data ?? []).filter((m) => m.activo !== false)
  const medicamento = disponibles.find((m) => m.id === medicamentoId)
  const sinClasificar = medicamento !== undefined && !medicamento.clasificado
  const descripcion = [
    errors.medicamentoId && 'administrar-medicamento-error',
    sinClasificar && 'administrar-medicamento-sin-clasificar',
  ]
    .filter(Boolean)
    .join(' ')
  const detalle = [
    medicamento?.concentracion && `Concentración: ${medicamento.concentracion}`,
    medicamento?.viaAdministracion && `Vía: ${medicamento.viaAdministracion}`,
  ]
    .filter(Boolean)
    .join(' · ')

  const opciones: ComboboxOption[] = disponibles.map((m) => ({
    value: String(m.id),
    label: m.nombre,
    keywords: [...m.tiposMedicamento, ...m.principiosActivos.map((p) => p.nombre)],
  }))

  async function enviar(values: AdministracionFormValues) {
    form.clearErrors('root.servidor')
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
      className="min-w-0 space-y-4"
      noValidate
    >
      <LeyendaObligatorios />

      <div className="space-y-2">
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
        {(medicamentos.data || medicamentos.isPending) && (
          <>
            <Label htmlFor="administrar-medicamento" required>
              Medicamento
            </Label>
            <Combobox
              id="administrar-medicamento"
              options={opciones}
              value={medicamentoId ? String(medicamentoId) : ''}
              onChange={(valor) =>
                form.setValue('medicamentoId', Number(valor), { shouldDirty: true, shouldValidate: isSubmitted })
              }
              placeholder={medicamentos.isPending ? 'Cargando medicamentos…' : 'Seleccione un medicamento'}
              searchPlaceholder="Buscar medicamento…"
              emptyText={
                medicamentos.isPending
                  ? 'Cargando medicamentos…'
                  : 'No hay medicamentos con ese nombre. Si falta, pida a almacén que lo registre.'
              }
              // Mientras cargan sigue activo: desactivado, el foco inicial caería en «Dosis» y se escribiría ahí el nombre.
              disabled={(medicamentos.data !== undefined && disponibles.length === 0) || guardando}
              aria-invalid={!!errors.medicamentoId}
              aria-describedby={descripcion || undefined}
            />
            {medicamentos.data && disponibles.length === 0 && (
              <p className="text-sm text-muted-foreground">Almacén todavía no ha registrado medicamentos.</p>
            )}
            {detalle && <p className="text-xs text-muted-foreground">{detalle}</p>}
          </>
        )}
        <ErrorCampo id="administrar-medicamento-error" mensaje={errors.medicamentoId?.message} />
        {/* Solo se adelanta: la alerta la da el servidor y se confirma igual que las demás (D-13). */}
        {sinClasificar && (
          <p
            id="administrar-medicamento-sin-clasificar"
            className="rounded-md border border-warning bg-warning/10 p-4 text-sm"
          >
            Este medicamento no tiene principio activo registrado y el sistema no puede comprobar si está
            contraindicado. Al administrarlo deberá confirmarlo y escribir el motivo. Pida a almacén que lo clasifique.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="administrar-dosis" required>
          Dosis
        </Label>
        <Input
          id="administrar-dosis"
          autoComplete="off"
          placeholder="Por ejemplo, 500 mg"
          // Con `disabled` perdería el foco.
          readOnly={guardando}
          aria-invalid={!!errors.dosis}
          aria-describedby={errors.dosis ? 'administrar-dosis-error' : undefined}
          {...form.register('dosis')}
        />
        <ErrorCampo id="administrar-dosis-error" mensaje={errors.dosis?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="administrar-cantidad" required>
          {medicamento ? `Cantidad (${medicamento.unidadMedida})` : 'Cantidad'}
        </Label>
        <Input
          id="administrar-cantidad"
          type="number"
          min={1}
          step={1}
          readOnly={guardando}
          aria-invalid={!!errors.cantidad}
          aria-describedby={errors.cantidad ? 'administrar-cantidad-error' : undefined}
          {...form.register('cantidad', { valueAsNumber: true })}
        />
        <ErrorCampo id="administrar-cantidad-error" mensaje={errors.cantidad?.message} />
      </div>

      {aviso && <AvisoEnvio texto={aviso} />}
      {errors.root?.servidor?.message ? (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.servidor.message}
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        {/* Mientras se guarda no se cierra: la respuesta puede ser una alerta y hay que mostrarla. */}
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          // detail > 1: segundo clic de un doble clic, que repetiría un envío que quizá se guardó.
          onClick={(evento) => {
            if (evento.detail > 1) evento.preventDefault()
          }}
        >
          {isSubmitting ? 'Guardando…' : 'Administrar'}
        </Button>
      </div>
    </form>
  )
}
