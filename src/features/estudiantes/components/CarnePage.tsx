import { Link, useParams } from 'react-router-dom'
import { FileTextIcon, QrCodeIcon } from 'lucide-react'

import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { PageHeader } from '@/components/shared/PageHeader'
import { MensajePagina } from '@/components/shared/MensajePagina'
import { Button } from '@/components/ui/button'
import { isApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/form-errors'
import { useCarne } from '../hooks/use-datos-criticos'
import { DatosCriticosPanel, DatosCriticosSkeleton } from './DatosCriticosPanel'

/**
 * Destino del QR del carné de emergencia (valor agregado). Exige una sesión de enfermería (la ruta
 * lleva RoleGuard y el backend lo vuelve a comprobar) y cada apertura queda en la bitácora.
 * Muestra el mismo panel de datos críticos que la historia clínica.
 */
export function CarnePage() {
  const { token } = useParams<{ token: string }>()
  const { data, isLoading, isError, error, refetch, isFetching } = useCarne(token)

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Carné de emergencia" />
        <DatosCriticosSkeleton />
      </div>
    )
  }

  const invalido = !token || (isApiError(error) && (error.status === 404 || error.status === 400))
  if (!data || invalido) {
    return (
      <div className="space-y-6">
        <PageHeader title="Carné de emergencia" />
        <MensajePagina
          icono={<QrCodeIcon className="size-10" />}
          titulo={invalido ? 'El carné no es válido' : 'No se pudo abrir el carné'}
          descripcion={
            invalido
              ? 'El código QR no corresponde a ningún carné vigente: puede que se haya generado uno nuevo o que el estudiante esté desactivado. Busque al estudiante por nombre o matrícula en Estudiantes para ver sus datos críticos.'
              : getErrorMessage(error)
          }
          acciones={
            <>
              {!invalido && (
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
      <PageHeader
        title="Carné de emergencia"
        action={
          <Button variant="outline" asChild>
            <Link to={`/estudiantes/${data.estudianteId}`}>
              <FileTextIcon /> Ver historia clínica
            </Link>
          </Button>
        }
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
      <DatosCriticosPanel
        datos={data}
        sugerenciaSinContactos="Regístrelos desde la historia clínica del estudiante."
        sinActualizar={isError}
      />
    </div>
  )
}
