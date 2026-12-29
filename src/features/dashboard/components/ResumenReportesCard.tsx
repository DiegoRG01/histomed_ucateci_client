import { useState } from 'react'
import { Link } from 'react-router-dom'

import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useVisitasPorMes } from '@/features/reportes/hooks/use-reportes'
import { ultimosMeses } from '@/features/reportes/periodo'

/** Visitas del mes actual en el «Inicio» de administración (RF-09). Es el mismo reporte que la página `/reportes`. */
export function ResumenReportesCard() {
  const [mes] = useState(() => ultimosMeses(1, new Date())[0])
  const { data, isPending, isError, error, refetch, isFetching } = useVisitasPorMes({ desde: mes, hasta: mes })
  const total = (data ?? []).reduce((suma, fila) => suma + fila.cantidad, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Visitas por mes</CardTitle>
        <CardAction>
          <Button variant="link" size="sm" className="px-0" asChild>
            <Link to="/reportes">Ver reportes</Link>
          </Button>
        </CardAction>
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
          <Skeleton className="h-6" />
        ) : (
          // Tras un fallo, un 0 ya leído no se sigue afirmando.
          (!isError || total > 0) && <p className="text-lg font-semibold">Visitas de este mes: {total}</p>
        )}
      </CardContent>
    </Card>
  )
}
