import { TimerIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { useCronometraje } from '@/hooks/use-cronometraje'
import { anularEnCurso } from '@/lib/cronometraje'

/**
 * Estado del cronometraje para quien evalúa (LINEAMIENTOS §7, punto 1). Va en su propia franja, debajo del
 * contenido, para no tapar los datos críticos. No muestra el tiempo: lo vería la persona evaluada.
 */
export function IndicadorCronometraje() {
  const { participante, pendientes, armada, enCurso } = useCronometraje()
  const puedeCronometrar = usePermiso('cronometraje')
  if (!puedeCronometrar || participante === null || pendientes.length === 0) return null

  const situacion = enCurso ? 'midiendo' : armada ? 'listo' : 'detenido'
  return (
    <div
      role="region"
      aria-label="Cronometraje"
      className="flex min-h-9 shrink-0 items-center justify-end gap-2 border-t bg-muted px-4 text-xs text-muted-foreground"
    >
      <TimerIcon className="size-3.5" aria-hidden="true" />
      <span>
        Cronometraje · caso {pendientes[0]} · {situacion}
      </span>
      {enCurso && (
        <Button
          variant="outline"
          size="xs"
          aria-label="Anular la medición en curso"
          onClick={() => anularEnCurso('Interrupción')}
        >
          Anular
        </Button>
      )}
    </div>
  )
}
