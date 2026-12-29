import { useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { PlusIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { FormDialog } from '@/components/shared/FormDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { PaginationBar } from '@/components/shared/Pagination'
import { leerId } from '@/features/visitas/leer-id'
import { useEnPantalla } from '@/hooks/use-en-pantalla'
import { formatFechaHora } from '@/lib/fechas'
import { useCrearRequisicion, useRequisiciones } from '../hooks/use-requisiciones'
import { ESTADO_ORDEN_LABELS, ESTADO_ORDEN_VARIANTES } from '../labels'
import type { RequisicionFormValues } from '../requisicion-schema'
import type { EstadoOrden, OrdenRequisicion } from '../types'
import { RequisicionDetalle } from './RequisicionDetalle'
import { RequisicionForm } from './RequisicionForm'

/** Parámetros de la URL: `estado` (todas si falta) y `pagina` (desde 0, como en el servidor). */
const PARAM_ESTADO = 'estado'
const PARAM_PAGINA = 'pagina'

const TODAS = 'TODAS'
const ESTADOS = Object.keys(ESTADO_ORDEN_LABELS) as EstadoOrden[]

function leerEstado(valor: string | null): EstadoOrden | null {
  return ESTADOS.find((estado) => estado === valor) ?? null
}

function aParametros(estado: EstadoOrden | null, pagina: number): Record<string, string> {
  return { ...(estado && { [PARAM_ESTADO]: estado }), ...(pagina > 0 && { [PARAM_PAGINA]: String(pagina) }) }
}

const columns: Column<OrdenRequisicion>[] = [
  { header: 'N.º', cell: (row) => row.id },
  { header: 'Fecha', cell: (row) => formatFechaHora(row.fechaSolicitud) },
  { header: 'Solicitada por', cell: (row) => row.solicitadoPor },
  {
    header: 'Artículos',
    cell: (row) => (
      <ul className="min-w-40 whitespace-normal">
        {row.detalles.map((detalle) => (
          <li key={detalle.id}>{`${detalle.insumoNombre}: ${detalle.cantidadPedida}`}</li>
        ))}
      </ul>
    ),
  },
  {
    header: 'Estado',
    cell: (row) => <Badge variant={ESTADO_ORDEN_VARIANTES[row.estado]}>{ESTADO_ORDEN_LABELS[row.estado]}</Badge>,
  },
]

/**
 * Requisiciones de artículos de inventario (valor agregado, D-15): pedirlas, ver en qué estado están y, en el detalle,
 * decidir sobre ellas (§3: almacén y administración).
 */
export function RequisicionListPage() {
  const enPantalla = useEnPantalla()
  const [searchParams, setSearchParams] = useSearchParams()
  const estado = leerEstado(searchParams.get(PARAM_ESTADO))
  const pagina = leerId(searchParams.get(PARAM_PAGINA)) ?? 0
  const { data, isPending, isError, error, refetch, isFetching, isPlaceholderData } = useRequisiciones(estado, pagina)
  const crear = useCrearRequisicion()
  /** Formulario abierto, con un número propio de cada vez que se abre. */
  const [formulario, setFormulario] = useState<number | null>(null)
  /** Requisición abierta, como se leyó la última vez o como respondió el servidor al decidir. */
  const [abierta, setAbierta] = useState<OrdenRequisicion | null>(null)
  // Manda la lista, que se vuelve a leer tras cada decisión. Se guarda lo último que dijo: con un filtro, la requisición
  // puede salir de ella, y el detalle no debe volver a un estado anterior.
  const fila = abierta && data?.content.find((orden) => orden.id === abierta.id)
  if (fila && fila !== abierta) setAbierta(fila)

  const hayFilas = (data?.content.length ?? 0) > 0
  // Al decidir requisiciones la lista filtrada encoge: una página que ya no existe se vería como «no hay requisiciones».
  const fueraDeRango = data !== undefined && !isPlaceholderData && data.totalPages > 0 && pagina >= data.totalPages

  function irA(nuevoEstado: EstadoOrden | null, nuevaPagina: number) {
    setSearchParams(aParametros(nuevoEstado, nuevaPagina), { replace: true })
  }

  async function enviar(values: RequisicionFormValues) {
    await crear.mutateAsync(values)
    toast.success('Requisición enviada', { description: 'Almacén o administración debe aprobarla.' })
    // Si mientras se enviaba se cerró y se abrió otro formulario, ese sigue abierto.
    setFormulario((abierto) => (abierto === formulario ? null : abierto))
  }

  function cerrarDetalle(id: number) {
    setAbierta((actual) => (actual?.id === id ? null : actual))
  }

  /** Decisión sin respuesta: si la requisición ya no sale en la lista releída, el detalle muestra un estado anterior. */
  async function comprobar(id: number) {
    // Fuera de esta página no hay nada que cerrar, y volver a pedir la lista sobraría.
    if (!enPantalla.current) return
    // Se une a la lectura que ya empezó al fallar la decisión.
    const releida = await refetch({ cancelRefetch: false })
    if (releida.isSuccess && !releida.data.content.some((orden) => orden.id === id)) cerrarDetalle(id)
  }

  return (
    <div className="space-y-6">
      {fueraDeRango && (
        <Navigate to={{ search: new URLSearchParams(aParametros(estado, data.totalPages - 1)).toString() }} replace />
      )}
      <PageHeader
        title="Requisiciones"
        action={
          <Button onClick={() => setFormulario(Date.now())}>
            <PlusIcon /> Nueva requisición
          </Button>
        }
      />

      <div className="max-w-xs space-y-2">
        <Label htmlFor="filtro-estado-requisicion">Estado</Label>
        <Select value={estado ?? TODAS} onValueChange={(valor) => irA(leerEstado(valor), 0)}>
          <SelectTrigger id="filtro-estado-requisicion" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODAS}>Todas</SelectItem>
            {ESTADOS.map((valor) => (
              <SelectItem key={valor} value={valor}>
                {ESTADO_ORDEN_LABELS[valor]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isError && (
        <ErrorCarga
          error={error}
          contexto={data ? 'No se pudieron actualizar las requisiciones' : 'No se pudieron cargar las requisiciones'}
          onReintentar={() => void refetch()}
          reintentando={isFetching}
        />
      )}
      {/* Si falla una actualización, las filas ya leídas siguen a la vista. Una lista vacía no: ya no se sabe si es cierta. */}
      {isError && !hayFilas ? (
        pagina > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={() => irA(estado, 0)}>
            Volver a la primera página
          </Button>
        )
      ) : (
        <>
          <DataTable
            columns={columns}
            data={data?.content ?? []}
            isLoading={isPending || fueraDeRango}
            emptyMessage={
              estado
                ? 'No hay requisiciones con ese estado.'
                : 'No hay requisiciones. Use «Nueva requisición» para pedir artículos.'
            }
            rowActions={(row) => (
              <Button
                variant="link"
                size="sm"
                className="px-0"
                aria-label={`Ver la requisición ${row.id}`}
                onClick={() => setAbierta(row)}
              >
                Ver
              </Button>
            )}
          />
          <PaginationBar
            page={data?.number ?? 0}
            totalPages={data?.totalPages ?? 0}
            onPageChange={(nueva) => irA(estado, nueva)}
          />
        </>
      )}

      <FormDialog
        open={formulario !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setFormulario(null)
        }}
        title="Nueva requisición"
      >
        {formulario !== null && (
          <RequisicionForm key={formulario} onSubmit={enviar} onCancel={() => setFormulario(null)} />
        )}
      </FormDialog>

      <FormDialog
        open={abierta !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setAbierta(null)
        }}
        title={abierta ? `Requisición N.º ${abierta.id}` : 'Requisición'}
      >
        {abierta && (
          <RequisicionDetalle
            key={abierta.id}
            orden={abierta}
            // Una respuesta lenta no reabre el detalle ni cambia el de otra requisición.
            onCambio={(orden) => setAbierta((actual) => (actual?.id === orden.id ? orden : actual))}
            onConflicto={() => cerrarDetalle(abierta.id)}
            onSinRespuesta={() => void comprobar(abierta.id)}
          />
        )}
      </FormDialog>
    </div>
  )
}
