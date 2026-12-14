import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessage } from '@/lib/form-errors'
import { useAptitudDonacion } from '../hooks/use-aptitud-donacion'

/**
 * Aptitud para donar sangre (valor agregado: campañas de donación). Va debajo de los datos críticos y
 * sin rojo, que se reserva para las alertas clínicas (RF-06, C5). Si falla, no bloquea lo demás.
 */
export function AptitudDonacionCard({ estudianteId }: { estudianteId: number }) {
  const { data, isLoading, isError, error, refetch, isFetching } = useAptitudDonacion(estudianteId)

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>Aptitud para donar sangre</CardTitle>
        <CardDescription>Se calcula con las alergias y condiciones preexistentes registradas.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : isError || !data ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">
              {getErrorMessage(error, 'No se pudo calcular la aptitud para donar')}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              Reintentar
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {data.apto ? (
              <Badge variant="outline" className="border-success text-success">
                Apto para donar
              </Badge>
            ) : (
              <Badge variant="outline" className="border-warning bg-warning/10 text-foreground">
                No apto para donar
              </Badge>
            )}
            {data.motivos.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {data.motivos.map((motivo, index) => (
                  <li key={`${motivo}-${index}`}>{motivo}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
