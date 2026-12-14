import { Link } from 'react-router-dom'
import { ArrowDownToLineIcon } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/form-errors'
import { useAlertasExistenciaMinima } from '../hooks/use-dashboard-queries'

/**
 * Alertas de existencia mínima para almacén (RF-05, A6): artículos cuyo saldo es igual o inferior a
 * su existencia mínima. La regla (<=) la aplica el backend; aquí no se recalcula. Cada alerta lleva a
 * registrar una entrada del artículo; la alerta desaparece cuando el saldo supera el mínimo.
 */
export function AlertasExistenciaMinimaCard() {
  const { data, isLoading, isError, error, refetch } = useAlertasExistenciaMinima()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Alertas de existencia mínima</CardTitle>
        <CardDescription>Artículos con saldo igual o inferior a su existencia mínima.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : isError ? (
          <div className="space-y-2">
            <p className="text-sm text-destructive">
              {getErrorMessage(error, 'No se pudieron cargar las alertas')}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Reintentar
            </Button>
          </div>
        ) : (data?.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hay artículos con saldo igual o inferior a su existencia mínima.
          </p>
        ) : (
          <ul className="space-y-3">
            {data?.map((alerta) => (
              <li key={alerta.insumoId} className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="destructive">{alerta.stockActual}</Badge>
                  <div>
                    <p className="text-sm font-medium">{alerta.insumoNombre}</p>
                    <p className="text-xs text-muted-foreground">
                      Saldo {alerta.stockActual}
                      {alerta.unidadMedida ? ` ${alerta.unidadMedida}` : ''} · Existencia mínima{' '}
                      {alerta.stockMinimo}
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link
                    to={`/inventario/movimientos?articulo=${alerta.insumoId}&registrar=entrada`}
                    aria-label={`Registrar entrada de ${alerta.insumoNombre}`}
                  >
                    <ArrowDownToLineIcon className="size-4" />
                    Registrar entrada
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
