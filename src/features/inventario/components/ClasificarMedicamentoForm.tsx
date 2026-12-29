import { useCallback, useEffect, useState } from 'react'
import { useForm, useWatch, type Path } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/button'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { useTiposMedicamento } from '@/features/catalogos/hooks/useTiposMedicamento'
import { getErrorMessage } from '@/lib/form-errors'
import { enfocarPrimerError, mostrarErrorServidor } from '../form-utils'
import { useGruposHeredados } from '../hooks/usePrincipiosActivos'
import {
  PRINCIPIO_SIN_AGREGAR,
  clasificacionSchema,
  type ClasificacionFormValues,
} from '../inventario-schemas'
import type { ClasificacionMedicamentoRequest, Medicamento } from '../types'
import { GruposTerapeuticosField } from './GruposTerapeuticosField'
import { SelectorPrincipiosActivos } from './SelectorPrincipiosActivos'

const CAMPOS: ReadonlyArray<Path<ClasificacionFormValues>> = ['principiosActivosIds', 'tiposMedicamentoIds']

const ORDEN_EN_PANTALLA: ReadonlyArray<[Path<ClasificacionFormValues>, string]> = [
  ['principiosActivosIds', 'clasificar-principios'],
]

type ClasificarMedicamentoFormProps = {
  /** Lectura hecha al abrir, o una más nueva si llega después. */
  medicamento: Medicamento
  /** Vuelve a leer el medicamento. */
  onReleer: () => void
  releyendo: boolean
  /** Por qué falló la última vez que se volvió a leer; `null` si no falló. */
  errorAlReleer: unknown
  /** Guarda la clasificación; si el servidor rechaza, debe lanzar el error para mostrarlo aquí. */
  onSubmit: (body: ClasificacionMedicamentoRequest) => Promise<void>
  onCancel: () => void
}

function mismosIds(a: readonly unknown[], b: readonly unknown[]) {
  return a.length === b.length && a.every((id) => b.includes(id))
}

/**
 * Principios activos y grupos terapéuticos de un medicamento que ya existe (RF-04, D-13; solo almacén).
 * Los grupos se envían solo si la persona los cambió: así, si no cargan, el medicamento no los pierde.
 */
export function ClasificarMedicamentoForm({
  medicamento,
  onReleer,
  releyendo,
  errorAlReleer,
  onSubmit,
  onCancel,
}: ClasificarMedicamentoFormProps) {
  const grupos = useTiposMedicamento()
  const form = useForm<ClasificacionFormValues>({
    resolver: zodResolver(clasificacionSchema),
    defaultValues: {
      principiosActivosIds: medicamento.principiosActivos.map((p) => p.id),
      tiposMedicamentoIds: null,
    },
    shouldFocusError: false,
  })
  const { errors, isSubmitting, isSubmitted, defaultValues } = form.formState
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

  const principiosSeleccionados = useWatch({ control: form.control, name: 'principiosActivosIds' })
  const gruposHeredados = useGruposHeredados(principiosSeleccionados)

  const partida = defaultValues?.principiosActivosIds ?? []
  const actuales = medicamento.principiosActivos.map((p) => p.id)
  const cambiaronFuera = !mismosIds(partida, actuales)
  const sinTocar = mismosIds(principiosSeleccionados, partida)
  useEffect(() => {
    // Llegó una lectura más nueva con otros principios activos: si no se han tocado, se parte de esos.
    if (cambiaronFuera && sinTocar) {
      form.reset({ ...form.getValues(), principiosActivosIds: medicamento.principiosActivos.map((p) => p.id) })
    }
  }, [cambiaronFuera, sinTocar, medicamento, form])

  // La API devuelve los grupos del medicamento por nombre, que es único en el catálogo.
  const gruposActuales = (grupos.data ?? [])
    .filter((g) => medicamento.tiposMedicamento.includes(g.nombre))
    .map((g) => g.id)
  const gruposElegidos = useWatch({ control: form.control, name: 'tiposMedicamentoIds' })
  // Un nombre que no está en la lista (lo cambiaron entre las dos lecturas) saldría sin marcar y, al tocar otra
  // casilla, se enviaría la lista sin él: el medicamento perdería ese grupo y sus alertas.
  const gruposSinCasar =
    gruposElegidos === null && grupos.data
      ? medicamento.tiposMedicamento.filter((nombre) => !grupos.data.some((g) => g.nombre === nombre))
      : []

  async function enviar({ principiosActivosIds, tiposMedicamentoIds }: ClasificacionFormValues) {
    form.clearErrors('root.servidor')
    if (altaSinTerminar) {
      form.setError('root.alta', { message: PRINCIPIO_SIN_AGREGAR })
      return
    }
    try {
      await onSubmit({ principiosActivosIds, ...(tiposMedicamentoIds !== null ? { tiposMedicamentoIds } : {}) })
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

      <SelectorPrincipiosActivos
        id="clasificar-principios"
        value={principiosSeleccionados}
        onChange={(ids) =>
          form.setValue('principiosActivosIds', ids, { shouldDirty: true, shouldValidate: isSubmitted })
        }
        iniciales={medicamento.principiosActivos}
        error={errors.principiosActivosIds?.message}
        onAltaSinTerminar={avisarAltaSinTerminar}
      />
      {cambiaronFuera && !sinTocar && !mismosIds(principiosSeleccionados, actuales) && (
        <p role="alert" className="rounded-md border border-warning bg-warning/10 p-4 text-sm">
          Otra persona cambió los principios activos de este medicamento mientras usted lo clasificaba. Ahora{' '}
          {medicamento.principiosActivos.length > 0
            ? `tiene: ${medicamento.principiosActivos.map((p) => p.nombre).join(', ')}`
            : 'no tiene ninguno'}
          . Si guarda, quedarán solo los que usted eligió.
        </p>
      )}

      <GruposTerapeuticosField
        value={gruposElegidos ?? gruposActuales}
        onChange={(ids) =>
          form.setValue('tiposMedicamentoIds', ids, { shouldDirty: true, shouldValidate: isSubmitted })
        }
        heredados={gruposHeredados}
        error={errors.tiposMedicamentoIds?.message}
        disabled={gruposSinCasar.length > 0}
      />
      {gruposSinCasar.length > 0 && (
        <div role="alert" className="space-y-2 rounded-md border border-warning bg-warning/10 p-4">
          <p className="text-sm">
            Este medicamento pertenece a {gruposSinCasar.map((nombre) => `«${nombre}»`).join(', ')}, que no aparece en
            la lista: quizá le cambiaron el nombre. Vuelva a consultar para poder cambiar los grupos. Si guarda así, el
            medicamento conserva los que tiene.
          </p>
          {errorAlReleer ? (
            <p className="text-sm text-destructive">
              {getErrorMessage(errorAlReleer, 'No se pudo volver a consultar el medicamento')}
            </p>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={releyendo || grupos.isFetching}
            onClick={() => {
              onReleer()
              void grupos.refetch()
            }}
          >
            Volver a consultar
          </Button>
        </div>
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
          {isSubmitting ? 'Guardando…' : 'Guardar clasificación'}
        </Button>
      </div>
    </form>
  )
}
