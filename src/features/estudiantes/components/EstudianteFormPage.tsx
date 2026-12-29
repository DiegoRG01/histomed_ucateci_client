import type { ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { FileTextIcon, InfoIcon } from 'lucide-react'

import { PageHeader } from '@/components/shared/PageHeader'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { MensajePagina } from '@/components/shared/MensajePagina'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Skeleton } from '@/components/ui/skeleton'
import { isApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/form-errors'
import { useEstudiantes } from '../hooks/use-estudiantes'
import type { EstudianteResponse } from '../types'
import { IdentificacionTab } from './IdentificacionTab'
import { HistoriaClinicaTab } from './HistoriaClinicaTab'

const PESTANA_IDENTIFICACION = 'identificacion'
const PESTANA_HISTORIA = 'historia-clinica'
type Pestana = typeof PESTANA_IDENTIFICACION | typeof PESTANA_HISTORIA

/**
 * Registro y edición del estudiante en dos pestañas: «Identificación» e «Historia clínica»
 * (RF-01). La pestaña activa va en la URL (`?tab=historia-clinica`), así que «Editar historia
 * clínica» abre directamente la segunda.
 */
export function EstudianteFormPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const parsedId = id ? Number(id) : undefined
  const estudianteIdFromUrl =
    parsedId !== undefined && Number.isInteger(parsedId) && parsedId > 0 ? parsedId : undefined

  const {
    data: estudianteData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useEstudiantes.useGetById(estudianteIdFromUrl)

  // Solo el de la dirección: en «Registrar estudiante» no puede quedar el que se registró antes.
  const estudiante = estudianteIdFromUrl ? (estudianteData ?? null) : null
  const estudianteId = estudiante?.id
  const historiaHabilitada = estudianteId !== undefined

  const pestanaPedida: Pestana =
    searchParams.get('tab') === PESTANA_HISTORIA ? PESTANA_HISTORIA : PESTANA_IDENTIFICACION
  const pestanaActiva: Pestana = historiaHabilitada ? pestanaPedida : PESTANA_IDENTIFICACION

  function cambiarPestana(valor: string) {
    const siguiente = new URLSearchParams(searchParams)
    if (valor === PESTANA_HISTORIA) siguiente.set('tab', PESTANA_HISTORIA)
    else siguiente.delete('tab')
    setSearchParams(siguiente, { replace: true })
  }

  function handleGuardado(result: EstudianteResponse) {
    if (!estudianteIdFromUrl) {
      // Siguiente paso del flujo (D5, D6): registrar los datos críticos. Sus datos ya están en la caché.
      navigate(`/estudiantes/${result.id}/editar?tab=${PESTANA_HISTORIA}`, { replace: true })
    }
  }

  if (id !== undefined && estudianteIdFromUrl === undefined) {
    return <Navigate to="/estudiantes" replace />
  }

  const titulo = estudianteIdFromUrl ? 'Editar historia clínica' : 'Registrar estudiante'

  if (estudianteIdFromUrl && !estudianteData) {
    if (isLoading) {
      return (
        <div className="space-y-6">
          <PageHeader title={titulo} />
          <Skeleton className="h-64 w-full" />
        </div>
      )
    }
    // Sin los datos no se muestra el formulario: vacío, registraría a otro estudiante.
    const noExiste = isApiError(error) && error.status === 404
    return (
      <div className="space-y-6">
        <PageHeader title={titulo} />
        <MensajePagina
          titulo={
            noExiste ? 'No se encontró al estudiante' : 'No se pudo abrir la historia clínica para editarla'
          }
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
      <PageHeader
        title={titulo}
        action={
          estudianteId !== undefined ? (
            <Button variant="outline" asChild>
              <Link to={`/estudiantes/${estudianteId}`}>
                <FileTextIcon /> Ver historia clínica
              </Link>
            </Button>
          ) : undefined
        }
      />
      {estudiante && (
        <p className="-mt-4 text-sm text-muted-foreground">
          {estudiante.nombre} {estudiante.apellido} · Matrícula {estudiante.matricula}
        </p>
      )}
      {/* Falló una actualización: los datos anteriores siguen y no se borra lo que se está escribiendo. */}
      {isError && (
        <ErrorCarga
          error={error}
          contexto="No se pudieron volver a cargar los datos del estudiante"
          onReintentar={() => void refetch()}
          reintentando={isFetching}
        />
      )}

      {/* La página no se desmonta al pasar de un estudiante a otro (Atrás, buscador). Con la clave, lo
          escrito para uno nunca queda en los formularios del otro. */}
      <Tabs key={estudianteId} value={pestanaActiva} onValueChange={cambiarPestana}>
        <TabsList>
          <TabsTrigger value={PESTANA_IDENTIFICACION}>Identificación</TabsTrigger>
          <BloqueableTabsTrigger value={PESTANA_HISTORIA} habilitado={historiaHabilitada}>
            Historia clínica
          </BloqueableTabsTrigger>
        </TabsList>

        <TabsContent value={PESTANA_IDENTIFICACION}>
          <IdentificacionTab estudiante={estudiante} onGuardado={handleGuardado} />
        </TabsContent>

        <TabsContent value={PESTANA_HISTORIA}>
          {estudiante && (
            <HistoriaClinicaTab
              estudianteId={estudiante.id}
              grupoSanguineo={estudiante.grupoSanguineo}
              onIrAIdentificacion={() => cambiarPestana(PESTANA_IDENTIFICACION)}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

function BloqueableTabsTrigger({
  value,
  habilitado,
  children,
}: {
  value: string
  habilitado: boolean
  children: ReactNode
}) {
  if (habilitado) {
    return <TabsTrigger value={value}>{children}</TabsTrigger>
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex flex-1">
          <TabsTrigger value={value} disabled className="w-full gap-1">
            {children}
            <InfoIcon className="size-3.5" />
          </TabsTrigger>
        </span>
      </TooltipTrigger>
      <TooltipContent>
        Guarde primero la identificación del estudiante para registrar su historia clínica.
      </TooltipContent>
    </Tooltip>
  )
}
