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
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { getErrorMessage, mapApiErrorToForm } from '@/lib/form-errors'
import type { ApiError } from '@/lib/api-client'
import {
  useTiposMedicamento,
  useCreateTipoMedicamento,
  useUpdateTipoMedicamento,
  useRemoveTipoMedicamento,
} from '../hooks/useTiposMedicamento'
import type { TipoMedicamento } from '../types'

const schema = z.object({
  nombre: z.string().trim().min(1, 'Escriba el nombre del tipo de medicamento (por ejemplo, «Analgésico»).'),
})

type FormValues = z.infer<typeof schema>

export function TipoMedicamentoListPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<TipoMedicamento | null>(null)

  const { data, isLoading } = useTiposMedicamento()
  const createMutation = useCreateTipoMedicamento()
  const updateMutation = useUpdateTipoMedicamento()
  const removeMutation = useRemoveTipoMedicamento()

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { nombre: '' },
  })

  const columns: Column<TipoMedicamento>[] = [
    { header: 'Nombre', cell: (row) => row.nombre },
    {
      header: 'Estado',
      cell: (row) => (
        <Badge variant={row.activo ? 'default' : 'secondary'}>
          {row.activo ? 'Activo' : 'Inactivo'}
        </Badge>
      ),
    },
  ]

  function openCreate() {
    setEditing(null)
    form.reset({ nombre: '' })
    setDialogOpen(true)
  }

  function openEdit(row: TipoMedicamento) {
    setEditing(row)
    form.reset({ nombre: row.nombre })
    setDialogOpen(true)
  }

  async function onSubmit(values: FormValues) {
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, body: values })
        toast.success('Tipo de medicamento actualizado')
      } else {
        await createMutation.mutateAsync(values)
        toast.success('Tipo de medicamento creado')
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
        title="Tipos de medicamento"
        action={
          <Button onClick={openCreate}>
            <PlusIcon className="size-4" />
            Nuevo tipo
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={data ?? []}
        isLoading={isLoading}
        emptyMessage="No hay tipos de medicamento. Pulse «Nuevo tipo» para registrar el primero."
        rowActions={(row) => (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => openEdit(row)}
            >
              <PencilIcon />
            </Button>
            <ConfirmDeleteDialog
              trigger={
                <Button variant="ghost" size="icon-xs">
                  <Trash2Icon />
                </Button>
              }
              title="Desactivar tipo de medicamento"
              description={`¿Desactivar «${row.nombre}»? Ya no aparecerá al crear artículos de inventario.`}
              onConfirm={() =>
                removeMutation.mutate(row.id, {
                  onSuccess: () => toast.success('Tipo de medicamento desactivado'),
                  onError: (error) =>
                    toast.error(getErrorMessage(error, 'No se pudo desactivar el tipo de medicamento')),
                })
              }
              isPending={removeMutation.isPending}
            />
          </div>
        )}
      />

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? 'Editar tipo de medicamento' : 'Nuevo tipo de medicamento'}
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
              {...form.register('nombre')}
              placeholder="Por ejemplo, Analgésico"
            />
            {form.formState.errors.nombre && (
              <p className="text-sm text-destructive">{form.formState.errors.nombre.message}</p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        </form>
      </FormDialog>
    </div>
  )
}