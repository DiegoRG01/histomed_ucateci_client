import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  FileTextIcon,
  IdCardIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { PaginationBar } from '@/components/shared/Pagination'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { iniciarMedicion } from '@/lib/cronometraje'
import { getErrorMessage } from '@/lib/form-errors'
import { normalizarFiltro } from '../busqueda'
import { useEstudiantes } from '../hooks/use-estudiantes'
import type { EstudianteResumenResponse } from '../types'

/**
 * Búsqueda de estudiantes por nombre, apellido o matrícula (RF-02, C2). Cada fila lleva a la
 * historia clínica del estudiante. La lista solo identifica: sin datos de salud ni cédula (RNF-07).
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

  const { data, isPending, isError, error, refetch, isFetching } = useEstudiantes.useList({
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

  function desactivar(row: EstudianteResumenResponse) {
    removeMutation.mutate(row.id, {
      onSuccess: () => toast.success(`Estudiante desactivado: ${row.nombre} ${row.apellido}`),
      // El mensaje dice qué hacer en lugar de la baja: hay que tener tiempo de leerlo.
      onError: (e) => toast.error(getErrorMessage(e, 'No se pudo desactivar al estudiante'), { duration: 15_000 }),
    })
  }

  const columns: Column<EstudianteResumenResponse>[] = [
    { header: 'Matrícula', cell: (row) => row.matricula },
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
  ]

  const mensajeVacio = debouncedFiltro
    ? `Ningún estudiante coincide con «${debouncedFiltro}». Revise la ortografía o busque por matrícula.`
    : 'No hay estudiantes registrados.'

  function acciones(row: EstudianteResumenResponse) {
    const nombre = `${row.nombre} ${row.apellido}`
    return (
      <div className="flex gap-1">
        {puedeVer && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={`Ver historia clínica de ${nombre}`}
            title={`Ver historia clínica de ${nombre}`}
            asChild
          >
            <Link to={`/estudiantes/${row.id}`}>
              <FileTextIcon />
            </Link>
          </Button>
        )}
        {puedeEditar && (
          <>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`Editar historia clínica de ${nombre}`}
              title={`Editar historia clínica de ${nombre}`}
              onClick={() => navigate(`/estudiantes/${row.id}/editar?tab=historia-clinica`)}
            >
              <PencilIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`Editar identificación de ${nombre}`}
              title={`Editar identificación de ${nombre}`}
              onClick={() => navigate(`/estudiantes/${row.id}/editar`)}
            >
              <IdCardIcon />
            </Button>
          </>
        )}
        {puedeDesactivar && (
          <ConfirmDeleteDialog
            trigger={
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Desactivar a ${nombre}`}
                title={`Desactivar a ${nombre}`}
              >
                <Trash2Icon />
              </Button>
            }
            title="Desactivar estudiante"
            description={`¿Desea desactivar a «${nombre}»? Dejará de aparecer en las búsquedas. Si tiene visitas registradas o figura en una campaña de donación, el sistema no lo permitirá.`}
            onConfirm={() => desactivar(row)}
            isPending={removeMutation.isPending}
          />
        )}
      </div>
    )
  }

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
          onChange={(e) => {
            if (filtro === '' && e.target.value !== '') iniciarMedicion('lista')
            setFiltro(e.target.value)
          }}
          placeholder="Buscar por nombre, apellido o matrícula"
          aria-label="Buscar estudiantes por nombre, apellido o matrícula"
          className="pl-9"
        />
      </div>

      {isError && (
        <ErrorCarga
          error={error}
          contexto="No se pudo cargar la lista de estudiantes"
          onReintentar={() => void refetch()}
          reintentando={isFetching}
        />
      )}
      {(isPending || data !== undefined) && (
        <>
          <DataTable
            columns={columns}
            data={data?.content ?? []}
            isLoading={isPending}
            emptyMessage={mensajeVacio}
            rowActions={puedeVer || puedeEditar || puedeDesactivar ? acciones : undefined}
          />

          <PaginationBar
            page={data?.number ?? 0}
            totalPages={data?.totalPages ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  )
}
