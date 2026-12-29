import { useSearchParams } from 'react-router-dom'

import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { PageHeader } from '@/components/shared/PageHeader'
import { formatFechaHora } from '@/lib/fechas'
import { useAlertasResueltas } from '../hooks/useAlertasExistencia'
import type { AlertaExistenciaMinima } from '../types'
import { ListaAlertasAbiertas } from './ListaAlertasAbiertas'

/** Parámetro de la URL: `vista=resueltas`; sin él, las abiertas. */
const PARAM_VISTA = 'vista'
const VISTA_ABIERTAS = 'abiertas'
const VISTA_RESUELTAS = 'resueltas'

/** Alertas de existencia mínima (RF-05, A6; §3: solo almacén): las abiertas, que se atienden, y las resueltas. */
export function AlertasExistenciaPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const vista = searchParams.get(PARAM_VISTA) === VISTA_RESUELTAS ? VISTA_RESUELTAS : VISTA_ABIERTAS

  function cambiarVista(valor: string) {
    const siguiente = new URLSearchParams(searchParams)
    if (valor === VISTA_RESUELTAS) siguiente.set(PARAM_VISTA, VISTA_RESUELTAS)
    else siguiente.delete(PARAM_VISTA)
    setSearchParams(siguiente, { replace: true })
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Alertas de existencia mínima" />
      <p className="text-sm text-muted-foreground">
        Una alerta se abre cuando el saldo de un artículo queda igual o inferior a su existencia mínima y se resuelve sola
        cuando la supera.
      </p>

      <Tabs value={vista} onValueChange={cambiarVista} className="gap-4">
        <TabsList>
          <TabsTrigger value={VISTA_ABIERTAS}>Abiertas</TabsTrigger>
          <TabsTrigger value={VISTA_RESUELTAS}>Resueltas</TabsTrigger>
        </TabsList>
        <TabsContent value={VISTA_ABIERTAS}>
          <Card>
            <CardContent>
              <ListaAlertasAbiertas />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value={VISTA_RESUELTAS}>
          <AlertasResueltas />
        </TabsContent>
      </Tabs>
    </div>
  )
}

const columns: Column<AlertaExistenciaMinima>[] = [
  { header: 'Artículo', cell: (row) => row.insumoNombre },
  {
    header: 'Abierta',
    cell: (row) => (
      <>
        {formatFechaHora(row.fechaApertura)}
        <span className="block text-xs text-muted-foreground">
          saldo {row.saldoAlAbrir}, mínimo {row.minimoAlAbrir}
        </span>
      </>
    ),
  },
  {
    header: 'Atendida',
    // Manda la fecha: el nombre puede faltar aunque alguien la haya atendido.
    cell: (row) =>
      row.fechaAtencion
        ? [row.atendidaPor, formatFechaHora(row.fechaAtencion)].filter(Boolean).join(', ')
        : 'No se atendió',
  },
  { header: 'Resuelta', cell: (row) => (row.fechaCierre ? formatFechaHora(row.fechaCierre) : '—') },
]

/** Aparte, para que su consulta solo se lance al abrir la pestaña. */
function AlertasResueltas() {
  const { data, isPending, isError, error, refetch, isFetching } = useAlertasResueltas()
  const hayLeidas = (data?.length ?? 0) > 0

  return (
    <div className="space-y-4">
      {isError && (
        <ErrorCarga
          error={error}
          contexto={
            data ? 'No se pudieron actualizar las alertas resueltas' : 'No se pudieron cargar las alertas resueltas'
          }
          onReintentar={() => void refetch()}
          reintentando={isFetching}
        />
      )}
      {(!isError || hayLeidas) && (
        <DataTable
          columns={columns}
          data={data ?? []}
          isLoading={isPending}
          emptyMessage="Todavía no se ha resuelto ninguna alerta."
        />
      )}
    </div>
  )
}
