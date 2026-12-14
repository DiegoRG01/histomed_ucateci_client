import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FileTextIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog'
import { PaginationBar } from '@/components/shared/Pagination'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { getErrorMessage } from '@/lib/form-errors'
import { useEstudiantes } from '../hooks/use-estudiantes'
import { etiquetaTipoSangre } from '../labels'
import type { EstudianteResponse } from '../types'

/** Quita los espacios de los extremos y junta los internos: «Juan   Pérez» → «Juan Pérez». */
function normalizarFiltro(valor: string) {
  return valor.trim().replace(/\s+/g, ' ')
}

/**
 * Búsqueda de estudiantes por nombre, apellido o matrícula (RF-02, C2). Cada fila lleva a la
 * historia clínica del estudiante.
 */
export function EstudianteListPage() {
  const navigate = useNavigate()
  const [filtro, setFiltro] = useState('')
  const [debouncedFiltro, setDebouncedFiltro] = useState('')
  const [page, setPage] = useState(0)

  const puedeVer = usePermiso('estudiantesBuscarVer')
  const puedeRegistrar = usePermiso('estudiantesRegistrar')
  const puedeEditar = usePermiso('historiaEditar')
  const puedeDesactivar = usePermiso('estudiantesDesactivar')

  const { data, isLoading, isError, error, refetch } = useEstudiantes.useList({
    filtro: debouncedFiltro,
    page,
    size: 10,
  })
  const removeMutation = useEstudiantes.useRemove()

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedFiltro(normalizarFiltro(filtro)), 300)
    return () => clearTimeout(timeout)
  }, [filtro])

  const [prevDebouncedFiltro, setPrevDebouncedFiltro] = useState(debouncedFiltro)
  if (prevDebouncedFiltro !== debouncedFiltro) {
    setPrevDebouncedFiltro(debouncedFiltro)
    setPage(0)
  }

  function desactivar(row: EstudianteResponse) {
    removeMutation.mutate(row.id, {
      onSuccess: () => toast.success(`Estudiante desactivado: ${row.nombre} ${row.apellido}`),
      onError: (e) => toast.error(getErrorMessage(e, 'No se pudo desactivar al estudiante')),
    })
  }

  const columns: Column<EstudianteResponse>[] = [
    { header: 'Matrícula', cell: (row) => row.matricula },
    { header: 'Cédula', cell: (row) => row.cedula },
    {
      header: 'Nombre completo',
      cell: (row) =>
        puedeVer ? (
          <Link
            to={`/estudiantes/${row.id}`}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {row.nombre} {row.apellido}
          </Link>
        ) : (
          `${row.nombre} ${row.apellido}`
        ),
    },
    { header: 'Carrera', cell: (row) => row.carreraNombre },
    { header: 'Tipo de sangre', cell: (row) => etiquetaTipoSangre(row.grupoSanguineo) },
    { header: 'Seguro médico', cell: (row) => row.seguroMedicoNombre ?? '—' },
  ]

  const mensajeVacio = isError
    ? getErrorMessage(error, 'No se pudo cargar la lista de estudiantes')
    : debouncedFiltro
      ? `Ningún estudiante coincide con «${debouncedFiltro}». Revise la ortografía o busque por matrícula.`
      : 'No hay estudiantes registrados.'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Estudiantes"
        action={
          puedeRegistrar ? (
            <Button onClick={() => navigate('/estudiantes/nuevo')}>
              <PlusIcon className="size-4" />
              Registrar estudiante
            </Button>
          ) : undefined
        }
      />

      <div className="relative max-w-md">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder="Buscar por nombre, apellido o matrícula"
          aria-label="Buscar estudiantes por nombre, apellido o matrícula"
          className="pl-9"
        />
      </div>

      <DataTable
        columns={columns}
        data={data?.content ?? []}
        isLoading={isLoading}
        emptyMessage={mensajeVacio}
        rowActions={
          puedeVer || puedeEditar || puedeDesactivar
            ? (row) => (
                <div className="flex gap-1">
                  {puedeVer && (
                    <Button variant="ghost" size="icon-xs" aria-label="Ver historia clínica" title="Ver historia clínica" asChild>
                      <Link to={`/estudiantes/${row.id}`}>
                        <FileTextIcon />
                      </Link>
                    </Button>
                  )}
                  {puedeEditar && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Editar historia clínica"
                      title="Editar historia clínica"
                      onClick={() => navigate(`/estudiantes/${row.id}/editar`)}
                    >
                      <PencilIcon />
                    </Button>
                  )}
                  {puedeDesactivar && (
                    <ConfirmDeleteDialog
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Desactivar estudiante"
                          title="Desactivar estudiante"
                        >
                          <Trash2Icon />
                        </Button>
                      }
                      title="Desactivar estudiante"
                      description={`¿Desea desactivar a «${row.nombre} ${row.apellido}»? Dejará de aparecer en las búsquedas.`}
                      onConfirm={() => desactivar(row)}
                      isPending={removeMutation.isPending}
                    />
                  )}
                </div>
              )
            : undefined
        }
      />

      {isError && (
        <Button variant="outline" onClick={() => refetch()}>
          Reintentar
        </Button>
      )}

      <PaginationBar
        page={data?.number ?? 0}
        totalPages={data?.totalPages ?? 0}
        onPageChange={setPage}
      />
    </div>
  )
}
