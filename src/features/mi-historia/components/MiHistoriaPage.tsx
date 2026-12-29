import type { ReactNode } from 'react'

import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { MensajePagina } from '@/components/shared/MensajePagina'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import {
  DatosCriticosPanel,
  DatosCriticosSkeleton,
} from '@/features/estudiantes/components/DatosCriticosPanel'
import { isApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/form-errors'
import { useMiHistoria } from '../hooks/use-mi-historia'
import { MisContactosSection } from './MisContactosSection'
import { MisVisitasSection } from './MisVisitasSection'

/** Portal del estudiante (RF-10): consulta su historia y solo cambia sus contactos de emergencia (B8). */
export function MiHistoriaPage() {
  const { data, isPending, isError, error, failureCount, refetch, isFetching } = useMiHistoria()
  // 409: la cuenta no está vinculada. Repetir la petición no lo arregla.
  const sinVincular = isApiError(error) && error.status === 409

  let contenido: ReactNode
  if (data && !sinVincular) {
    contenido = (
      <>
        {/* Falló una actualización: lo que ya se sabía, como una alergia grave, sigue a la vista. */}
        {isError && (
          <ErrorCarga
            error={error}
            contexto="No se pudieron actualizar los datos críticos"
            onReintentar={() => void refetch()}
            reintentando={isFetching}
          />
        )}
        <DatosCriticosPanel
          datos={data}
          sugerenciaSinContactos="Agregue al menos uno más abajo."
          sinActualizar={isError || failureCount > 0}
        />
        <p className="text-sm text-muted-foreground">
          Si algún dato clínico no es correcto, avise al personal de enfermería.
        </p>
        {/* La clave descarta lo escrito y la página si la cuenta pasa a otro registro sin salir de aquí. */}
        <MisContactosSection key={`contactos-${data.estudianteId}`} estudianteId={data.estudianteId} />
        <MisVisitasSection key={`visitas-${data.estudianteId}`} estudianteId={data.estudianteId} />
      </>
    )
  } else if (isPending) {
    contenido = <DatosCriticosSkeleton />
  } else {
    contenido = (
      <MensajePagina
        titulo={sinVincular ? 'Su historia clínica no está disponible' : 'No se pudo abrir su historia clínica'}
        descripcion={getErrorMessage(error)}
        acciones={
          sinVincular ? undefined : (
            <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
              Reintentar
            </Button>
          )
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Mi historia clínica" />
      {contenido}
    </div>
  )
}
