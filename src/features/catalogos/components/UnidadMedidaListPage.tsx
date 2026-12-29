import { useState } from 'react'
import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod/v4'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  DataTable,
  type Column,
} from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { FormDialog } from '@/components/shared/FormDialog'
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { getErrorMessage, mapApiErrorToForm } from '@/lib/form-errors'
import type { ApiError } from '@/lib/api-client'
import {
  useUnidadesMedida,
  useCreateUnidadMedida,
  useUpdateUnidadMedida,
  useRemoveUnidadMedida,
} from '../hooks/useUnidadesMedida'
import type { UnidadMedida } from '../types'

const schema = z.object({
  nombre: z.string().trim().min(1, 'Escriba el nombre de la unidad (por ejemplo, «Tableta»).'),
  abreviatura: z.string().trim().min(1, 'Escriba la abreviatura (por ejemplo, «tab»).'),
  descripcion: z.string().trim(),
})

type FormValues = z.infer<typeof schema>

export function UnidadMedidaListPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<UnidadMedida | null>(null)

  const { data, isPending, isError, error, refetch, isFetching } = useUnidadesMedida()
  const createMutation = useCreateUnidadMedida()
  const updateMutation = useUpdateUnidadMedida()
  const removeMutation = useRemoveUnidadMedida()

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { nombre: '', abreviatura: '', descripcion: '' },
  })

  const columns: Column<UnidadMedida>[] = [
    { header: 'Nombre', cell: (row) => row.nombre },
    { header: 'Abreviatura', cell: (row) => row.abreviatura },
    { header: 'Descripción', cell: (row) => row.descripcion },
    {
      header: 'Estado',
      cell: (row) => (
        <Badge variant={row.activo ? 'default' : 'secondary'}>
          {row.activo ? 'Activo' : 'Desactivado'}
        </Badge>
      ),
    },
  ]

  function openCreate() {
    setEditing(null)
    form.reset({ nombre: '', abreviatura: '', descripcion: '' })
    setDialogOpen(true)
  }

  function openEdit(row: UnidadMedida) {
    setEditing(row)
    form.reset({ nombre: row.nombre, abreviatura: row.abreviatura, descripcion: row.descripcion ?? '' })
    setDialogOpen(true)
  }

  async function onSubmit(values: FormValues) {
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, body: values })
        toast.success('Unidad de medida actualizada')
      } else {
        await createMutation.mutateAsync(values)
        toast.success('Unidad de medida creada')
      }
      setDialogOpen(false)
      form.reset()
    } catch (error) {
      mapApiErrorToForm(error as ApiError, form.setError)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Unidades de medida"
        action={
          <Button onClick={openCreate}>
            <PlusIcon className="size-4" />
            Nueva unidad
          </Button>
        }
      />

      {isError && (
        <ErrorCarga
          error={error}
          contexto="No se pudieron cargar las unidades de medida"
          onReintentar={() => void refetch()}
          reintentando={isFetching}
        />
      )}
      {(isPending || data !== undefined) && (
        <DataTable
          columns={columns}
          data={data ?? []}
          isLoading={isPending}
          emptyMessage="No hay unidades de medida. Pulse «Nueva unidad» para registrar la primera."
          rowActions={(row) => (
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Editar ${row.nombre}`}
                onClick={() => openEdit(row)}
              >
                <PencilIcon />
              </Button>
              <ConfirmDeleteDialog
                trigger={
                  <Button variant="ghost" size="icon-xs" aria-label={`Desactivar ${row.nombre}`}>
                    <Trash2Icon />
                  </Button>
                }
                title="Desactivar unidad de medida"
                description={`¿Desactivar la unidad «${row.nombre}»? Ya no aparecerá al crear artículos de inventario.`}
                onConfirm={() =>
                  removeMutation.mutate(row.id, {
                    onSuccess: () => toast.success('Unidad de medida desactivada'),
                    onError: (error) =>
                      toast.error(getErrorMessage(error, 'No se pudo desactivar la unidad de medida')),
                  })
                }
                isPending={removeMutation.isPending}
              />
            </div>
          )}
        />
      )}

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? 'Editar unidad de medida' : 'Nueva unidad de medida'}
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <LeyendaObligatorios />
          <div className="space-y-2">
            <Label htmlFor="nombre" required>
              Nombre
            </Label>
            <Input
              id="nombre"
              aria-invalid={!!form.formState.errors.nombre}
              aria-describedby={form.formState.errors.nombre ? 'nombre-error' : undefined}
              {...form.register('nombre')}
              placeholder="Por ejemplo, Tableta"
            />
            <ErrorCampo id="nombre-error" mensaje={form.formState.errors.nombre?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="abreviatura" required>
              Abreviatura
            </Label>
            <Input
              id="abreviatura"
              aria-invalid={!!form.formState.errors.abreviatura}
              aria-describedby={form.formState.errors.abreviatura ? 'abreviatura-error' : undefined}
              {...form.register('abreviatura')}
              placeholder="Por ejemplo, tab"
            />
            <ErrorCampo id="abreviatura-error" mensaje={form.formState.errors.abreviatura?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="descripcion">Descripción (opcional)</Label>
            <Input
              id="descripcion"
              aria-invalid={!!form.formState.errors.descripcion}
              aria-describedby={form.formState.errors.descripcion ? 'descripcion-error' : undefined}
              {...form.register('descripcion')}
            />
            <ErrorCampo id="descripcion-error" mensaje={form.formState.errors.descripcion?.message} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending
                ? 'Guardando…'
                : editing
                  ? 'Guardar cambios'
                  : 'Crear unidad'}
            </Button>
          </div>
        </form>
      </FormDialog>
    </div>
  )
}
