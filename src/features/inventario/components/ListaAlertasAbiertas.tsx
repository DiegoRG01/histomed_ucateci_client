import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownToLineIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { SinDatos } from '@/components/shared/SinDatos'
import { FormDialog } from '@/components/shared/FormDialog'
import { formatFechaHora } from '@/lib/fechas'
import { useAlertasAbiertas, useAtenderAlerta } from '../hooks/useAlertasExistencia'
import { ESTADO_ALERTA_LABELS } from '../labels'
import type { AtenderAlertaFormValues } from '../inventario-schemas'
import type { AlertaExistenciaMinima } from '../types'
import { AtenderAlertaForm } from './AtenderAlertaForm'

/**
 * Alertas de existencia mínima abiertas (RF-05, A6). La usan «Inicio» de almacén y la página de alertas. Atender una no
 * la quita: sigue aquí, como atendida, hasta que el servidor la resuelve.
 */
export function ListaAlertasAbiertas() {
  const { data, isLoading, isError, error, refetch, isFetching } = useAlertasAbiertas()
  const atender = useAtenderAlerta()
  const [atendiendo, setAtendiendo] = useState<AlertaExistenciaMinima | null>(null)

  async function guardar({ nota }: AtenderAlertaFormValues) {
    if (!atendiendo) return
    await atender.mutateAsync({ id: atendiendo.id, nota })
    toast.success('Alerta atendida', {
      description: `«${atendiendo.insumoNombre}» seguirá en la lista hasta que su saldo supere la existencia mínima.`,
    })
    // Si mientras se guardaba se abrió otra, su ventana sigue abierta.
    setAtendiendo((abierta) => (abierta?.id === atendiendo.id ? null : abierta))
  }

  return (
    <div className="space-y-4">
      {/* Si falla una actualización, las alertas ya leídas siguen a la vista. Una lista vacía no: ya no se sabe si es
          cierta. */}
      {isError && (
        <ErrorCarga
          error={error}
          contexto={data ? 'No se pudieron actualizar las alertas' : 'No se pudieron cargar las alertas'}
          onReintentar={() => void refetch()}
          reintentando={isFetching}
        />
      )}
      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      )}
      {data?.length === 0 && !isError && (
        <SinDatos
          tono="bien"
          mensaje="No hay alertas abiertas: ningún artículo tiene un saldo igual o inferior a su existencia mínima."
        />
      )}
      {data && data.length > 0 && (
        <ul className="space-y-4">
          {/* Por el id de la alerta: el mismo artículo puede tener otra más adelante. */}
          {data.map((alerta) => (
            <ItemAlerta key={alerta.id} alerta={alerta} onAtender={() => setAtendiendo(alerta)} />
          ))}
        </ul>
      )}

      <FormDialog
        open={atendiendo !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setAtendiendo(null)
        }}
        title="Atender la alerta"
        description={atendiendo?.insumoNombre}
      >
        {atendiendo ? (
          <AtenderAlertaForm
            key={atendiendo.id}
            // La lista se actualiza sola: el saldo que se muestra es el último leído.
            alerta={data?.find((alerta) => alerta.id === atendiendo.id) ?? atendiendo}
            onSubmit={guardar}
            onCancel={() => setAtendiendo(null)}
          />
        ) : null}
      </FormDialog>
    </div>
  )
}

function ItemAlerta({ alerta, onAtender }: { alerta: AlertaExistenciaMinima; onAtender: () => void }) {
  const pendiente = alerta.estado === 'PENDIENTE'

  return (
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div className="min-w-0 flex-1 basis-64 space-y-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <span className="min-w-0 break-words">{alerta.insumoNombre}</span>
          <Badge variant={pendiente ? 'destructive' : 'info'}>{ESTADO_ALERTA_LABELS[alerta.estado]}</Badge>
        </p>
        <p className="text-xs text-muted-foreground">
          Saldo {alerta.stockActual}
          {alerta.unidadMedida ? ` ${alerta.unidadMedida}` : ''} · Existencia mínima {alerta.stockMinimo} · Abierta el{' '}
          {formatFechaHora(alerta.fechaApertura)}
        </p>
        {alerta.estado === 'ATENDIDA' && alerta.fechaAtencion && (
          <p className="text-xs text-muted-foreground">
            {`Atendida ${alerta.atendidaPor ? `por ${alerta.atendidaPor} ` : ''}el ${formatFechaHora(alerta.fechaAtencion)}`}
          </p>
        )}
        {alerta.notaAtencion && (
          <p className="text-xs break-words text-muted-foreground">{`Nota: ${alerta.notaAtencion}`}</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {pendiente && (
          <Button size="sm" onClick={onAtender} aria-label={`Atender la alerta de ${alerta.insumoNombre}`}>
            Atender
          </Button>
        )}
        <Button variant="outline" size="sm" asChild>
          <Link
            to={`/inventario/movimientos?articulo=${alerta.insumoId}&registrar=entrada`}
            aria-label={`Registrar entrada de ${alerta.insumoNombre}`}
          >
            <ArrowDownToLineIcon className="size-4" />
            Registrar entrada
          </Link>
        </Button>
      </div>
    </li>
  )
}
