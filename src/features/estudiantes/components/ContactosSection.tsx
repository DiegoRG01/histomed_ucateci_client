import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { PencilIcon, Trash2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { getErrorMessage, mapApiErrorToForm } from '@/lib/form-errors'
import { textoListaVacia } from '@/lib/lista-vacia'
import {
  useAgregarContactoEmergencia,
  useContactosEstudiante,
} from '../hooks/use-contactos-estudiante'
import { contactoSchema } from '../contacto-schema'
import type { ContactoEstudianteResponse } from '../types'
import { ContactoForm, type ContactoFormValues } from './ContactoForm'

const CAMPOS = ['nombre', 'telefono', 'email', 'parentesco', 'esPrincipal'] as const

/** El mismo texto con que el servidor rechaza un teléfono repetido en la historia. */
const TELEFONO_REPETIDO =
  'Este estudiante ya tiene un contacto de emergencia con ese teléfono. Edítelo en lugar de ' +
  'agregarlo de nuevo, o escriba otro teléfono.'

const FORM_DEFAULT_VALUES: ContactoFormValues = {
  nombre: '',
  telefono: '',
  email: '',
  parentesco: '',
  esPrincipal: false,
}

type ContactosSectionProps = {
  estudianteId: number
}

/**
 * Contactos de emergencia (RF-01, RF-02). Todos se pueden editar (nombre, teléfono, correo,
 * parentesco y principal). El alta sigue el flujo de dos llamadas del backend.
 */
export function ContactosSection({ estudianteId }: ContactosSectionProps) {
  const contactosHooks = useContactosEstudiante(estudianteId)
  const { data, isPending, isError, error, refetch, isFetching } = contactosHooks.useList()
  const agregarMutation = useAgregarContactoEmergencia(estudianteId)
  const updateMutation = contactosHooks.useUpdate()
  const removeMutation = contactosHooks.useRemove()

  const [editing, setEditing] = useState<ContactoEstudianteResponse | null>(null)

  const form = useForm<ContactoFormValues>({
    resolver: zodResolver(contactoSchema),
    defaultValues: FORM_DEFAULT_VALUES,
  })

  const contactos = [...(data ?? [])].sort((a, b) => Number(b.esPrincipal) - Number(a.esPrincipal))

  const columns: Column<ContactoEstudianteResponse>[] = [
    {
      header: 'Nombre',
      cell: (row) => (
        <span className="inline-flex flex-wrap items-center gap-2">
          {row.contactoNombre}
          {row.esPrincipal && <Badge>Principal</Badge>}
        </span>
      ),
    },
    { header: 'Teléfono', cell: (row) => row.contactoTelefono },
    { header: 'Parentesco', cell: (row) => row.parentesco ?? '—' },
    { header: 'Correo electrónico', cell: (row) => row.contactoEmail ?? '—' },
  ]

  function cancelEdit() {
    setEditing(null)
    form.reset(FORM_DEFAULT_VALUES)
  }

  async function onSubmit(values: ContactoFormValues) {
    const email = values.email.trim() || undefined
    const parentesco = values.parentesco.trim() || undefined
    try {
      if (editing) {
        await updateMutation.mutateAsync({
          id: editing.id,
          body: {
            nombre: values.nombre.trim(),
            telefono: values.telefono.trim(),
            email,
            parentesco,
            esPrincipal: values.esPrincipal,
          },
        })
        toast.success('Contacto de emergencia actualizado')
      } else {
        // Se avisa antes de la primera llamada: si no, el contacto quedaría guardado sin historia.
        if (contactos.some((c) => c.contactoTelefono.trim() === values.telefono.trim())) {
          form.setError('telefono', { message: TELEFONO_REPETIDO }, { shouldFocus: true })
          return
        }
        await agregarMutation.mutateAsync({
          nombre: values.nombre,
          telefono: values.telefono,
          email,
          parentesco,
          esPrincipal: values.esPrincipal,
        })
        toast.success('Contacto de emergencia agregado a la historia clínica')
      }
      cancelEdit()
    } catch (error) {
      mapApiErrorToForm(error, form.setError, CAMPOS)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {editing ? `Editar contacto de emergencia: ${editing.contactoNombre}` : 'Contactos de emergencia'}
        </CardTitle>
        <CardDescription>
          Registre al menos uno. El principal es al que se llama primero; solo puede haber uno.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {isError && (
          <ErrorCarga
            error={error}
            contexto="No se pudieron cargar los contactos de emergencia"
            onReintentar={() => void refetch()}
            reintentando={isFetching}
          />
        )}
        {/* Si falló y no hay lista, no se sabe qué está registrado: no se ofrece agregar. */}
        {(isPending || data !== undefined) && (
          <>
            <ContactoForm
              form={form}
              onSubmit={onSubmit}
              onCancel={cancelEdit}
              isPending={agregarMutation.isPending || updateMutation.isPending}
              mode={editing ? 'editar' : 'crear'}
            />

            <DataTable
              columns={columns}
              data={contactos}
              isLoading={isPending}
              emptyMessage={textoListaVacia({ isFetching, isError }, 'Sin contactos de emergencia. Agregue al menos uno.')}
              rowActions={(row) => (
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Editar el contacto ${row.contactoNombre}`}
                    onClick={() => {
                      setEditing(row)
                      form.reset({
                        nombre: row.contactoNombre,
                        telefono: row.contactoTelefono,
                        email: row.contactoEmail ?? '',
                        parentesco: row.parentesco ?? '',
                        esPrincipal: row.esPrincipal,
                      })
                    }}
                  >
                    <PencilIcon />
                  </Button>
                  <ConfirmDeleteDialog
                    trigger={
                      <Button variant="ghost" size="icon-xs" aria-label={`Eliminar el contacto ${row.contactoNombre}`}>
                        <Trash2Icon />
                      </Button>
                    }
                    title="Eliminar contacto de emergencia"
                    description={`¿Desea quitar a «${row.contactoNombre}» de los contactos de emergencia del estudiante?`}
                    onConfirm={() =>
                      removeMutation.mutate(row.id, {
                        onSuccess: () => {
                          if (editing?.id === row.id) cancelEdit()
                          toast.success('Contacto de emergencia eliminado')
                        },
                        onError: (error) =>
                          toast.error(getErrorMessage(error, 'No se pudo eliminar el contacto de emergencia')),
                      })
                    }
                    isPending={removeMutation.isPending}
                    confirmLabel="Eliminar"
                    pendingLabel="Eliminando…"
                  />
                </div>
              )}
            />
          </>
        )}
      </CardContent>
    </Card>
  )
}
