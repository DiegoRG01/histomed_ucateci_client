import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import type { DatosCriticosResponse } from '@/features/estudiantes/types'
import { mostrarErrorServidor } from '@/features/inventario/form-utils'
import { formatFecha } from '@/lib/fechas'
import { visitaSchema, type VisitaFormValues } from '../visita-schemas'
import { AvisoEnvio } from './AvisoEnvio'

type VisitaFormProps = {
  /** Estudiante de la visita: se muestra, no se vuelve a pedir (D2). */
  datos: DatosCriticosResponse
  /** La visita se está guardando o ya se guardó: el botón no se vuelve a activar mientras se abre. */
  guardando: boolean
  /** Por qué no se puede registrar todavía. El motivo escrito se conserva. */
  impedimento?: string
  /** Cómo terminó el envío anterior: con una alerta sin confirmar o sin saber si se registró. */
  aviso: string | null
  /** Registra la visita; si el servidor la rechaza, debe lanzar el error para mostrarlo aquí. */
  onSubmit: (values: VisitaFormValues) => Promise<void>
}

/** Registro de la visita (RF-03): solo se escribe el motivo; el estudiante y la fecha ya se conocen (D2). */
export function VisitaForm({ datos, guardando, impedimento, aviso, onSubmit }: VisitaFormProps) {
  const [hoy] = useState(() => new Date())
  const form = useForm<VisitaFormValues>({
    resolver: zodResolver(visitaSchema),
    defaultValues: { motivoConsulta: '' },
  })
  const { errors, isSubmitting } = form.formState
  const ocupado = isSubmitting || guardando

  async function enviar(values: VisitaFormValues) {
    form.clearErrors('root.servidor')
    try {
      await onSubmit(values)
    } catch (error) {
      mostrarErrorServidor(error, form, ['motivoConsulta'])
    }
  }

  return (
    <form onSubmit={form.handleSubmit(enviar)} className="space-y-4" noValidate>
      <LeyendaObligatorios />

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground uppercase">Estudiante</dt>
          <dd className="text-sm font-medium break-words">
            {datos.nombreCompleto} · Matrícula {datos.matricula}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground uppercase">Fecha</dt>
          <dd className="text-sm font-medium">
            Hoy, {formatFecha(hoy)}. Se registra automáticamente al guardar.
          </dd>
        </div>
      </dl>

      <div className="space-y-2">
        <Label htmlFor="visita-motivo" required>
          Motivo de la visita
        </Label>
        <Textarea
          id="visita-motivo"
          // Si llega una alerta, se confirma lo que se envió. Con `disabled` el campo perdería el foco.
          readOnly={ocupado}
          aria-invalid={!!errors.motivoConsulta}
          aria-describedby={errors.motivoConsulta ? 'visita-motivo-error' : undefined}
          {...form.register('motivoConsulta')}
        />
        <ErrorCampo id="visita-motivo-error" mensaje={errors.motivoConsulta?.message} />
      </div>

      {aviso && <AvisoEnvio texto={aviso} />}
      {errors.root?.servidor?.message ? (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.servidor.message}
        </p>
      ) : null}

      {impedimento ? <p className="text-sm text-muted-foreground">{impedimento}</p> : null}

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={ocupado || Boolean(impedimento)}
          // detail > 1: segundo clic de un doble clic, que repetiría un envío que quizá se guardó.
          onClick={(evento) => {
            if (evento.detail > 1) evento.preventDefault()
          }}
        >
          {ocupado ? 'Guardando…' : 'Registrar visita'}
        </Button>
      </div>
    </form>
  )
}
