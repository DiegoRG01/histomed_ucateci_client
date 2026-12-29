import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownToLineIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { esResultadoIncierto } from '@/features/visitas/resultado-incierto'
import { useEnPantalla } from '@/hooks/use-en-pantalla'
import { isApiError } from '@/lib/api-client'
import { formatFechaHora } from '@/lib/fechas'
import { getErrorMessage } from '@/lib/form-errors'
import { useDecidirRequisicion } from '../hooks/use-requisiciones'
import { DECIDIDA_POR, ESTADO_ORDEN_LABELS, ESTADO_ORDEN_VARIANTES } from '../labels'
import type { DecisionOrden, DetalleOrden, OrdenRequisicion } from '../types'
import { MotivoRechazoForm } from './MotivoRechazoForm'

const ACCION: Record<DecisionOrden['accion'], string> = {
  aprobar: 'aprobar',
  rechazar: 'rechazar',
  recibir: 'marcar como recibida',
}

const HECHO: Record<DecisionOrden['accion'], string> = {
  aprobar: 'aprobada',
  rechazar: 'rechazada',
  recibir: 'recibida',
}

const articulo: Column<DetalleOrden> = {
  header: 'Artículo',
  cell: (row) => <span className="break-words whitespace-normal">{row.insumoNombre}</span>,
}
const pedida: Column<DetalleOrden> = { header: 'Cantidad pedida', cell: (row) => row.cantidadPedida }
const recibida: Column<DetalleOrden> = { header: 'Cantidad recibida', cell: (row) => row.cantidadRecibida }

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground uppercase">{etiqueta}</dt>
      <dd className="text-sm font-medium break-words whitespace-pre-wrap">{children}</dd>
    </div>
  )
}

type RequisicionDetalleProps = {
  orden: OrdenRequisicion
  /** La requisición como quedó en el servidor tras la decisión. */
  onCambio: (orden: OrdenRequisicion) => void
  /** Otra persona ya decidió: lo que se ve aquí no es lo actual. */
  onConflicto: () => void
  /** No se sabe si la decisión se guardó: solo la lista puede decirlo. */
  onSinRespuesta: () => void
}

/**
 * Detalle de una requisición, con lo que permiten los roles de la cuenta. Recibirla no mueve el saldo (contratos §8): se
 * dice antes de confirmar y después, con el enlace para registrar la entrada solo si alguno de ellos puede abrirlo.
 */
