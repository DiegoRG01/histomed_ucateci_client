import { useState, type ReactNode } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { BanIcon, FileTextIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { MensajePagina } from '@/components/shared/MensajePagina'
import { PageHeader } from '@/components/shared/PageHeader'
import { DatosCriticosPanel, DatosCriticosSkeleton } from '@/features/estudiantes/components/DatosCriticosPanel'
import { useDatosCriticos } from '@/features/estudiantes/hooks/use-datos-criticos'
import { isApiError } from '@/lib/api-client'
import { formatFechaHora } from '@/lib/fechas'
import { getErrorMessage } from '@/lib/form-errors'
import {
  useAdministracionesDeVisita,
  useAtenderVisita,
  useCancelarVisita,
  useVisita,
} from '../hooks/use-visitas'
import { ESTADO_VISITA_LABELS, ESTADO_VISITA_VARIANTES, esVisitaAbierta } from '../labels'
import { leerId } from '../leer-id'
import type { PasoAtencion } from '../pasos-atencion'
import type { EstadoVisita, Visita } from '../types'
import { AdministracionesVisitaCard } from './AdministracionesVisitaCard'
import { AtencionBrindadaForm } from './AtencionBrindadaForm'
import { PasosAtencion } from './PasosAtencion'

/** Qué hacer según el estado de la visita (RNF-10, D6). */
const SIGUIENTE_PASO: Record<EstadoVisita, string> = {
  EN_ESPERA: 'La visita está registrada. Pulse «Comenzar la atención» para continuar.',
  EN_ATENCION:
    'Administre un medicamento si corresponde y, al terminar, escriba la atención brindada para finalizar la visita.',
  ATENDIDO: 'Visita finalizada.',
  CANCELADO:
    'Esta visita está cancelada y no admite cambios. Si el estudiante necesita atención, registre una visita nueva.',
}

function pasoDe(estado: EstadoVisita, hayTexto: boolean): PasoAtencion {
  if (estado === 'EN_ESPERA') return 'registrar'
  if (estado === 'EN_ATENCION') return hayTexto ? 'finalizar' : 'administrar'
  return 'terminado'
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground uppercase">{etiqueta}</dt>
      <dd className="text-sm font-medium break-words whitespace-pre-wrap">{children}</dd>
    </div>
  )
}

type VisitaDetalleProps = {
  visita: Visita
  /** Aviso de que no se pudo actualizar la visita; va junto a las acciones, que dependen de su estado. */
  errorActualizar: ReactNode
}

