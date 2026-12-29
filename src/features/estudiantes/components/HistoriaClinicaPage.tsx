import type { ReactNode } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeftIcon, PencilIcon } from 'lucide-react'

import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { PageHeader } from '@/components/shared/PageHeader'
import { MensajePagina } from '@/components/shared/MensajePagina'
import { Button } from '@/components/ui/button'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { AccionVisitaButton } from '@/features/visitas/components/AccionVisitaButton'
import { HistorialMedicamentosCard } from '@/features/visitas/components/HistorialMedicamentosCard'
import { HistorialVisitasCard } from '@/features/visitas/components/HistorialVisitasCard'
import { useMarcaDatosCriticos } from '@/hooks/use-cronometraje'
import { useVolver } from '@/hooks/use-volver'
import { isApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/form-errors'
import { useDatosCriticos } from '../hooks/use-datos-criticos'
import { AptitudDonacionCard } from './AptitudDonacionCard'
import { DatosCriticosPanel, DatosCriticosSkeleton } from './DatosCriticosPanel'
import { OtrosDatosHistoriaCard } from './OtrosDatosHistoriaCard'

/**
 * Historia clínica (RF-02, C1). Primero los datos críticos; debajo, las visitas y los medicamentos
 * previos (D1), la aptitud para donar (valor agregado) y el resto de la historia.
 */
export function HistoriaClinicaPage() {
  const { id } = useParams<{ id: string }>()
  const parsedId = id ? Number(id) : NaN
  const estudianteId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : undefined
  const puedeEditar = usePermiso('historiaEditar')
  const puedeVisitas = usePermiso('visitas')
  const volver = useVolver('/estudiantes')

  const { data, isLoading, isError, error, failureCount, refetch, isFetching } = useDatosCriticos(estudianteId)
  useMarcaDatosCriticos(data && !isError ? estudianteId : undefined)

  if (estudianteId === undefined) {
    return <Navigate to="/estudiantes" replace />
  }

  const acciones = (accionVisita?: ReactNode) => (
    <div className="flex flex-wrap items-center gap-2">
      {accionVisita}
      {puedeEditar && (
        <Button variant={accionVisita ? 'outline' : 'default'} asChild>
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
        <PageHeader title="Historia clínica" action={acciones()} />
        <DatosCriticosSkeleton />
      </div>
    )
  }

  const noExiste = isApiError(error) && error.status === 404
  if (!data || noExiste) {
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

  // Las visitas se piden solo con los datos críticos ya a la vista: es lo que se cronometra (criterio 6).
  return (
    <div className="space-y-6">
      <PageHeader
        title="Historia clínica"
        action={acciones(puedeVisitas && <AccionVisitaButton estudianteId={estudianteId} />)}
      />
      {/* Falló una actualización: lo que ya se sabía, como una alergia grave, sigue a la vista. */}
      {isError && (
        <ErrorCarga
          error={error}
          contexto="No se pudieron actualizar los datos críticos"
          onReintentar={() => void refetch()}
          reintentando={isFetching}
        />
      )}
      <DatosCriticosPanel datos={data} sinActualizar={isError || failureCount > 0} />
      {puedeVisitas && (
        // La clave vuelve a la primera página al pasar de un estudiante a otro sin salir de la historia.
        <>
          <HistorialVisitasCard key={`visitas-${estudianteId}`} estudianteId={estudianteId} />
          <HistorialMedicamentosCard key={`medicamentos-${estudianteId}`} estudianteId={estudianteId} />
        </>
      )}
      <AptitudDonacionCard estudianteId={estudianteId} />
      <OtrosDatosHistoriaCard estudianteId={estudianteId} />
    </div>
  )
}
