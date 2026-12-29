import { Navigate, useSearchParams } from 'react-router-dom'
import { DownloadIcon, RefreshCwIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { PageHeader } from '@/components/shared/PageHeader'
import { PaginationBar } from '@/components/shared/Pagination'
import { formatFechaHora } from '@/lib/fechas'
import { etiquetaRoles } from '@/types/role'
import { aParametros, leerFiltros, leerPagina, SIN_FILTROS, sonIguales, type FiltrosBitacora } from '../filtros'
import { useBitacora, useExportarBitacora } from '../hooks/use-bitacora'
import { ACCION_LABELS, etiqueta, RECURSO_LABELS, RESULTADO_LABELS } from '../labels'
import type { RegistroAuditoria } from '../types'
import { FiltrosBitacoraForm } from './FiltrosBitacoraForm'

/** Límite del servidor. Se comprueba antes: con `responseType: 'blob'`, el mensaje de su 400 no se puede leer. */
const MAXIMO_EXPORTACION = 50_000

function varianteResultado(resultado: string) {
  if (resultado === 'DENEGADO') return 'destructive'
  return resultado === 'PERMITIDO' ? 'neutral' : 'outline'
}

const columns: Column<RegistroAuditoria>[] = [
  { header: 'Fecha y hora', cell: (row) => formatFechaHora(row.fechaHora) },
  { header: 'Usuario', cell: (row) => row.usuario ?? '—' },
  {
    header: 'Rol',
    cell: (row) =>
      row.rol ? (
        <span className="block max-w-52 whitespace-normal">
          {etiquetaRoles(row.rol.split(',').map((rol) => rol.trim()))}
        </span>
      ) : (
        '—'
      ),
  },
  { header: 'Acción', cell: (row) => etiqueta(ACCION_LABELS, row.accion) },
  { header: 'Dato', cell: (row) => etiqueta(RECURSO_LABELS, row.recurso) },
  { header: 'Estudiante', cell: (row) => row.estudianteMatricula ?? '—' },
  {
    header: 'Resultado',
    cell: (row) => (
      <Badge variant={varianteResultado(row.resultado)}>{etiqueta(RESULTADO_LABELS, row.resultado)}</Badge>
    ),
  },
]

function aBusqueda(filtros: FiltrosBitacora, pagina: number): Record<string, string> {
  return { ...aParametros(filtros), ...(pagina > 0 && { pagina: String(pagina) }) }
}

/**
 * Bitácora de auditoría (RF-08, B3): quién consultó, modificó o intentó abrir algo. Es de solo lectura (B4): ninguna
 * fila tiene acciones, ni enlaza la historia clínica, que administración no abre (D-05). Los filtros y la página van en
 * la URL.
 */
export function BitacoraPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filtros = leerFiltros(searchParams)
  const pagina = leerPagina(searchParams)
  const { data, isPending, isError, error, refetch, isFetching, isPlaceholderData } = useBitacora(filtros, pagina)
  const exportacion = useExportarBitacora()
  const hayFilas = (data?.content.length ?? 0) > 0
  const total = data?.totalElements ?? 0

  // Una página que ya no existe se vería como «no hay registros».
  if (data && !isPlaceholderData && data.totalPages > 0 && pagina >= data.totalPages) {
    const ultima = new URLSearchParams(aBusqueda(filtros, data.totalPages - 1))
    return <Navigate to={{ search: ultima.toString() }} replace />
  }

  function actualizar() {
    if (!isFetching) void refetch()
  }

  function filtrar(nuevos: FiltrosBitacora) {
    if (pagina === 0 && sonIguales(nuevos, filtros)) actualizar()
    else setSearchParams(aBusqueda(nuevos, 0))
  }

  /** Los filtros aplicados, que son los de la tabla, y no los que estén a medio cambiar en el formulario. */
  function exportar() {
    if (exportacion.isPending) return
    if (total > MAXIMO_EXPORTACION) {
      toast.error('La exportación admite hasta 50 000 registros. Acote el rango de fechas.')
      return
    }
    exportacion.mutate(filtros)
  }

  function cuenta() {
    if (!data) return isFetching ? 'Consultando la bitácora…' : ''
    if (isError && !hayFilas) return ''
    return total === 1 ? '1 registro' : `${total} registros`
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bitácora de auditoría"
        action={
          // No se desactivan mientras esperan: perderían el foco del teclado.
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={exportar} disabled={total === 0}>
              <DownloadIcon />
              {exportacion.isPending ? 'Exportando…' : 'Exportar CSV'}
            </Button>
            <Button type="button" variant="outline" onClick={actualizar}>
              <RefreshCwIcon />
              {isFetching ? 'Actualizando…' : 'Actualizar'}
            </Button>
          </div>
        }
      />

      <FiltrosBitacoraForm inicial={filtros} onFiltrar={filtrar} onLimpiar={() => filtrar(SIN_FILTROS)} />

      <div className="space-y-4">
        <p role="status" className="text-sm font-medium">
          {cuenta()}
        </p>
        {isError && (
          <ErrorCarga
            error={error}
            contexto={data ? 'No se pudo actualizar la bitácora' : 'No se pudo consultar la bitácora'}
            onReintentar={() => void refetch()}
            reintentando={isFetching}
          />
        )}
        {/* Si falla una actualización, las filas ya leídas siguen a la vista. Una lista vacía no: ya no se sabe si es
            cierta. */}
        {isError && !hayFilas ? (
          pagina > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={() => setSearchParams(aBusqueda(filtros, 0))}>
              Volver a la primera página
            </Button>
          )
        ) : (
          <>
            <DataTable
              columns={columns}
              data={data?.content ?? []}
              isLoading={isPending}
              emptyMessage={
                sonIguales(filtros, SIN_FILTROS)
                  ? 'Todavía no hay registros en la bitácora.'
                  : 'No hay registros con esos filtros. Cambie el rango de fechas o limpie los filtros.'
              }
            />
            <PaginationBar
              page={data?.number ?? 0}
              totalPages={data?.totalPages ?? 0}
              onPageChange={(nueva) => setSearchParams(aBusqueda(filtros, nueva))}
            />
          </>
        )}
      </div>
    </div>
  )
}