function VisitaDetalle({ visita, errorActualizar }: VisitaDetalleProps) {
  const estado = visita.estadoVisita
  const [hayTexto, setHayTexto] = useState(false)
  const datos = useDatosCriticos(visita.estudianteId)
  const administraciones = useAdministracionesDeVisita(visita.id)
  const atender = useAtenderVisita()
  const cancelar = useCancelarVisita()

  // Con medicamentos administrados no se puede cancelar; si no se sabe, tampoco se ofrece.
  const puedeCancelar =
    esVisitaAbierta(estado) &&
    administraciones.isSuccess &&
    administraciones.data.totalElements === 0

  async function comenzarAtencion() {
    try {
      await atender.mutateAsync(visita.id)
    } catch (error) {
      toast.error(getErrorMessage(error, 'No se pudo comenzar la atención'))
    }
  }

  async function cancelarVisita() {
    try {
      await cancelar.mutateAsync(visita.id)
      toast.success('Visita cancelada')
    } catch (error) {
      toast.error(getErrorMessage(error, 'No se pudo cancelar la visita'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Visita"
        action={
          puedeCancelar && (
            <ConfirmDeleteDialog
              trigger={
                <Button variant="outline" disabled={cancelar.isPending}>
                  <BanIcon /> Cancelar visita
                </Button>
              }
              title="Cancelar visita"
              description={`¿Desea cancelar la visita de ${visita.estudianteNombreCompleto}? Una visita cancelada no admite cambios.`}
              onConfirm={() => void cancelarVisita()}
              isPending={cancelar.isPending}
              cancelLabel="Volver"
              confirmLabel="Cancelar visita"
              pendingLabel="Cancelando…"
            />
          )
        }
      />

      {estado !== 'CANCELADO' && <PasosAtencion pasoActual={pasoDe(estado, hayTexto)} />}

      {datos.isError && (
        <ErrorCarga
          error={datos.error}
          contexto={
            datos.data ? 'No se pudieron actualizar los datos críticos' : 'No se pudieron cargar los datos críticos'
          }
          onReintentar={() => void datos.refetch()}
          reintentando={datos.isFetching}
        />
      )}
      {datos.data && (
        <DatosCriticosPanel
          datos={datos.data}
          sugerenciaSinContactos="Regístrelos desde la historia clínica del estudiante."
          sinActualizar={datos.isError || datos.failureCount > 0}
        />
      )}
      {datos.isPending && <DatosCriticosSkeleton />}

      <Card className="gap-4">
        <CardHeader>
          <CardTitle>Datos de la visita</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Dato etiqueta="Estudiante">{visita.estudianteNombreCompleto}</Dato>
            <Dato etiqueta="Matrícula">{visita.estudianteMatricula}</Dato>
            <Dato etiqueta="Fecha">{formatFechaHora(visita.fechaHora)}</Dato>
            <Dato etiqueta="Motivo de la visita">{visita.motivoConsulta}</Dato>
            <Dato etiqueta="Estado">
              <Badge variant={ESTADO_VISITA_VARIANTES[estado]}>
                {ESTADO_VISITA_LABELS[estado]}
              </Badge>
            </Dato>
            <Dato etiqueta="Atendida por">{visita.atendidoPor || '—'}</Dato>
          </dl>
        </CardContent>
      </Card>

      <AdministracionesVisitaCard visita={visita} />

      <Card className="gap-4">
        <CardHeader>
          <CardTitle>{estado === 'ATENDIDO' ? 'Atención brindada' : 'Paso siguiente'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {errorActualizar}
          {estado === 'ATENDIDO' && (
            <p className="text-sm break-words whitespace-pre-wrap">{visita.atencionBrindada || '—'}</p>
          )}
          {/* Siempre montado: al cambiar el estado, el lector de pantalla anuncia el paso siguiente. */}
          <p role="status" className="text-sm text-muted-foreground">
            {SIGUIENTE_PASO[estado]}
          </p>
          {estado === 'EN_ESPERA' && (
            <Button onClick={() => void comenzarAtencion()} disabled={atender.isPending}>
              {atender.isPending ? 'Comenzando…' : 'Comenzar la atención'}
            </Button>
          )}
          {estado === 'EN_ATENCION' && (
            <AtencionBrindadaForm visitaId={visita.id} onEscribir={setHayTexto} />
          )}
          {estado === 'ATENDIDO' && (
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link to={`/estudiantes/${visita.estudianteId}`}>
                  <FileTextIcon /> Ver historia clínica
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/visitas/nueva">Registrar otra visita</Link>
              </Button>
            </div>
          )}
          {estado === 'CANCELADO' && (
            <Button asChild>
              <Link to={`/visitas/nueva?estudiante=${visita.estudianteId}`}>Registrar visita nueva</Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function CargaVisita({ visitaId }: { visitaId: number }) {
  const { data, isPending, isError, error, refetch, isFetching } = useVisita(visitaId)

  if (data) {
    return (
      <VisitaDetalle
        visita={data}
        // Falló una actualización: la visita anterior sigue y no se borra lo que se está escribiendo.
        errorActualizar={
          isError && (
            <ErrorCarga
              error={error}
              contexto="No se pudo actualizar la visita"
              onReintentar={() => void refetch()}
              reintentando={isFetching}
            />
          )
        }
      />
    )
  }

  if (isPending) {
    return (
      <div className="space-y-6">
        <PageHeader title="Visita" />
        <DatosCriticosSkeleton />
      </div>
    )
  }

  const noExiste = isApiError(error) && error.status === 404
  return (
    <div className="space-y-6">
      <PageHeader title="Visita" />
      <MensajePagina
        titulo={noExiste ? 'No se encontró la visita' : 'No se pudo abrir la visita'}
        descripcion={
          noExiste
            ? 'La visita no existe o fue desactivada. Búsquela en Visitas o en la historia clínica del estudiante.'
            : getErrorMessage(error)
        }
        acciones={
          <>
            {!noExiste && (
              <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
                Reintentar
              </Button>
            )}
            <Button asChild>
              <Link to="/visitas">Ir a Visitas</Link>
            </Button>
          </>
        }
      />
    </div>
  )
}

/**
 * Detalle de la visita (RF-03): los datos críticos primero y, debajo, lo que toca hacer según su estado,
 * hasta finalizarla o cancelarla.
 */
export function VisitaDetallePage() {
  const { id } = useParams<{ id: string }>()
  const visitaId = leerId(id)

  if (visitaId === undefined) {
    return <Navigate to="/visitas" replace />
  }

  // La clave reinicia el texto escrito al pasar de una visita a otra sin salir de la página.
  return <CargaVisita key={visitaId} visitaId={visitaId} />
}
