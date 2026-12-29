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
import { getErrorMessage, mapApiErrorToForm } from '@/lib/form-errors'
import { textoListaVacia } from '@/lib/lista-vacia'
import { useCondicionesPreexistentes } from '../hooks/use-condiciones-preexistentes'
import { useCondicionesPreexistentesCatalogo } from '../hooks/use-catalogos-clinicos'
import type {
  CondicionPreexistenteEstudianteRequest,
  CondicionPreexistenteEstudianteResponse,
} from '../types'
import {
  CondicionPreexistenteForm,
  type CondicionPreexistenteFormValues,
} from './CondicionPreexistenteForm'
import { InsigniaSinReglas, NotaSinReglas } from './SinReglas'

const esquema = z.object({
  condicionId: z
    .number()
    .min(
      1,
      'Seleccione la condición en la lista. Si no aparece, avise a la persona responsable del dispensario para que se agregue.',
    ),
})

const CAMPOS = ['condicionId'] as const

const FORM_DEFAULT_VALUES: CondicionPreexistenteFormValues = { condicionId: 0 }

/** Lo que decide la aptitud para donar: el ajuste del estudiante, si lo hay; si no, el catálogo. */
function impideDonar(row: CondicionPreexistenteEstudianteResponse): boolean {
  return Boolean(row.impideDonacionOverride ?? row.impideDonacionSangre)
}

type CondicionesPreexistentesSectionProps = {
  estudianteId: number
}

/** Condiciones preexistentes (D-12): sustituye a «Enfermedades» y «Condiciones físicas». */
export function CondicionesPreexistentesSection({ estudianteId }: CondicionesPreexistentesSectionProps) {
  const hooks = useCondicionesPreexistentes(estudianteId)
  const { data, isPending, isError, error, refetch, isFetching } = hooks.useList()
  const createMutation = hooks.useCreate()
  const updateMutation = hooks.useUpdate()
  const removeMutation = hooks.useRemove()
  const catalogo = useCondicionesPreexistentesCatalogo()

  const [editing, setEditing] = useState<CondicionPreexistenteEstudianteResponse | null>(null)

  const form = useForm<CondicionPreexistenteFormValues>({
    resolver: zodResolver(esquema),
    defaultValues: FORM_DEFAULT_VALUES,
  })

  const registradas = data ?? []
  const condicionIdsExcluidas = registradas
    .filter((c) => c.id !== editing?.id)
    .map((c) => c.condicionId)

  const columns: Column<CondicionPreexistenteEstudianteResponse>[] = [
    {
      header: 'Condición',
      cell: (row) => (
        <div className="space-y-1">
          <p>
            {row.condicionNombre}
            {row.esCronica ? <span className="text-muted-foreground"> · crónica</span> : null}
          </p>
          {row.sinReglas === true && <InsigniaSinReglas />}
        </div>
      ),
    },
    {
      header: 'Impide donar sangre',
      cell: (row) =>
        impideDonar(row) ? (
          <Badge variant="outline" className="border-warning bg-warning/10 text-foreground">
            Sí
          </Badge>
        ) : (
          <Badge variant="outline">No</Badge>
        ),
    },
  ]

  function cancelEdit() {
    setEditing(null)
    form.reset(FORM_DEFAULT_VALUES)
  }

  async function onSubmit(values: CondicionPreexistenteFormValues) {
    // La interfaz no edita la fecha de diagnóstico ni el ajuste de donación: al editar se conservan,
    // pero solo si sigue siendo la misma condición. Si se elige otra del catálogo, esos datos eran
    // de la anterior y no se trasladan (el ajuste de donación cambiaría la aptitud para donar).
    const mismaCondicion = editing !== null && editing.condicionId === values.condicionId
    const body: CondicionPreexistenteEstudianteRequest = {
      condicionId: values.condicionId,
      fechaDiagnostico: mismaCondicion ? editing.fechaDiagnostico : null,
      impideDonacionOverride: mismaCondicion ? editing.impideDonacionOverride : null,
    }
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, body })
        toast.success('Condición preexistente actualizada')
      } else {
        await createMutation.mutateAsync(body)
        toast.success('Condición preexistente agregada a la historia clínica')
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
          {editing ? `Editar condición: ${editing.condicionNombre}` : 'Condiciones preexistentes'}
        </CardTitle>
        <CardDescription>
          Enfermedades crónicas y condiciones físicas del estudiante, elegidas del catálogo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {isError && (
          <ErrorCarga
            error={error}
            contexto="No se pudieron cargar las condiciones preexistentes"
            onReintentar={() => void refetch()}
            reintentando={isFetching}
          />
        )}
        {/* Si falló y no hay lista, no se sabe qué está registrado: no se ofrece agregar. */}
        {(isPending || data !== undefined) && (
          <>
            <CondicionPreexistenteForm
              form={form}
              onSubmit={onSubmit}
              onCancel={cancelEdit}
              isPending={createMutation.isPending || updateMutation.isPending}
              catalogo={catalogo.data}
              errorCatalogo={
                catalogo.isError && (
                  <ErrorCarga
                    error={catalogo.error}
                    contexto="No se pudo cargar el catálogo de condiciones preexistentes"
                    onReintentar={() => void catalogo.refetch()}
                    reintentando={catalogo.isFetching}
                  />
                )
              }
              condicionIdsExcluidas={condicionIdsExcluidas}
              editando={editing !== null}
            />

            <DataTable
              columns={columns}
              data={registradas}
              isLoading={isPending}
              emptyMessage={textoListaVacia({ isFetching, isError }, 'Sin condiciones preexistentes registradas.')}
              rowActions={(row) => (
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Editar la condición ${row.condicionNombre}`}
                    onClick={() => {
                      setEditing(row)
                      form.reset({ condicionId: row.condicionId })
                    }}
                  >
                    <PencilIcon />
                  </Button>
                  <ConfirmDeleteDialog
                    trigger={
                      <Button variant="ghost" size="icon-xs" aria-label={`Eliminar la condición ${row.condicionNombre}`}>
                        <Trash2Icon />
                      </Button>
                    }
                    title="Eliminar condición preexistente"
                    description={`¿Desea eliminar «${row.condicionNombre}» de la historia clínica?`}
                    onConfirm={() =>
                      removeMutation.mutate(row.id, {
                        onSuccess: () => {
                          if (editing?.id === row.id) cancelEdit()
                          toast.success('Condición preexistente eliminada de la historia clínica')
                        },
                        onError: (error) =>
                          toast.error(getErrorMessage(error, 'No se pudo eliminar la condición preexistente')),
                      })
                    }
                    isPending={removeMutation.isPending}
                    confirmLabel="Eliminar"
                    pendingLabel="Eliminando…"
                  />
                </div>
              )}
            />
            {registradas.some((c) => c.sinReglas === true) && <NotaSinReglas />}
          </>
        )}
      </CardContent>
    </Card>
  )
}
