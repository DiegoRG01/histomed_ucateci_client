import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod/v4'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { PencilIcon, Trash2Icon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { isApiError } from '@/lib/api-client'
import { getErrorMessage, mapApiErrorToForm } from '@/lib/form-errors'
import { textoListaVacia } from '@/lib/lista-vacia'
import { useAlergias } from '../hooks/use-alergias'
import { useAlergiasCatalogo } from '../hooks/use-catalogos-clinicos'
import { SEVERIDAD_LABELS, TIPO_ALERGIA_LABELS } from '../labels'
import type { AlergiaEstudianteRequest, AlergiaEstudianteResponse, Severidad } from '../types'
import { AlergiaForm, type AlergiaFormValues } from './AlergiaForm'
import { InsigniaSinReglas, NotaSinReglas } from './SinReglas'

const esquema = z.object({
  alergiaId: z
    .number()
    .min(
      1,
      'Seleccione la alergia en la lista. Si no aparece, avise a la persona responsable del dispensario para que se agregue.',
    ),
  severidad: z
    .enum(['', 'LEVE', 'MODERADA', 'GRAVE'])
    .refine((v) => v !== '', { message: 'Seleccione la severidad de la alergia.' }),
  medicamentoId: z.number().nullable(),
})

const CAMPOS = ['alergiaId', 'severidad', 'medicamentoId'] as const

const FORM_DEFAULT_VALUES: AlergiaFormValues = {
  alergiaId: 0,
  severidad: '',
  medicamentoId: null,
}

type AlergiasSectionProps = {
  estudianteId: number
}

/** Alergias del estudiante (RF-01, D4): se eligen del catálogo, con severidad. */
export function AlergiasSection({ estudianteId }: AlergiasSectionProps) {
  const alergiasHooks = useAlergias(estudianteId)
  const { data, isPending, isError, error, refetch, isFetching } = alergiasHooks.useList()
  const createMutation = alergiasHooks.useCreate()
  const updateMutation = alergiasHooks.useUpdate()
  const removeMutation = alergiasHooks.useRemove()
  const catalogo = useAlergiasCatalogo()

  const [editing, setEditing] = useState<AlergiaEstudianteResponse | null>(null)

  const form = useForm<AlergiaFormValues>({
    resolver: zodResolver(esquema),
    defaultValues: FORM_DEFAULT_VALUES,
  })

  const registradas = data ?? []
  const alergiaIdsExcluidas = registradas
    .filter((a) => a.id !== editing?.id)
    .map((a) => a.alergiaId)

  const columns: Column<AlergiaEstudianteResponse>[] = [
    {
      header: 'Alergia',
      cell: (row) => (
        <div className="space-y-1">
          <p>{row.alergiaNombre}</p>
          {row.sinReglas === true && <InsigniaSinReglas />}
        </div>
      ),
    },
    { header: 'Tipo', cell: (row) => TIPO_ALERGIA_LABELS[row.tipoAlergia] ?? row.tipoAlergia },
    {
      header: 'Severidad',
      cell: (row) => (
        <Badge
          variant={row.severidad === 'GRAVE' ? 'destructive' : 'outline'}
          className={row.severidad === 'GRAVE' ? undefined : 'border-destructive text-destructive'}
        >
          {SEVERIDAD_LABELS[row.severidad] ?? row.severidad}
        </Badge>
      ),
    },
    { header: 'Medicamento', cell: (row) => row.medicamentoNombre ?? '—' },
  ]

  function cancelEdit() {
    setEditing(null)
    form.reset(FORM_DEFAULT_VALUES)
  }

  async function onSubmit(values: AlergiaFormValues) {
    const body: AlergiaEstudianteRequest = {
      alergiaId: values.alergiaId,
      severidad: values.severidad as Severidad,
      ...(values.medicamentoId !== null ? { medicamentoId: values.medicamentoId } : {}),
      // La edición no toca el ajuste de donación que ya tuviera la alergia, salvo que se elija otra
      // alergia del catálogo: ese ajuste era de la anterior y no se traslada.
      ...(editing && editing.alergiaId === values.alergiaId
        ? { impideDonacionOverride: editing.impideDonacionOverride }
        : {}),
    }
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, body })
        toast.success('Alergia actualizada')
      } else {
        await createMutation.mutateAsync(body)
        toast.success('Alergia agregada a la historia clínica')
      }
      cancelEdit()
    } catch (error) {
      // El 409 de este recurso es «ya la tiene»: se corrige cambiando la alergia, no en un aviso que desaparece.
      if (isApiError(error) && error.status === 409 && !error.fieldErrors?.length) {
        form.setError('alergiaId', { message: getErrorMessage(error) })
        // La lista no ofrece las ya registradas: si llegó aquí, está atrasada y falta la que hay que editar.
        void refetch()
        return
      }
      mapApiErrorToForm(error, form.setError, CAMPOS)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{editing ? `Editar alergia: ${editing.alergiaNombre}` : 'Alergias'}</CardTitle>
        <CardDescription>
          Elija la alergia del catálogo e indique su severidad. Aparecen primero en los datos críticos.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {isError && (
          <ErrorCarga
            error={error}
            contexto="No se pudieron cargar las alergias"
            onReintentar={() => void refetch()}
            reintentando={isFetching}
          />
        )}
        {/* Si falló y no hay lista, no se sabe qué está registrado: no se ofrece agregar. */}
        {(isPending || data !== undefined) && (
          <>
            <AlergiaForm
              form={form}
              onSubmit={onSubmit}
              onCancel={cancelEdit}
              isPending={createMutation.isPending || updateMutation.isPending}
              catalogo={catalogo.data}
              errorCatalogo={
                catalogo.isError && (
                  <ErrorCarga
                    error={catalogo.error}
                    contexto="No se pudo cargar el catálogo de alergias"
                    onReintentar={() => void catalogo.refetch()}
                    reintentando={catalogo.isFetching}
                  />
                )
              }
              alergiaIdsExcluidas={alergiaIdsExcluidas}
              editando={editing !== null}
            />

            <DataTable
              columns={columns}
              data={registradas}
              isLoading={isPending}
              emptyMessage={textoListaVacia({ isFetching, isError }, 'Sin alergias registradas.')}
              rowActions={(row) => (
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Editar la alergia ${row.alergiaNombre}`}
                    onClick={() => {
                      setEditing(row)
                      form.reset({
                        alergiaId: row.alergiaId,
                        severidad: row.severidad,
                        medicamentoId: row.medicamentoId,
                      })
                    }}
                  >
                    <PencilIcon />
                  </Button>
                  <ConfirmDeleteDialog
                    trigger={
                      <Button variant="ghost" size="icon-xs" aria-label={`Eliminar la alergia ${row.alergiaNombre}`}>
                        <Trash2Icon />
                      </Button>
                    }
                    title="Eliminar alergia"
                    description={`¿Desea eliminar la alergia «${row.alergiaNombre}» de la historia clínica?`}
                    onConfirm={() =>
                      removeMutation.mutate(row.id, {
                        onSuccess: () => {
                          if (editing?.id === row.id) cancelEdit()
                          toast.success('Alergia eliminada de la historia clínica')
                        },
                        onError: (error) => toast.error(getErrorMessage(error, 'No se pudo eliminar la alergia')),
                      })
                    }
                    isPending={removeMutation.isPending}
                    confirmLabel="Eliminar"
                    pendingLabel="Eliminando…"
                  />
                </div>
              )}
            />
            {registradas.some((a) => a.sinReglas === true) && <NotaSinReglas />}
          </>
        )}
      </CardContent>
    </Card>
  )
}
