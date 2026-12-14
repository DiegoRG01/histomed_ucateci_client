import * as React from "react"
import { Label as LabelPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

/**
 * Marca única de campo obligatorio (RNF-10, C6, D6). El asterisco es visual; los lectores de pantalla
 * leen `textoLector`. Se usa a través de `<Label required>` / `<FormLabel required>` y de
 * `LeyendaObligatorios`, para que todos los formularios muestren la misma marca.
 */
function MarcaObligatorio({ textoLector = "(obligatorio)" }: { textoLector?: string }) {
  return (
    <>
      <span aria-hidden="true" className="text-destructive">
        *
      </span>
      <span className="sr-only">{textoLector}</span>
    </>
  )
}

type LabelProps = React.ComponentProps<typeof LabelPrimitive.Root> & {
  /** Añade la marca de campo obligatorio después del texto. */
  required?: boolean
}

function Label({ className, required = false, children, ...props }: LabelProps) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        required && "gap-1",
        className
      )}
      {...props}
    >
      {children}
      {required ? <MarcaObligatorio /> : null}
    </LabelPrimitive.Root>
  )
}

export type { LabelProps }
export { Label, MarcaObligatorio }
