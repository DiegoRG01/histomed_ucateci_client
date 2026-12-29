import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { etiquetaMes, periodoSchema, type Periodo } from '../periodo'

const ID_MES_FINAL = 'reporte-mes-final'

type PeriodoFormProps = {
  /** Meses que se pueden elegir, del más reciente al más antiguo. */
  meses: string[]
  /** Periodo que se está viendo, o el que se propone. Si cambia (por ejemplo, con «Atrás»), el formulario lo sigue. */
  inicial: Periodo
  generando: boolean
  onGenerar: (periodo: Periodo) => void
}

/** Elección del periodo de los reportes (RF-09), por meses enteros. */
export function PeriodoForm({ meses, inicial, generando, onGenerar }: PeriodoFormProps) {
  const form = useForm<Periodo>({ resolver: zodResolver(periodoSchema), values: inicial })
  const { errors, isSubmitted } = form.formState
  const desde = useWatch({ control: form.control, name: 'desde' })
  const hasta = useWatch({ control: form.control, name: 'hasta' })

  function elegir(campo: keyof Periodo, mes: string) {
    form.setValue(campo, mes, { shouldDirty: true })
    // Los dos a la vez: el error sale en «Mes final» aunque se corrija con «Mes inicial».
    if (isSubmitted) void form.trigger()
  }

  return (
    <form
      onSubmit={form.handleSubmit(onGenerar, () => document.getElementById(ID_MES_FINAL)?.focus())}
      className="space-y-4"
      noValidate
    >
      <LeyendaObligatorios />

      <div className="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectorMes
          id="reporte-mes-inicial"
          etiqueta="Mes inicial"
          meses={meses}
          valor={desde}
          onCambio={(mes) => elegir('desde', mes)}
        />
        <SelectorMes
          id={ID_MES_FINAL}
          etiqueta="Mes final"
          meses={meses}
          valor={hasta}
          onCambio={(mes) => elegir('hasta', mes)}
          error={errors.hasta?.message}
        />
      </div>

      {/* No se desactiva mientras genera: perdería el foco del teclado. */}
      <Button type="submit">{generando ? 'Generando…' : 'Generar reporte'}</Button>
    </form>
  )
}

function SelectorMes({ id, etiqueta, meses, valor, onCambio, error }: {
  id: string
  etiqueta: string
  meses: string[]
  valor: string
  onCambio: (mes: string) => void
  error?: string
}) {
  const idError = `${id}-error`
  return (
    <div className="space-y-2">
      <Label htmlFor={id} required>
        {etiqueta}
      </Label>
      <Select value={valor} onValueChange={onCambio}>
        <SelectTrigger
          id={id}
          className="w-full"
          aria-invalid={!!error}
          aria-describedby={error ? idError : undefined}
        >
          <SelectValue placeholder="Seleccione un mes" />
        </SelectTrigger>
        <SelectContent>
          {meses.map((mes) => (
            <SelectItem key={mes} value={mes}>
              {etiquetaMes(mes)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <ErrorCampo id={idError} mensaje={error} />
    </div>
  )
}
