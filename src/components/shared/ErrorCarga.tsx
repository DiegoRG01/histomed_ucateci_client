import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/form-errors"

type ErrorCargaProps = {
  error: unknown
  /** Qué no se pudo cargar, sin punto final: «No se pudieron cargar las alergias». */
  contexto: string
  onReintentar: () => void
  reintentando?: boolean
}

/** Fallo de una consulta (RNF-08, C3). Nunca lo sustituya por el texto de «no hay datos». */
function ErrorCarga({ error, contexto, onReintentar, reintentando = false }: ErrorCargaProps) {
  return (
    <div role="alert" className="space-y-2 rounded-md border border-destructive/30 bg-card p-4">
      <p className="text-sm text-destructive">{getErrorMessage(error, contexto)}</p>
      <Button type="button" variant="outline" size="sm" onClick={onReintentar} disabled={reintentando}>
        Reintentar
      </Button>
    </div>
  )
}

export { ErrorCarga }
export type { ErrorCargaProps }
