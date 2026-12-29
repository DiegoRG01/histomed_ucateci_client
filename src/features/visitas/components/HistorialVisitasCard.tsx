import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { PaginationBar } from '@/components/shared/Pagination'
import { formatFechaHora } from '@/lib/fechas'
import { textoListaVacia } from '@/lib/lista-vacia'
import { useHistorialVisitas } from '../hooks/use-historial-estudiante'
import { ESTADO_VISITA_LABELS, esVisitaAbierta } from '../labels'
import type { Visita } from '../types'

/** Dos líneas como máximo: el texto completo está en la visita. */
function Resumen({ texto }: { texto: string | null }) {
  return texto ? (
    <span className="line-clamp-2 min-w-48 break-words whitespace-normal">{texto}</span>
  ) : (
    '—'
  )
}

const columns: Column<Visita>[] = [
  { header: 'Fecha', cell: (row) => formatFechaHora(row.fechaHora) },
  { header: 'Motivo', cell: (row) => <Resumen texto={row.motivoConsulta} /> },
  { header: 'Atención brindada', cell: (row) => <Resumen texto={row.atencionBrindada} /> },
  {
    header: 'Estado',
    cell: (row) => (
      <Badge variant={esVisitaAbierta(row.estadoVisita) ? 'default' : 'outline'}>
        {ESTADO_VISITA_LABELS[row.estadoVisita]}
      </Badge>
    ),
  },
  { header: 'Atendida por', cell: (row) => row.atendidoPor || '—' },
]

/**
 * Visitas previas del estudiante (RF-03, D1), de la más reciente a la más antigua. Póngale
 * `key={estudianteId}`: la página en la que se está es de ese estudiante.
 */
export function HistorialVisitasCard({ estudianteId }: { estudianteId: number }) {
  const [pagina, setPagina] = useState(0)
  const { data, isPending, isError, error, refetch, isFetching } = useHistorialVisitas(estudianteId, pagina)
  const hayLeidas = (data?.content.length ?? 0) > 0

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>Visitas</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isError && (
          <ErrorCarga
            error={error}
            contexto={data ? 'No se pudieron actualizar las visitas' : 'No se pudieron cargar las visitas'}
            onReintentar={() => void refetch()}
            reintentando={isFetching}
          />
        )}
        {/* Si falla una actualización, lo que ya se había leído sigue a la vista. Una lista vacía no: ya no se sabe si
            es cierta. */}
        {isError && !hayLeidas ? (
          pagina > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={() => setPagina(0)}>
              Volver a la primera página
            </Button>
          )
        ) : (
          <>
            <DataTable
              columns={columns}
              data={data?.content ?? []}
              isLoading={isPending}
              emptyMessage={textoListaVacia({ isFetching, isError }, 'Sin visitas registradas.')}
              rowActions={(row) => (
                <Button variant="link" size="sm" className="px-0" asChild>
                  <Link to={`/visitas/${row.id}`} aria-label={`Ver visita del ${formatFechaHora(row.fechaHora)}`}>
                    Ver visita
                  </Link>
                </Button>
              )}
            />
            <PaginationBar page={data?.number ?? 0} totalPages={data?.totalPages ?? 0} onPageChange={setPagina} />
          </>
        )}
      </CardContent>
    </Card>
  )
}
