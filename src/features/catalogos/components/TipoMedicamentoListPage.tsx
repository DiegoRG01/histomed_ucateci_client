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
  useTiposMedicamento,
  useCreateTipoMedicamento,
  useUpdateTipoMedicamento,
  useRemoveTipoMedicamento,
} from '../hooks/useTiposMedicamento'
import type { TipoMedicamento } from '../types'

const schema = z.object({
  nombre: z.string().trim().min(1, 'Escriba el nombre del grupo terapéutico (por ejemplo, «Analgésico»).'),
})

type FormValues = z.infer<typeof schema>

/** Grupos terapéuticos: así se llaman en pantalla los tipos del catálogo /tipos-medicamento (RF-04, C4). */
export function TipoMedicamentoListPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<TipoMedicamento | null>(null)

  const { data, isPending, isError, error, refetch, isFetching } = useTiposMedicamento()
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
          {row.activo ? 'Activo' : 'Desactivado'}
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
        toast.success('Grupo terapéutico actualizado')
      } else {
        await createMutation.mutateAsync(values)
        toast.success('Grupo terapéutico creado')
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
        title="Grupos terapéuticos"
        action={
          <Button onClick={openCreate}>
            <PlusIcon className="size-4" />
            Nuevo grupo terapéutico
          </Button>
        }
      />

      {isError && (
        <ErrorCarga
          error={error}
          contexto="No se pudieron cargar los grupos terapéuticos"
          onReintentar={() => void refetch()}
          reintentando={isFetching}
        />
      )}
      {(isPending || data !== undefined) && (
        <DataTable
          columns={columns}
          data={data ?? []}
          isLoading={isPending}
          emptyMessage="No hay grupos terapéuticos. Pulse «Nuevo grupo terapéutico» para registrar el primero."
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
                title="Desactivar grupo terapéutico"
                description={`¿Desactivar «${row.nombre}»? Ya no se podrá elegir al clasificar medicamentos.`}
                onConfirm={() =>
                  removeMutation.mutate(row.id, {
                    onSuccess: () => toast.success('Grupo terapéutico desactivado'),
                    onError: (error) =>
                      toast.error(getErrorMessage(error, 'No se pudo desactivar el grupo terapéutico')),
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
        title={editing ? 'Editar grupo terapéutico' : 'Nuevo grupo terapéutico'}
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
              placeholder="Por ejemplo, Analgésico"
            />
            <ErrorCampo id="nombre-error" mensaje={form.formState.errors.nombre?.message} />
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
                  : 'Crear grupo'}
            </Button>
          </div>
        </form>
      </FormDialog>
    </div>
  )
}