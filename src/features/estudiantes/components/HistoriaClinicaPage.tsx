import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeftIcon, PencilIcon } from 'lucide-react'

import { PageHeader } from '@/components/shared/PageHeader'
import { MensajePagina } from '@/components/shared/MensajePagina'
import { Button } from '@/components/ui/button'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { useVolver } from '@/hooks/use-volver'
import { isApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/form-errors'
import { useDatosCriticos } from '../hooks/use-datos-criticos'
import { AptitudDonacionCard } from './AptitudDonacionCard'
import { DatosCriticosPanel, DatosCriticosSkeleton } from './DatosCriticosPanel'
import { OtrosDatosHistoriaCard } from './OtrosDatosHistoriaCard'

/**
 * Historia clínica (RF-02, C1). Primero los datos críticos; debajo, la aptitud para donar (valor
 * agregado) y el resto de la historia.
 */
export function HistoriaClinicaPage() {
  const { id } = useParams<{ id: string }>()
  const parsedId = id ? Number(id) : NaN
  const estudianteId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : undefined
  const puedeEditar = usePermiso('historiaEditar')
  const volver = useVolver('/estudiantes')

  const { data, isLoading, isError, error, refetch, isFetching } = useDatosCriticos(estudianteId)

  if (estudianteId === undefined) {
    return <Navigate to="/estudiantes" replace />
  }

  const acciones = (
    <div className="flex flex-wrap items-center gap-2">
      {puedeEditar && (
        <Button asChild>
          <Link to={`/estudiantes/${estudianteId}/editar?tab=historia-clinica`}>
            <PencilIcon /> Editar historia clínica
          </Link>
        </Button>
      )}
      <Button variant="outline" onClick={volver}>
        <ArrowLeftIcon /> Volver
      </Button>
    </div>
  )

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Historia clínica" action={acciones} />
        <DatosCriticosSkeleton />
      </div>
    )
  }

  if (isError || !data) {
    const noExiste = isApiError(error) && error.status === 404
    return (
      <div className="space-y-6">
        <PageHeader title="Historia clínica" />
        <MensajePagina
          titulo={noExiste ? 'No se encontró la historia clínica' : 'No se pudo abrir la historia clínica'}
          descripcion={
            noExiste
              ? 'El estudiante no existe o fue desactivado. Búsquelo por nombre o matrícula en Estudiantes.'
              : getErrorMessage(error)
          }
          acciones={
            <>
              {!noExiste && (
                <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
                  Reintentar
                </Button>
              )}
              <Button asChild>
                <Link to="/estudiantes">Ir a Estudiantes</Link>
              </Button>
            </>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Historia clínica" action={acciones} />
      <DatosCriticosPanel datos={data} />
      <AptitudDonacionCard estudianteId={estudianteId} />
      <OtrosDatosHistoriaCard estudianteId={estudianteId} />
    </div>
  )
}
