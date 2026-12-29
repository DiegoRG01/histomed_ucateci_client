import type { ReactNode } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

type MensajePaginaProps = {
  titulo: string
  descripcion: string
  icono?: ReactNode
  acciones?: ReactNode
}

/** Mensaje a página completa dentro del layout: acceso denegado, página no encontrada, etc. */
function MensajePagina({ titulo, descripcion, icono, acciones }: MensajePaginaProps) {
  return (
    <div className="flex justify-center py-10">
      <Card className="w-full max-w-lg text-center">
        <CardHeader className="items-center">
          {icono ? <div className="mx-auto mb-2 flex size-20 items-center justify-center rounded-full bg-accent text-primary">{icono}</div> : null}
          <CardTitle className="text-xl">{titulo}</CardTitle>
          <CardDescription>{descripcion}</CardDescription>
        </CardHeader>
        {acciones ? (
          <CardContent className="flex flex-wrap justify-center gap-2">{acciones}</CardContent>
        ) : null}
      </Card>
    </div>
  )
}

export { MensajePagina }
export type { MensajePaginaProps }
