import { MarcaObligatorio } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type LeyendaObligatoriosProps = {
  className?: string
}

/**
 * Leyenda que explica la marca de obligatorio (RNF-10, C6). Va al principio de cada formulario que
 * marca campos con `<Label required>` o `<FormLabel required>`.
 */
function LeyendaObligatorios({ className }: LeyendaObligatoriosProps) {
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      Los campos marcados con <MarcaObligatorio textoLector="asterisco" /> son obligatorios.
    </p>
  )
}

export { LeyendaObligatorios }
export type { LeyendaObligatoriosProps }
