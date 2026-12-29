import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { mostrarErrorServidor } from '@/features/inventario/form-utils'
import { useEnPantalla } from '@/hooks/use-en-pantalla'
import { isApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/form-errors'
import { useFinalizarVisita } from '../hooks/use-visitas'
import { CLAVES_VISITA } from '../query-keys'
import { esResultadoIncierto } from '../resultado-incierto'
import { atencionSchema, type AtencionFormValues } from '../visita-schemas'

type AtencionBrindadaFormProps = {
  visitaId: number
  /** Avisa de si hay texto escrito: decide el paso de la atención que se marca. */
  onEscribir: (hayTexto: boolean) => void
}

/** Atención brindada, que cierra la visita (RF-03). Un rechazo del servidor nunca borra el texto escrito. */
export function AtencionBrindadaForm({ visitaId, onEscribir }: AtencionBrindadaFormProps) {
  const qc = useQueryClient()
  const finalizar = useFinalizarVisita()
  const actualizando = useIsFetching({ queryKey: CLAVES_VISITA.visita(visitaId), exact: true }) > 0
  const enPantalla = useEnPantalla()
  const [conflicto, setConflicto] = useState(false)
  const form = useForm<AtencionFormValues>({
    resolver: zodResolver(atencionSchema),
    defaultValues: { atencionBrindada: '' },
  })
  const { errors, isSubmitting } = form.formState

  async function enviar(values: AtencionFormValues) {
    form.clearErrors('root.servidor')
    setConflicto(false)
    try {
      await finalizar.mutateAsync({ id: visitaId, body: values })
      toast.success('Visita finalizada')
    } catch (error) {
      if (!enPantalla.current) {
        toast.error(getErrorMessage(error, 'No se pudo finalizar la visita'), {
          description: esResultadoIncierto(error)
            ? 'Abra la visita y compruebe si quedó finalizada antes de repetir.'
            : 'La atención que escribió no se guardó. Abra la visita para ver su estado actual.',
        })
        return
      }
      mostrarErrorServidor(error, form, ['atencionBrindada'])
      setConflicto(isApiError(error) && error.status === 409)
    }
  }

  return (
    <form onSubmit={form.handleSubmit(enviar)} className="space-y-4" noValidate>
      <LeyendaObligatorios />

      <div className="space-y-2">
        <Label htmlFor="visita-atencion" required>
          Atención brindada
        </Label>
        <Textarea
          id="visita-atencion"
          aria-invalid={!!errors.atencionBrindada}
          aria-describedby={errors.atencionBrindada ? 'visita-atencion-error' : undefined}
          {...form.register('atencionBrindada', {
            onChange: (e) => onEscribir(e.target.value.trim() !== ''),
          })}
        />
        <ErrorCampo id="visita-atencion-error" mensaje={errors.atencionBrindada?.message} />
      </div>

      {errors.root?.servidor?.message ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {errors.root.servidor.message}
          </p>
          {conflicto && (
            <>
              <p className="text-sm text-muted-foreground">
                Si la visita ya está cerrada, al ver su estado actual se quita este texto: cópielo antes si lo
                necesita.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={actualizando}
                onClick={() =>
                  void qc.invalidateQueries({ queryKey: CLAVES_VISITA.visita(visitaId), exact: true })
                }
              >
                Ver el estado actual
              </Button>
            </>
          )}
        </div>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Finalizar visita'}
        </Button>
      </div>
    </form>
  )
}
