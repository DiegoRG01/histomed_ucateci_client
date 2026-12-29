import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { formatFechaHora } from '@/lib/fechas'
import { tuvoAlertaConfirmada } from '../labels'
import type { AdministracionMedicamento } from '../types'

/** Los textos largos ocupan varias líneas: las celdas de la tabla no las permiten por defecto. */
function TextoLargo({ children }: { children: ReactNode }) {
  return <span className="block min-w-48 break-words whitespace-normal">{children}</span>
}

const columns: Column<AdministracionMedicamento>[] = [
  { header: 'Fecha', cell: (row) => formatFechaHora(row.fechaHora) },
  { header: 'Medicamento', cell: (row) => <TextoLargo>{row.medicamentoNombre}</TextoLargo> },
  { header: 'Dosis', cell: (row) => <TextoLargo>{row.dosis}</TextoLargo> },
  { header: 'Cantidad', cell: (row) => row.cantidad },
  { header: 'Administrado por', cell: (row) => row.usuario },
  {
    header: 'Alerta',
    cell: (row) =>
      tuvoAlertaConfirmada(row) ? (
        <>
          <Badge variant="destructive">Alerta confirmada</Badge>
          {row.motivoOverride && <TextoLargo>Motivo: {row.motivoOverride}</TextoLargo>}
        </>
      ) : (
        '—'
      ),
  },
]

type AdministracionesTableProps = {
  administraciones: AdministracionMedicamento[]
  isLoading: boolean
  emptyMessage: string
  /** Añade el enlace a la visita de cada administración, para el historial del estudiante. */
  enlazarVisita?: boolean
}

/** Medicamentos administrados: qué, cuándo, cuánto, por quién y si hubo una alerta confirmada (RF-04). */
export function AdministracionesTable({
  administraciones,
  isLoading,
  emptyMessage,
  enlazarVisita = false,
}: AdministracionesTableProps) {
  return (
    <DataTable
      columns={columns}
      data={administraciones}
      isLoading={isLoading}
      emptyMessage={emptyMessage}
      rowActions={
        enlazarVisita
          ? (row) => (
              <Button variant="link" size="sm" className="px-0" asChild>
                <Link
                  to={`/visitas/${row.visitaId}`}
                  aria-label={`Ver visita en la que se administró ${row.medicamentoNombre}, ${formatFechaHora(row.fechaHora)}`}
                >
                  Ver visita
                </Link>
              </Button>
            )
          : undefined
      }
    />
  )
}
