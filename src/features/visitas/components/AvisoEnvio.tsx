import { useEffect, useRef } from 'react'

/**
 * Qué pasó con lo enviado: quedó una alerta clínica sin confirmar o no se sabe si se guardó. Recibe el foco porque se
 * perdió al cerrarse la alerta y porque, si siguiera en el formulario, la misma tecla lo enviaría otra vez.
 */
export function AvisoEnvio({ texto }: { texto: string }) {
  const parrafo = useRef<HTMLParagraphElement>(null)
  useEffect(() => parrafo.current?.focus(), [])

  return (
    <p ref={parrafo} tabIndex={-1} role="alert" className="rounded-md border border-warning bg-warning/10 p-4 text-sm">
      {texto}
    </p>
  )
}
