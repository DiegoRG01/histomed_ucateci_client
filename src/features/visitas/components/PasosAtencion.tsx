import { CheckIcon } from 'lucide-react'

import { cn } from '@/lib/utils'
import { PASOS_ATENCION, type PasoAtencion } from '../pasos-atencion'

/** Pasos de la atención en su orden (D5) y en cuál se está (RNF-10, D6). */
export function PasosAtencion({ pasoActual }: { pasoActual: PasoAtencion }) {
  const actual =
    pasoActual === 'terminado'
      ? PASOS_ATENCION.length
      : PASOS_ATENCION.findIndex((paso) => paso.id === pasoActual)

  return (
    <ol aria-label="Pasos de la atención" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
      {PASOS_ATENCION.map((paso, i) => {
        const hecho = i < actual
        const esActual = i === actual
        return (
          <li
            key={paso.id}
            className={cn('relative flex items-center gap-2', i > actual && 'text-muted-foreground')}
          >
            <span
              aria-hidden="true"
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-medium',
                hecho && 'border-success text-success',
                esActual && 'border-primary bg-primary text-primary-foreground',
              )}
            >
              {hecho ? <CheckIcon className="size-3.5" /> : i + 1}
            </span>
            <span
              aria-current={esActual ? 'step' : undefined}
              className={esActual ? 'font-semibold' : undefined}
            >
              {paso.nombre}
            </span>
            {hecho && <span className="sr-only">hecho</span>}
          </li>
        )
      })}
    </ol>
  )
}