export function RequisicionDetalle({ orden, onCambio, onConflicto, onSinRespuesta }: RequisicionDetalleProps) {
  const decide = usePermiso('requisicionesAprobar')
  const registraEntradas = usePermiso('inventarioGestionar')
  const enPantalla = useEnPantalla()
  const decidir = useDecidirRequisicion()
  const [rechazando, setRechazando] = useState(false)

  const { estado } = orden
  const decididaPor = orden.aprobadoPor && DECIDIDA_POR[estado]

  async function guardar(decision: DecisionOrden) {
    const nueva = await decidir.mutateAsync(decision)
    toast.success(`Requisición N.º ${nueva.id} ${ESTADO_ORDEN_LABELS[nueva.estado].toLowerCase()}`)
    onCambio(nueva)
  }

  function avisar(error: unknown, accion: DecisionOrden['accion']) {
    if (esResultadoIncierto(error)) {
      toast.error(
        `No se pudo saber si la requisición N.º ${orden.id} quedó ${HECHO[accion]}. Búsquela en la lista con el estado «Todas» antes de intentarlo otra vez.`,
        // Dos frases no se alcanzan a leer en el tiempo normal.
        { duration: 15_000 },
      )
      onSinRespuesta()
      return
    }
    // Con el detalle ya cerrado, el aviso dice de qué requisición es.
    const contexto = enPantalla.current ? undefined : `No se pudo ${ACCION[accion]} la requisición N.º ${orden.id}`
    toast.error(getErrorMessage(error, contexto))
    if (isApiError(error) && error.status === 409) onConflicto()
  }

  async function aprobarORecibir(accion: 'aprobar' | 'recibir') {
    try {
      await guardar({ id: orden.id, accion })
    } catch (error) {
      avisar(error, accion)
    }
  }

  async function rechazar(motivo: string) {
    try {
      await guardar({ id: orden.id, accion: 'rechazar', motivo })
    } catch (error) {
      // Lo que se puede corregir sale en el formulario; con un 409 o sin respuesta no hay nada que corregir.
      const corregible = !esResultadoIncierto(error) && !(isApiError(error) && error.status === 409)
      if (enPantalla.current && corregible) throw error
      avisar(error, 'rechazar')
    }
  }

  return (
    <div className="min-w-0 space-y-4">
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Dato etiqueta="Estado">
          <Badge variant={ESTADO_ORDEN_VARIANTES[estado]}>{ESTADO_ORDEN_LABELS[estado]}</Badge>
        </Dato>
        <Dato etiqueta="Fecha">{formatFechaHora(orden.fechaSolicitud)}</Dato>
        <Dato etiqueta="Solicitada por">{orden.solicitadoPor}</Dato>
        {estado === 'RECHAZADA' && orden.motivoRechazo && (
          <Dato etiqueta="Motivo del rechazo">{orden.motivoRechazo}</Dato>
        )}
      </dl>
      {decididaPor && <p className="text-sm break-words">{`${decididaPor} ${orden.aprobadoPor}`}</p>}

      <DataTable
        columns={estado === 'RECIBIDA' ? [articulo, pedida, recibida] : [articulo, pedida]}
        data={orden.detalles}
      />

      {estado === 'RECIBIDA' && (
        <div className="space-y-3 text-sm">
          <p>
            Recibir la requisición no cambió el saldo.{' '}
            {registraEntradas
              ? 'Si todavía no lo hizo, registre la entrada de cada artículo.'
              : 'Avise a almacén para que registre las entradas.'}
          </p>
          {registraEntradas && (
            <ul className="space-y-2">
              {orden.detalles.map((detalle) => (
                <li key={detalle.id}>
                  <Button variant="outline" size="sm" className="h-auto max-w-full py-1.5 whitespace-normal" asChild>
                    <Link to={`/inventario/movimientos?articulo=${detalle.insumoId}&registrar=entrada`}>
                      <ArrowDownToLineIcon />
                      {`Registrar entrada de ${detalle.insumoNombre}`}
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {decide && estado === 'PENDIENTE' && rechazando && (
        <MotivoRechazoForm
          etiquetaEnviar="Rechazar la requisición"
          onSubmit={rechazar}
          onCancel={() => setRechazando(false)}
        />
      )}
      {decide && estado === 'PENDIENTE' && !rechazando && (
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={() => setRechazando(true)} disabled={decidir.isPending}>
            Rechazar
          </Button>
          <ConfirmDeleteDialog
            trigger={<Button disabled={decidir.isPending}>{decidir.isPending ? 'Guardando…' : 'Aprobar'}</Button>}
            title={`Aprobar la requisición N.º ${orden.id}`}
            description="La aprobación no se puede deshacer. Cuando lleguen los artículos, almacén o administración debe marcarla como recibida."
            onConfirm={() => void aprobarORecibir('aprobar')}
            isPending={decidir.isPending}
            confirmLabel="Aprobar"
            pendingLabel="Guardando…"
            confirmVariant="default"
          />
        </div>
      )}
      {decide && estado === 'APROBADA' && (
        <div className="flex justify-end">
          <ConfirmDeleteDialog
            trigger={
              <Button disabled={decidir.isPending}>{decidir.isPending ? 'Guardando…' : 'Marcar como recibida'}</Button>
            }
            title={`Marcar como recibida la requisición N.º ${orden.id}`}
            description="Se anotará como recibida toda la cantidad pedida. Esto no cambia el saldo: almacén debe registrar una entrada por cada artículo."
            onConfirm={() => void aprobarORecibir('recibir')}
            isPending={decidir.isPending}
            confirmLabel="Marcar como recibida"
            pendingLabel="Guardando…"
            confirmVariant="default"
          />
        </div>
      )}
    </div>
  )
}
