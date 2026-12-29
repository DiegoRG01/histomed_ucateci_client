import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { etiquetaTipoSangre } from '@/features/estudiantes/labels'
import { MotivoRechazoForm } from '@/features/requisiciones/components/MotivoRechazoForm'
import { esResultadoIncierto } from '@/features/visitas/resultado-incierto'
import { useEnPantalla } from '@/hooks/use-en-pantalla'
import { isApiError } from '@/lib/api-client'
import { formatFechaHora } from '@/lib/fechas'
import { getErrorMessage } from '@/lib/form-errors'
import { cn } from '@/lib/utils'
import { useCampania, useDecidirCampania } from '../hooks/use-campanias'
import { ESTADO_CAMPANIA_VARIANTES, etiquetaCampania } from '../labels'
import type { CampaniaDonacion, DecisionCampania, EstadoCampania, NotificacionCampania } from '../types'

const HECHO: Record<DecisionCampania['accion'], string> = {
  aprobar: 'aprobada',
  rechazar: 'rechazada',
  cerrar: 'cerrada',
  cancelar: 'cancelada',
}

/** Una campaña nunca vuelve atrás: de dos lecturas, la de la etapa posterior es la más reciente. */
const ETAPA: Record<EstadoCampania, number> = { SOLICITADA: 0, ABIERTA: 1, CERRADA: 2, CANCELADA: 2 }

/** Sin la dirección de correo: no hace falta para gestionar la campaña. */
const columnasNotificados: Column<NotificacionCampania>[] = [
  { header: 'Donante', cell: (row) => <span className="break-words whitespace-normal">{row.estudianteNombre}</span> },
  { header: 'Fecha', cell: (row) => formatFechaHora(row.fechaEnvio) },
  { header: 'Correo', cell: (row) => (row.exito ? 'Enviado' : 'No se pudo enviar') },
]

function Dato({ etiqueta, className, children }: { etiqueta: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn('min-w-0', className)}>
      <dt className="text-xs text-muted-foreground uppercase">{etiqueta}</dt>
      <dd className="text-sm font-medium break-words whitespace-pre-wrap">{children}</dd>
    </div>
  )
}

type DonantesNotificadosProps = {
  campania: CampaniaDonacion
  onActualizar: () => void
  actualizando: boolean
}

/**
 * El servidor avisa a los donantes uno a uno después de aprobar, y no se detiene si la campaña se cierra o se cancela:
 * lo leído puede estar a medias. Por eso siempre se puede actualizar y nunca se afirma que no se avisó a nadie.
 */
function DonantesNotificados({ campania, onActualizar, actualizando }: DonantesNotificadosProps) {
  const { estado, aprobadaPor, motivoRechazo } = campania
  const notificaciones = campania.notificaciones ?? []
  // Sin aprobar no se avisa a nadie. En una rechazada, `aprobadaPor` es quien la rechazó.
  if (estado === 'SOLICITADA' || (estado === 'CANCELADA' && (!aprobadaPor || motivoRechazo))) return null
  return (
    <section className="min-w-0 space-y-2">
      {notificaciones.length > 0 ? (
        <>
          <h3 className="text-sm font-medium">Donantes notificados</h3>
          <DataTable columns={columnasNotificados} data={notificaciones} />
        </>
      ) : (
        <p className="text-sm">
          {estado === 'ABIERTA'
            ? 'Todavía no hay donantes notificados. El envío puede tardar un momento; si sigue así, no hay donantes aptos registrados.'
            : 'No hay donantes notificados registrados. Si la campaña se cerró o se canceló mientras se enviaban los correos, pueden aparecer después.'}
        </p>
      )}
      <Button variant="outline" size="sm" onClick={onActualizar} disabled={actualizando}>
        {actualizando ? 'Actualizando…' : 'Actualizar'}
      </Button>
    </section>
  )
}

type CampaniaDetalleProps = {
  /** Fila de la lista o, si salió de ella, la campaña como quedó tras la decisión. */
  fila: CampaniaDonacion
  /** La campaña como quedó en el servidor tras la decisión. */
  onCambio: (campania: CampaniaDonacion) => void
  /** Otra persona ya decidió: lo que se ve aquí no es lo actual. */
  onConflicto: () => void
  /** No se sabe si la decisión se guardó, y este detalle no se vuelve a leer: solo la lista puede decirlo. */
  onSinRespuesta: () => void
}

