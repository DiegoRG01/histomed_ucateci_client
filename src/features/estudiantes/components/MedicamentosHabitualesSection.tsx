import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod/v4'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'

import { PencilIcon, Trash2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { getErrorMessage, mapApiErrorToForm } from '@/lib/form-errors'
import { textoListaVacia } from '@/lib/lista-vacia'
import { useMedicamentosHabituales } from '../hooks/use-medicamentos-habituales'
import type { MedicamentoHabitualRequest, MedicamentoHabitualResponse } from '../types'
import {
  MedicamentoHabitualForm,
  type MedicamentoHabitualFormValues,
} from './MedicamentoHabitualForm'

const MENSAJE_MEDICAMENTO =
  'Seleccione en la lista el medicamento que el estudiante toma habitualmente.'

const medicamentoHabitualSchema = z.object({
  medicamentoId: z
    .number({ message: MENSAJE_MEDICAMENTO })
    .min(1, MENSAJE_MEDICAMENTO),
  dosis: z.string(),
  frecuencia: z.string(),
})

const FORM_DEFAULT_VALUES: MedicamentoHabitualFormValues = {
  medicamentoId: 0,
  dosis: '',
  frecuencia: '',
}

type MedicamentosHabitualesSectionProps = {
  estudianteId: number
}

export function MedicamentosHabitualesSection({ estudianteId }: MedicamentosHabitualesSectionProps) {
  const medicamentosHabitualesHooks = useMedicamentosHabituales(estudianteId)
  const { data, isPending, isError, error, refetch, isFetching } = medicamentosHabitualesHooks.useList()
  const createMutation = medicamentosHabitualesHooks.useCreate()
  const updateMutation = medicamentosHabitualesHooks.useUpdate()
  const removeMutation = medicamentosHabitualesHooks.useRemove()

  const [editing, setEditing] = useState<MedicamentoHabitualResponse | null>(null)

  const form = useForm<MedicamentoHabitualFormValues>({
    resolver: zodResolver(medicamentoHabitualSchema),
    defaultValues: FORM_DEFAULT_VALUES,
  })

  const columns: Column<MedicamentoHabitualResponse>[] = [
    { header: 'Medicamento', cell: (row) => row.medicamentoNombre },
    { header: 'Dosis', cell: (row) => row.dosis ?? '—' },
    { header: 'Frecuencia', cell: (row) => row.frecuencia ?? '—' },
  ]

  function cancelEdit() {
    setEditing(null)
    form.reset(FORM_DEFAULT_VALUES)
  }

  async function onSubmit(values: MedicamentoHabitualFormValues) {
    const body: MedicamentoHabitualRequest = {
      medicamentoId: values.medicamentoId,
      ...(values.dosis ? { dosis: values.dosis } : {}),
      ...(values.frecuencia ? { frecuencia: values.frecuencia } : {}),
    }
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, body })
        toast.success('Medicamento habitual actualizado')
      } else {
        await createMutation.mutateAsync(body)
        toast.success('Medicamento habitual agregado a la historia clínica')
      }
      setEditing(null)
      form.reset(FORM_DEFAULT_VALUES)
    } catch (error) {
      mapApiErrorToForm(error, form.setError, ['medicamentoId', 'dosis', 'frecuencia'])
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{editing ? 'Editar medicamento habitual' : 'Medicamentos habituales'}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {isError && (
          <ErrorCarga
            error={error}
            contexto="No se pudieron cargar los medicamentos habituales"
            onReintentar={() => void refetch()}
            reintentando={isFetching}
          />
        )}
        {/* Si falló y no hay lista, no se sabe qué está registrado: no se ofrece agregar. */}
        {(isPending || data !== undefined) && (
          <>
            <MedicamentoHabitualForm
              form={form}
              onSubmit={onSubmit}
              onCancel={cancelEdit}
              isPending={createMutation.isPending || updateMutation.isPending}
              editando={editing !== null}
            />

            <DataTable
              columns={columns}
              data={data ?? []}
              isLoading={isPending}
              emptyMessage={textoListaVacia({ isFetching, isError }, 'Sin medicamentos habituales registrados.')}
              rowActions={(row) => (
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Editar el medicamento habitual ${row.medicamentoNombre}`}
                    onClick={() => {
                      setEditing(row)
                      form.reset({
                        medicamentoId: row.medicamentoId,
                        dosis: row.dosis ?? '',
                        frecuencia: row.frecuencia ?? '',
                      })
                    }}
                  >
                    <PencilIcon />
                  </Button>
                  <ConfirmDeleteDialog
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Eliminar el medicamento habitual ${row.medicamentoNombre}`}
                      >
                        <Trash2Icon />
                      </Button>
                    }
                    title="Eliminar medicamento habitual"
                    description={`¿Desea eliminar «${row.medicamentoNombre}» de los medicamentos habituales del estudiante?`}
                    onConfirm={() =>
                      removeMutation.mutate(row.id, {
                        onSuccess: () => {
                          if (editing?.id === row.id) cancelEdit()
                          toast.success('Medicamento habitual eliminado de la historia clínica')
                        },
                        onError: (error) =>
                          toast.error(getErrorMessage(error, 'No se pudo eliminar el medicamento habitual')),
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
