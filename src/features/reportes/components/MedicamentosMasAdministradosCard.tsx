import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useMedicamentosMasAdministrados } from '../hooks/use-reportes'
import type { Periodo } from '../periodo'
import type { MedicamentoMasAdministrado } from '../types'

const columns: Column<MedicamentoMasAdministrado & { posicion: number }>[] = [
  { header: 'Posición', cell: (row) => row.posicion },
  { header: 'Medicamento', cell: (row) => row.medicamentoNombre },
  {
    header: 'Unidades administradas',
    cell: (row) => (
      <>
        {row.unidades} {row.unidadMedida}
      </>
    ),
  },
  { header: 'Administraciones', cell: (row) => row.administraciones },
]

/**
 * Medicamentos más administrados (RF-09), en el orden del servidor. Sin barras ni totales: una tableta y un mililitro no
 * se comparan ni se suman.
 */
export function MedicamentosMasAdministradosCard({ periodo }: { periodo: Periodo }) {
  const { data, isPending, isError, error, refetch, isFetching } = useMedicamentosMasAdministrados(periodo)
  const filas = (data ?? []).map((fila, indice) => ({ ...fila, posicion: indice + 1 }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Medicamentos más administrados</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isError && (
          <ErrorCarga
            error={error}
            contexto={
              data
                ? 'No se pudieron actualizar los medicamentos administrados'
                : 'No se pudieron cargar los medicamentos administrados'
            }
            onReintentar={() => void refetch()}
            reintentando={isFetching}
          />
        )}
        {/* Si falló, no se sabe si la lista sigue vacía: solo se ve el error. */}
        {(!isError || filas.length > 0) && (
          <>
            <DataTable
              columns={columns}
              data={filas}
              isLoading={isPending}
              emptyMessage="No se administraron medicamentos en este periodo."
            />
            <p className="text-sm text-muted-foreground">
              Hasta 10 medicamentos, ordenados por unidades administradas. Las unidades de medida pueden ser distintas.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}
