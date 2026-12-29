import { useEffect, useRef, useState } from 'react'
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
import { ContactoForm, type ContactoFormValues } from '@/features/estudiantes/components/ContactoForm'
import { contactoSchema } from '@/features/estudiantes/contacto-schema'
import type { ContactoEstudianteResponse } from '@/features/estudiantes/types'
import { useEnPantalla } from '@/hooks/use-en-pantalla'
import { recordarCuenta } from '@/lib/auth-token'
import { getErrorMessage, mapApiErrorToForm } from '@/lib/form-errors'
import { textoListaVacia } from '@/lib/lista-vacia'
import { useEliminarMiContacto, useGuardarMiContacto, useMisContactos } from '../hooks/use-mi-historia'

const CAMPOS = ['nombre', 'telefono', 'email', 'parentesco', 'esPrincipal'] as const

const FORM_DEFAULT_VALUES: ContactoFormValues = {
  nombre: '',
  telefono: '',
  email: '',
  parentesco: '',
  esPrincipal: false,
}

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

/**
 * Contactos de emergencia propios: lo único que el estudiante puede cambiar (RF-10, B8). El último no se puede
 * eliminar; el servidor también lo impide. Póngale `key={estudianteId}`: lo escrito es de ese estudiante.
 */
export function MisContactosSection({ estudianteId }: { estudianteId: number }) {
  const { data, isPending, isError, error, refetch, isFetching } = useMisContactos(estudianteId)
  const guardar = useGuardarMiContacto()
  const eliminar = useEliminarMiContacto()
  const enPantalla = useEnPantalla()

  const [editing, setEditing] = useState<ContactoEstudianteResponse | null>(null)
  const form = useForm<ContactoFormValues>({
    resolver: zodResolver(contactoSchema),
    defaultValues: FORM_DEFAULT_VALUES,
  })

  const contactos = data ?? []
  // Hasta que el servidor responde no se cambia el formulario: la respuesta borraría lo escrito entretanto.
  const ocupado = guardar.isPending || eliminar.isPending

  // Al bloquear el formulario, el navegador le quita el foco: se devuelve al terminar, para seguir con el teclado.
  const foco = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (guardar.isPending) return
    if (document.activeElement === document.body) foco.current?.focus()
    foco.current = null
  }, [guardar.isPending])

  function editar(row: ContactoEstudianteResponse) {
    setEditing(row)
    // El formulario está por encima de la tabla: en un teléfono, el cambio quedaría fuera de la vista. Va antes de
    // `reset`, que olvida los campos hasta que se vuelven a dibujar.
    form.setFocus('nombre')
    form.reset({
      nombre: row.contactoNombre,
      telefono: row.contactoTelefono,
      email: row.contactoEmail ?? '',
      parentesco: row.parentesco ?? '',
      esPrincipal: row.esPrincipal,
    })
  }

  function cancelEdit() {
    setEditing(null)
    form.reset(FORM_DEFAULT_VALUES)
  }

  async function onSubmit(values: ContactoFormValues) {
    foco.current = document.activeElement as HTMLElement | null
    // Si al responder ya entró otro estudiante, no se le muestra el resultado de este.
    const mismaCuenta = recordarCuenta()
    try {
      await guardar.mutateAsync({
        id: editing?.id,
        body: {
          nombre: values.nombre.trim(),
          telefono: values.telefono.trim(),
          email: values.email.trim() || undefined,
          parentesco: values.parentesco.trim() || undefined,
          esPrincipal: values.esPrincipal,
        },
      })
      if (!mismaCuenta()) return
      toast.success(editing ? 'Contacto de emergencia actualizado' : 'Contacto de emergencia agregado')
      cancelEdit()
    } catch (error) {
      if (!mismaCuenta()) return
      // Si ya se salió de la página, no hay formulario donde mostrar los errores de cada campo.
      if (enPantalla.current) mapApiErrorToForm(error, form.setError, CAMPOS)
      else toast.error(getErrorMessage(error, 'No se pudo guardar el contacto de emergencia'))
    }
  }

  async function onEliminar(row: ContactoEstudianteResponse) {
    const mismaCuenta = recordarCuenta()
    try {
      await eliminar.mutateAsync(row.id)
      if (!mismaCuenta()) return
      if (editing?.id === row.id) cancelEdit()
      toast.success('Contacto de emergencia eliminado')
    } catch (error) {
      if (!mismaCuenta()) return
      toast.error(getErrorMessage(error, 'No se pudo eliminar el contacto de emergencia'))
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {editing ? `Editar contacto: ${editing.contactoNombre}` : 'Mis contactos de emergencia'}
        </CardTitle>
        <CardDescription>
          El dispensario los llamará si usted tiene una emergencia. El principal es al que se llama primero; solo puede
          haber uno.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {isError && (
          <ErrorCarga
            error={error}
            contexto={
              data
                ? 'No se pudieron actualizar sus contactos de emergencia'
                : 'No se pudieron cargar sus contactos de emergencia'
            }
            onReintentar={() => void refetch()}
            reintentando={isFetching}
          />
        )}
        {/* Si falló y no hay lista, no se sabe qué está registrado: no se ofrece agregar. */}
        {(isPending || data !== undefined) && (
          <>
            <fieldset disabled={ocupado} className="min-w-0">
              <ContactoForm
                form={form}
                onSubmit={onSubmit}
                onCancel={cancelEdit}
                isPending={guardar.isPending}
                mode={editing ? 'editar' : 'crear'}
              />
            </fieldset>

            {/* Una lista vacía ya leída no se conserva si falla la actualización: ya no se sabe si es cierta. */}
            {(!isError || contactos.length > 0) && (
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
                      disabled={ocupado}
                      onClick={() => editar(row)}
                    >
                      <PencilIcon />
                    </Button>
                    {contactos.length > 1 && (
                      <ConfirmDeleteDialog
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Eliminar el contacto ${row.contactoNombre}`}
                            disabled={guardar.isPending}
                          >
                            <Trash2Icon />
                          </Button>
                        }
                        title="Eliminar contacto de emergencia"
                        description={`¿Desea quitar a «${row.contactoNombre}» de sus contactos de emergencia?`}
                        onConfirm={() => void onEliminar(row)}
                        isPending={eliminar.isPending}
                        confirmLabel="Eliminar"
                        pendingLabel="Eliminando…"
                      />
                    )}
                  </div>
                )}
              />
            )}
            {contactos.length === 1 && (
              <p className="text-sm text-muted-foreground">
                Este es su único contacto de emergencia. Para eliminarlo, agregue otro primero.
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
