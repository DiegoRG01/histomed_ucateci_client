import type { UseFormReturn } from 'react-hook-form'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'

type MedicoReferenciaFormValues = {
  nombre: string
  especialidad: string
  telefono: string
  hospitalClinica: string
}

export type { MedicoReferenciaFormValues }

type MedicoReferenciaFormProps = {
  form: UseFormReturn<MedicoReferenciaFormValues, object, MedicoReferenciaFormValues>
  onSubmit: (values: MedicoReferenciaFormValues) => Promise<void>
  isPending: boolean
}

/** aria-invalid y el vínculo con el mensaje de error del campo. */
function aria(id: string, error?: string) {
  return { 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-error` : undefined }
}

export function MedicoReferenciaForm({ form, onSubmit, isPending }: MedicoReferenciaFormProps) {
  const errors = form.formState.errors
  return (
    <form onSubmit={form.handleSubmit((v) => onSubmit(v as MedicoReferenciaFormValues))} className="space-y-4" noValidate>
      <LeyendaObligatorios />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="medico-nombre" required>
            Nombre
          </Label>
          <Input
            id="medico-nombre"
            {...form.register('nombre')}
            placeholder="Nombre y apellido del médico"
            {...aria('medico-nombre', errors.nombre?.message)}
          />
          <ErrorCampo id="medico-nombre-error" mensaje={errors.nombre?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="medico-especialidad">Especialidad</Label>
          <Input
            id="medico-especialidad"
            {...form.register('especialidad')}
            placeholder="Opcional; por ejemplo, Medicina interna"
            {...aria('medico-especialidad', errors.especialidad?.message)}
          />
          <ErrorCampo id="medico-especialidad-error" mensaje={errors.especialidad?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="medico-telefono">Teléfono</Label>
          <Input
            id="medico-telefono"
            type="tel"
            inputMode="tel"
            {...form.register('telefono')}
            placeholder="Opcional; por ejemplo, 809-555-0101"
            {...aria('medico-telefono', errors.telefono?.message)}
          />
          <ErrorCampo id="medico-telefono-error" mensaje={errors.telefono?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="medico-hospital">Hospital o clínica</Label>
          <Input
            id="medico-hospital"
            {...form.register('hospitalClinica')}
            placeholder="Opcional"
            {...aria('medico-hospital', errors.hospitalClinica?.message)}
          />
          <ErrorCampo id="medico-hospital-error" mensaje={errors.hospitalClinica?.message} />
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Guardando…' : 'Guardar médico de referencia'}
        </Button>
      </div>
    </form>
  )
}
