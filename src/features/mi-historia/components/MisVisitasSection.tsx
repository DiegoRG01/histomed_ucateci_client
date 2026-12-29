import { useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { PaginationBar } from '@/components/shared/Pagination'
import { ESTADO_VISITA_LABELS, ESTADO_VISITA_VARIANTES } from '@/features/visitas/labels'
import { formatFechaHora } from '@/lib/fechas'
import { useMisVisitas } from '../hooks/use-mi-historia'
import type { VisitaPropia } from '../types'

/** El texto entero: el estudiante no tiene otra página donde leerlo. */
function Texto({ children }: { children: string | null }) {
  return children ? <span className="block min-w-48 break-words whitespace-pre-wrap">{children}</span> : '—'
}

const columns: Column<VisitaPropia>[] = [
  { header: 'Fecha', cell: (row) => formatFechaHora(row.fechaHora) },
  { header: 'Motivo de la visita', cell: (row) => <Texto>{row.motivoConsulta}</Texto> },
  { header: 'Atención brindada', cell: (row) => <Texto>{row.atencionBrindada}</Texto> },
  {
    header: 'Estado',
    cell: (row) => (
      <Badge variant={ESTADO_VISITA_VARIANTES[row.estadoVisita]}>{ESTADO_VISITA_LABELS[row.estadoVisita]}</Badge>
    ),
  },
]

/**
 * Visitas propias, de la más reciente a la más antigua (RF-10). No enlazan a nada: el detalle de la visita es del
 * personal. Póngale `key={estudianteId}`: la página en la que se está es de ese estudiante.
 */
export function MisVisitasSection({ estudianteId }: { estudianteId: number }) {
  const [pagina, setPagina] = useState(0)
  const { data, isPending, isError, error, refetch, isFetching } = useMisVisitas(estudianteId, pagina)
  const hayLeidas = (data?.content.length ?? 0) > 0

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>Mis visitas</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isError && (
          <ErrorCarga
            error={error}
            contexto={data ? 'No se pudieron actualizar sus visitas' : 'No se pudieron cargar sus visitas'}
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
              emptyMessage="Todavía no tiene visitas registradas."
            />
            <PaginationBar page={data?.number ?? 0} totalPages={data?.totalPages ?? 0} onPageChange={setPagina} />
          </>
        )}
      </CardContent>
    </Card>
  )
}
