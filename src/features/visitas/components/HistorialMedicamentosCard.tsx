import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { PaginationBar } from '@/components/shared/Pagination'
import { textoListaVacia } from '@/lib/lista-vacia'
import { useHistorialMedicamentos } from '../hooks/use-historial-estudiante'
import { AdministracionesTable } from './AdministracionesTable'

/**
 * Medicamentos administrados previamente al estudiante (RF-04, D1), del más reciente al más antiguo. Póngale
 * `key={estudianteId}`: la página en la que se está es de ese estudiante.
 */
export function HistorialMedicamentosCard({ estudianteId }: { estudianteId: number }) {
  const [pagina, setPagina] = useState(0)
  const { data, isPending, isError, error, refetch, isFetching } = useHistorialMedicamentos(estudianteId, pagina)
  const hayLeidas = (data?.content.length ?? 0) > 0

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>Medicamentos administrados</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isError && (
          <ErrorCarga
            error={error}
            contexto={data ? 'No se pudieron actualizar los medicamentos administrados' : 'No se pudieron cargar los medicamentos administrados'}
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
            <AdministracionesTable
              administraciones={data?.content ?? []}
              isLoading={isPending}
              emptyMessage={textoListaVacia({ isFetching, isError }, 'Sin medicamentos administrados.')}
              enlazarVisita
            />
            <PaginationBar page={data?.number ?? 0} totalPages={data?.totalPages ?? 0} onPageChange={setPagina} />
          </>
        )}
      </CardContent>
    </Card>
  )
}
