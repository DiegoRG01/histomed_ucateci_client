import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { SinDatos } from '@/components/shared/SinDatos'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useVisitasPorMes } from '../hooks/use-reportes'
import { etiquetaMes, type Periodo } from '../periodo'
import type { VisitasPorMes } from '../types'

/** Volumen de visitas por mes (RF-09). La cifra siempre está escrita; la barra solo ayuda a comparar. */
export function VisitasPorMesCard({ periodo }: { periodo: Periodo }) {
  const { data, isPending, isError, error, refetch, isFetching } = useVisitasPorMes(periodo)
  const total = (data ?? []).reduce((suma, fila) => suma + fila.cantidad, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Visitas por mes</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isError && (
          <ErrorCarga
            error={error}
            contexto={
              data ? 'No se pudieron actualizar las visitas por mes' : 'No se pudieron cargar las visitas por mes'
            }
            onReintentar={() => void refetch()}
            reintentando={isFetching}
          />
        )}
        {isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-6" />
            <Skeleton className="h-6" />
            <Skeleton className="h-6" />
          </div>
        ) : data && total > 0 ? (
          <TablaVisitas filas={data} total={total} />
        ) : (
          // Si falló, no se sabe si sigue sin haber visitas: solo se ve el error.
          !isError && <SinDatos mensaje="No hay visitas en este periodo. Elija otro periodo." />
        )}
      </CardContent>
    </Card>
  )
}

function TablaVisitas({ filas, total }: { filas: VisitasPorMes[]; total: number }) {
  const maximo = Math.max(...filas.map((fila) => fila.cantidad))
  return (
    <>
      <p className="font-medium">
        Total del periodo: {total} {total === 1 ? 'visita' : 'visitas'}
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Mes</TableHead>
            <TableHead className="text-right">Visitas</TableHead>
            <TableHead aria-hidden="true" className="w-1/2" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.map((fila) => (
            <TableRow key={fila.mes}>
              <TableCell>{etiquetaMes(fila.mes)}</TableCell>
              <TableCell className="text-right tabular-nums">{fila.cantidad}</TableCell>
              <TableCell aria-hidden="true">
                <div
                  className="h-2.5 rounded-r-sm bg-primary"
                  style={{ width: `${(fila.cantidad / maximo) * 100}%` }}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="text-sm text-muted-foreground">No incluye visitas canceladas.</p>
    </>
  )
}
