import type { UseFormReturn } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'

import type { ContactoFormValues } from '../contacto-schema'

export type { ContactoFormValues }

type ContactoFormProps = {
  form: UseFormReturn<ContactoFormValues, object, ContactoFormValues>
  onSubmit: (values: ContactoFormValues) => Promise<void>
  onCancel: () => void
  isPending: boolean
  mode: 'crear' | 'editar'
}

export function ContactoForm({ form, onSubmit, onCancel, isPending, mode }: ContactoFormProps) {
  const editando = mode === 'editar'
  const errors = form.formState.errors

  return (
    <form onSubmit={form.handleSubmit((v) => onSubmit(v))} className="space-y-4" noValidate>
      <LeyendaObligatorios />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="contacto-nombre" required>
            Nombre
          </Label>
          <Input
            id="contacto-nombre"
            {...form.register('nombre')}
            placeholder="Nombre y apellido"
            autoComplete="off"
            aria-invalid={Boolean(errors.nombre)}
            aria-describedby={errors.nombre ? 'contacto-nombre-error' : undefined}
          />
          <ErrorCampo id="contacto-nombre-error" mensaje={errors.nombre?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="contacto-telefono" required>
            Teléfono
          </Label>
          <Input
            id="contacto-telefono"
            type="tel"
            inputMode="tel"
            {...form.register('telefono')}
            placeholder="Ejemplo: 809-555-0101"
            autoComplete="off"
            aria-invalid={Boolean(errors.telefono)}
            aria-describedby={errors.telefono ? 'contacto-telefono-error' : undefined}
          />
          <ErrorCampo id="contacto-telefono-error" mensaje={errors.telefono?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="contacto-email">Correo electrónico</Label>
          <Input
            id="contacto-email"
            type="email"
            {...form.register('email')}
            placeholder="Opcional"
            autoComplete="off"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'contacto-email-error' : undefined}
          />
          <ErrorCampo id="contacto-email-error" mensaje={errors.email?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="contacto-parentesco">Parentesco</Label>
          <Input
            id="contacto-parentesco"
            {...form.register('parentesco')}
            placeholder="Por ejemplo: madre, tío, tutor (opcional)"
            aria-invalid={Boolean(errors.parentesco)}
            aria-describedby={errors.parentesco ? 'contacto-parentesco-error' : undefined}
          />
          <ErrorCampo id="contacto-parentesco-error" mensaje={errors.parentesco?.message} />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="contacto-es-principal"
          checked={form.watch('esPrincipal')}
          onCheckedChange={(checked) => form.setValue('esPrincipal', checked === true)}
        />
        <Label htmlFor="contacto-es-principal" className="cursor-pointer">
          Contacto principal (se llama primero)
        </Label>
      </div>
      <ErrorCampo id="contacto-es-principal-error" mensaje={errors.esPrincipal?.message} />

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          {editando ? 'Cancelar edición' : 'Limpiar'}
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Guardando…' : editando ? 'Guardar cambios' : 'Agregar contacto'}
        </Button>
      </div>
    </form>
  )
}
