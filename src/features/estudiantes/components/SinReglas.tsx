import { Badge } from '@/components/ui/badge'

/** Mismo estilo que «Sin clasificar»: es algo que comprobar, no una señal de que no hay riesgo. */
export function InsigniaSinReglas() {
  return (
    <Badge variant="outline" className="border-warning bg-warning/10 text-foreground">
      Sin reglas de alerta
    </Badge>
  )
}

/** Va debajo de la tabla si algún antecedente lleva la insignia. */
export function NotaSinReglas() {
  return (
    <p className="text-sm text-muted-foreground">
      El sistema no avisará por los antecedentes marcados «Sin reglas de alerta». Compruébelos usted antes
      de administrar un medicamento.
    </p>
  )
}
