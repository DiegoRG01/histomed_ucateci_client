import { CircleCheckIcon, CircleHelpIcon, InboxIcon, LoaderCircleIcon } from "lucide-react"

import { COMPROBANDO, SIN_COMPROBAR } from "@/lib/lista-vacia"
import { cn } from "@/lib/utils"

type SinDatosProps = {
  mensaje: string
  /** `bien`: no tener filas es la buena noticia (p. ej. ninguna alerta abierta). Nunca para datos clínicos. */
  tono?: "neutro" | "bien"
}

/**
 * Lista sin filas: un icono y el mensaje. Si aún no se sabe si está vacía, el icono tampoco lo da a entender:
 * «No se pudo comprobar» no puede parecer «no hay nada».
 */
function SinDatos({ mensaje, tono = "neutro" }: SinDatosProps) {
  const comprobando = mensaje === COMPROBANDO
  const Icono = comprobando
    ? LoaderCircleIcon
    : mensaje === SIN_COMPROBAR
      ? CircleHelpIcon
      : tono === "bien"
        ? CircleCheckIcon
        : InboxIcon

  return (
    <div className="flex min-h-32 flex-col items-center justify-center gap-3 px-4 py-6 text-center">
      <span
        aria-hidden="true"
        className={cn(
          "flex size-10 items-center justify-center rounded-full",
          tono === "bien" ? "bg-green-100 text-green-800" : "bg-accent text-primary"
        )}
      >
        <Icono className={cn("size-5", comprobando && "motion-safe:animate-spin")} />
      </span>
      <p className="max-w-prose text-sm wrap-anywhere text-muted-foreground">{mensaje}</p>
    </div>
  )
}

export { SinDatos }
export type { SinDatosProps }
