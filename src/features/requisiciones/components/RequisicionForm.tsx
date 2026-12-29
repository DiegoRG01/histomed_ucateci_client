import { useEffect, useRef } from 'react'
import { useFieldArray, useForm, useWatch, type Path } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { PlusIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { enfocarPrimerError, mostrarErrorServidor } from '@/features/inventario/form-utils'
import { esResultadoIncierto } from '@/features/visitas/resultado-incierto'
import { useEnPantalla } from '@/hooks/use-en-pantalla'
import { getErrorMessage } from '@/lib/form-errors'
import { useArticulosRequisicion } from '../hooks/use-requisiciones'
import { requisicionSchema, type RequisicionFormValues } from '../requisicion-schema'

const LINEA_VACIA: RequisicionFormValues['detalles'][number] = {
  insumoId: 0,
  // Vacía a propósito: el usuario escribe la cantidad.
  cantidadPedida: undefined as unknown as number,
}

const SIN_CONFIRMAR =
  'No se pudo saber si la requisición se envió. Búsquela en la lista de requisiciones antes de enviarla otra vez.'

const idArticulo = (i: number) => `requisicion-articulo-${i}`
const idCantidad = (i: number) => `requisicion-cantidad-${i}`

type RequisicionFormProps = {
  /** Envía la requisición; si el servidor la rechaza, debe lanzar el error para mostrarlo aquí. */
  onSubmit: (values: RequisicionFormValues) => Promise<void>
  onCancel: () => void
}

/** Pide uno o varios artículos de inventario (D-15). No muestra saldos: enfermería y administración no los ven (§3). */
export function RequisicionForm({ onSubmit, onCancel }: RequisicionFormProps) {
  const enPantalla = useEnPantalla()
  const articulos = useArticulosRequisicion()
  const form = useForm<RequisicionFormValues>({
    resolver: zodResolver(requisicionSchema),
    defaultValues: { detalles: [LINEA_VACIA] },
    // Lo hace enfocarPrimerError, que también conoce los selectores.
    shouldFocusError: false,
  })
  const { errors, isSubmitting, isSubmitted } = form.formState
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'detalles' })
  const lineas = useWatch({ control: form.control, name: 'detalles' })

  const opciones: ComboboxOption[] = (articulos.data ?? []).map((a) => ({ value: String(a.id), label: a.nombre }))

  // Al agregar o quitar una línea, el foco va a un selector; el que tenía el foco puede haber desaparecido.
  const porEnfocar = useRef<number | null>(null)
  useEffect(() => {
    if (porEnfocar.current === null) return
    document.getElementById(idArticulo(porEnfocar.current))?.focus()
    porEnfocar.current = null
  }, [fields.length])

  /** Un artículo repetido depende de las demás líneas: se vuelven a revisar todas. */
  function revisarArticulos(cuantas: number) {
    if (!isSubmitted) return
    void form.trigger(Array.from({ length: cuantas }, (_, i): Path<RequisicionFormValues> => `detalles.${i}.insumoId`))
  }

  function agregar() {
    porEnfocar.current = fields.length
    append(LINEA_VACIA, { shouldFocus: false })
  }

  function quitar(i: number) {
    const quedan = fields.length - 1
    porEnfocar.current = Math.min(i, quedan - 1)
    remove(i)
    revisarArticulos(quedan)
  }

  function enfocarError() {
    enfocarPrimerError(
      form,
      fields.flatMap((_, i): [Path<RequisicionFormValues>, string][] => [
        [`detalles.${i}.insumoId`, idArticulo(i)],
        [`detalles.${i}.cantidadPedida`, idCantidad(i)],
      ]),
    )
  }

  async function enviar(values: RequisicionFormValues) {
    form.clearErrors('root.servidor')
    try {
      await onSubmit(values)
    } catch (error) {
      const incierto = esResultadoIncierto(error)
      if (!enPantalla.current) {
        toast.error(incierto ? SIN_CONFIRMAR : getErrorMessage(error, 'No se pudo enviar la requisición'))
      } else if (incierto) {
        form.setError('root.servidor', { message: SIN_CONFIRMAR })
      } else {
        mostrarErrorServidor(error, form, [])
      }
    }
  }

  function textoSinOpciones() {
    if (articulos.isPending) return 'Cargando artículos…'
    if (!articulos.data) return 'No se pudieron cargar los artículos.'
    return 'No hay artículos con ese nombre. Si falta, pida a almacén que lo registre.'
  }

  return (
    <form onSubmit={form.handleSubmit(enviar, enfocarError)} className="min-w-0 space-y-4" noValidate>
      <LeyendaObligatorios />

      {articulos.isError && (
        <ErrorCarga
          error={articulos.error}
          contexto={articulos.data ? 'No se pudieron actualizar los artículos' : 'No se pudieron cargar los artículos'}
          onReintentar={() => void articulos.refetch()}
          reintentando={articulos.isFetching}
        />
      )}

      {fields.map((campo, i) => {
        const insumoId = lineas[i]?.insumoId
        const unidad = articulos.data?.find((a) => a.id === insumoId)?.unidadMedida
        const error = errors.detalles?.[i]
        return (
          <div key={campo.id} className="flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1 basis-48 space-y-2">
              <Label htmlFor={idArticulo(i)} required>
                {`Artículo ${i + 1}`}
              </Label>
              {/* Nunca se desactiva: perdería el foco, y el inicial caería en la cantidad. */}
              <Combobox
                id={idArticulo(i)}
                options={opciones}
                value={insumoId ? String(insumoId) : ''}
                onChange={(valor) => {
                  form.setValue(`detalles.${i}.insumoId`, Number(valor), { shouldDirty: true })
                  revisarArticulos(fields.length)
                }}
                placeholder={articulos.isPending ? 'Cargando artículos…' : 'Seleccione un artículo'}
                searchPlaceholder="Buscar artículo…"
                emptyText={textoSinOpciones()}
                aria-invalid={!!error?.insumoId}
                aria-describedby={error?.insumoId ? `${idArticulo(i)}-error` : undefined}
              />
              <ErrorCampo id={`${idArticulo(i)}-error`} mensaje={error?.insumoId?.message} />
            </div>

            <div className="basis-36 space-y-2">
              <Label htmlFor={idCantidad(i)} required>
                {`Cantidad ${i + 1}`}
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id={idCantidad(i)}
                  type="number"
                  min={1}
                  step={1}
                  className="w-20 shrink-0"
                  aria-invalid={!!error?.cantidadPedida}
                  aria-describedby={
                    [unidad && `${idCantidad(i)}-unidad`, error?.cantidadPedida && `${idCantidad(i)}-error`]
                      .filter(Boolean)
                      .join(' ') || undefined
                  }
                  {...form.register(`detalles.${i}.cantidadPedida`, { valueAsNumber: true })}
                />
                {unidad && (
                  <span id={`${idCantidad(i)}-unidad`} className="min-w-0 text-sm break-words text-muted-foreground">
                    {unidad}
                  </span>
                )}
              </div>
              <ErrorCampo id={`${idCantidad(i)}-error`} mensaje={error?.cantidadPedida?.message} />
            </div>

            {fields.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                // A la altura de los campos, que tienen la etiqueta encima.
                className="mt-6"
                aria-label={`Quitar el artículo ${i + 1}`}
                // En un doble clic, el segundo caería en la línea siguiente, que sube a este sitio.
                onClick={(evento) => {
                  if (evento.detail <= 1) quitar(i)
                }}
              >
                Quitar
              </Button>
            )}
          </div>
        )
      })}

      <Button type="button" variant="outline" size="sm" onClick={agregar}>
        <PlusIcon /> Agregar otro artículo
      </Button>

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
          {isSubmitting ? 'Enviando…' : 'Enviar requisición'}
        </Button>
      </div>
    </form>
  )
}