/**
 * Detalle de una campaña de donación, con lo que permiten los roles de la cuenta. Sin el de enfermería no se ve ningún
 * dato del estudiante (D-05), ni aunque el servidor lo enviara: aquí solo se leen con `donacionesGestionar`. Con los de
 * enfermería y administración a la vez, nadie decide sobre la campaña que solicitó.
 */
export function CampaniaDetalle({ fila, onCambio, onConflicto, onSinRespuesta }: CampaniaDetalleProps) {
  const { user } = useAuth()
  const gestiona = usePermiso('donacionesGestionar')
  const aprueba = usePermiso('donacionesAprobar')
  const enPantalla = useEnPantalla()
  const lectura = useCampania(gestiona ? fila.id : null)
  const decidir = useDecidirCampania()
  const [rechazando, setRechazando] = useState(false)

  const { data: leida } = lectura
  // El detalle guardado puede ser anterior a la lista, por ejemplo tras un 409: de él solo vale lo que ella no trae.
  const campania =
    leida && ETAPA[leida.estado] < ETAPA[fila.estado]
      ? { ...fila, grupoSanguineo: leida.grupoSanguineo, notificaciones: leida.notificaciones }
      : (leida ?? fila)
  const { estado } = campania
  // El servidor responde 409 a quien aprueba su propia campaña: no se le ofrece.
  const esPropia = user?.username === campania.solicitadaPor
  const porRevisar = aprueba && estado === 'SOLICITADA'
  const puedeDecidir = porRevisar && !esPropia
  const puedeCancelar = gestiona && (estado === 'SOLICITADA' || estado === 'ABIERTA')

  async function guardar(decision: DecisionCampania) {
    const nueva = await decidir.mutateAsync(decision)
    toast.success(`Campaña N.º ${nueva.id} ${HECHO[decision.accion]}`)
    // Aprobar y rechazar responden sin el nombre del estudiante: se conserva el de la fila.
    const { estado, fechaAprobacion, aprobadaPor, motivoRechazo } = nueva
    onCambio({ ...fila, estado, fechaAprobacion, aprobadaPor, motivoRechazo })
  }

  function avisar(error: unknown, accion: DecisionCampania['accion']) {
    if (esResultadoIncierto(error)) {
      toast.error(
        `No se pudo saber si la campaña N.º ${fila.id} quedó ${HECHO[accion]}. Búsquela en la lista con el estado «Todas» antes de intentarlo otra vez.`,
        // Dos frases no se alcanzan a leer en el tiempo normal.
        { duration: 15_000 },
      )
      // Con el rol de enfermería lo dice el propio detalle, que se vuelve a leer.
      if (!gestiona) onSinRespuesta()
      return
    }
    // Con el detalle ya cerrado, el aviso dice de qué campaña es; nunca nombra al estudiante.
    const contexto = enPantalla.current ? undefined : `No se pudo ${accion} la campaña N.º ${fila.id}`
    toast.error(getErrorMessage(error, contexto))
    if (isApiError(error) && error.status === 409) onConflicto()
  }

  async function confirmar(accion: 'aprobar' | 'cerrar' | 'cancelar') {
    try {
      await guardar({ id: fila.id, accion })
    } catch (error) {
      avisar(error, accion)
    }
  }

  async function rechazar(motivo: string) {
    try {
      await guardar({ id: fila.id, accion: 'rechazar', motivo })
    } catch (error) {
      // Lo que se puede corregir sale en el formulario; con un 409 o sin respuesta no hay nada que corregir.
      const corregible = !esResultadoIncierto(error) && !(isApiError(error) && error.status === 409)
      if (enPantalla.current && corregible) throw error
      avisar(error, 'rechazar')
    }
  }

  const guardando = (accion: DecisionCampania['accion']) => decidir.isPending && decidir.variables.accion === accion

  return (
    <div className="min-w-0 space-y-4">
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Dato etiqueta="Estado">
          <Badge variant={ESTADO_CAMPANIA_VARIANTES[campania.estado]}>{etiquetaCampania(campania)}</Badge>
        </Dato>
        <Dato etiqueta="Fecha">{formatFechaHora(campania.fechaSolicitud)}</Dato>
        {gestiona && <Dato etiqueta="Estudiante">{campania.estudianteObjetivoNombre}</Dato>}
        {gestiona && lectura.isPending && (
          <Dato etiqueta="Tipo de sangre">
            <Skeleton className="h-5 w-12" />
          </Dato>
        )}
        {gestiona && leida && (
          <Dato etiqueta="Tipo de sangre">{etiquetaTipoSangre(leida.grupoSanguineo)}</Dato>
        )}
        <Dato etiqueta="Solicitada por">{campania.solicitadaPor}</Dato>
        {campania.mensaje && (
          <Dato etiqueta="Mensaje para los donantes" className="sm:col-span-2">
            {campania.mensaje}
          </Dato>
        )}
        {campania.motivoRechazo && (
          <Dato etiqueta="Motivo del rechazo" className="sm:col-span-2">
            {campania.motivoRechazo}
          </Dato>
        )}
      </dl>
      {campania.aprobadaPor && (
        <p className="text-sm break-words">
          {`${campania.motivoRechazo ? 'Rechazada por' : 'Aprobada por'} ${campania.aprobadaPor}`}
        </p>
      )}

      {gestiona && lectura.isError && (
        <ErrorCarga
          error={lectura.error}
          contexto={
            leida
              ? 'No se pudo actualizar la campaña'
              : 'No se pudieron cargar el tipo de sangre ni los donantes notificados'
          }
          onReintentar={() => void lectura.refetch()}
          reintentando={lectura.isFetching}
        />
      )}
      {/* Tras un fallo ya no se sabe si sigue siendo cierto que no hay notificados; los ya leídos sí. */}
      {gestiona && leida && (!lectura.isError || !!leida.notificaciones?.length) && (
        <DonantesNotificados
          campania={campania}
          onActualizar={() => void lectura.refetch()}
          actualizando={lectura.isFetching}
        />
      )}

      {porRevisar && esPropia && (
        <p className="text-sm text-muted-foreground">
          Usted solicitó esta campaña. Debe revisarla otra persona de administración.
        </p>
      )}

      {puedeDecidir && rechazando ? (
        <MotivoRechazoForm
          etiquetaEnviar="Rechazar la campaña"
          onSubmit={rechazar}
          onCancel={() => setRechazando(false)}
        />
      ) : (
        (puedeCancelar || puedeDecidir) && (
          <div className="flex flex-wrap justify-end gap-2">
            {puedeCancelar && (
              <ConfirmDeleteDialog
                trigger={
                  <Button variant="outline" disabled={decidir.isPending}>
                    {guardando('cancelar') ? 'Guardando…' : 'Cancelar campaña'}
                  </Button>
                }
                title={`Cancelar la campaña N.º ${fila.id}`}
                description="No se puede deshacer."
                onConfirm={() => void confirmar('cancelar')}
                isPending={decidir.isPending}
                cancelLabel="Volver"
                confirmLabel="Cancelar campaña"
                pendingLabel="Guardando…"
              />
            )}
            {puedeCancelar && estado === 'ABIERTA' && (
              <ConfirmDeleteDialog
                trigger={
                  <Button disabled={decidir.isPending}>{guardando('cerrar') ? 'Guardando…' : 'Cerrar campaña'}</Button>
                }
                title={`Cerrar la campaña N.º ${fila.id}`}
                description="Deja de buscar donantes. No se puede reabrir."
                onConfirm={() => void confirmar('cerrar')}
                isPending={decidir.isPending}
                cancelLabel="Volver"
                confirmLabel="Cerrar campaña"
                pendingLabel="Guardando…"
                confirmVariant="default"
              />
            )}
            {puedeDecidir && (
              <>
                <Button variant="outline" onClick={() => setRechazando(true)} disabled={decidir.isPending}>
                  Rechazar
                </Button>
                <ConfirmDeleteDialog
                  trigger={
                    <Button disabled={decidir.isPending}>{guardando('aprobar') ? 'Guardando…' : 'Aprobar'}</Button>
                  }
                  title={`Aprobar la campaña N.º ${fila.id}`}
                  description="Se enviará un correo a los donantes aptos y no se puede deshacer. Hágalo solo con datos sintéticos: enfermería todavía no ha validado la compatibilidad."
                  onConfirm={() => void confirmar('aprobar')}
                  isPending={decidir.isPending}
                  confirmLabel="Aprobar"
                  pendingLabel="Guardando…"
                  confirmVariant="default"
                />
              </>
            )}
          </div>
        )
      )}
    </div>
  )
}
