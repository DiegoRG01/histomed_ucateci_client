import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { PlusIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { PageHeader } from '@/components/shared/PageHeader'
import { PaginationBar } from '@/components/shared/Pagination'
import { formatFechaHora } from '@/lib/fechas'
import { useVisitas } from '../hooks/use-visitas'
import { ESTADO_VISITA_LABELS, esVisitaAbierta } from '../labels'
import { leerId } from '../leer-id'
import type { FiltroEstadoVisita, VisitaResumen } from '../types'

/** Parámetros de la URL: `estado` (EN_ATENCION si falta) y `pagina` (desde 0, como en el servidor). */
const PARAM_ESTADO = 'estado'
const PARAM_PAGINA = 'pagina'

const FILTRO_POR_DEFECTO: FiltroEstadoVisita = 'EN_ATENCION'

const FILTROS: { valor: FiltroEstadoVisita; etiqueta: string }[] = [
  { valor: 'EN_ATENCION', etiqueta: ESTADO_VISITA_LABELS.EN_ATENCION },
  { valor: 'EN_ESPERA', etiqueta: ESTADO_VISITA_LABELS.EN_ESPERA },
  { valor: 'ATENDIDO', etiqueta: ESTADO_VISITA_LABELS.ATENDIDO },
  { valor: 'CANCELADO', etiqueta: ESTADO_VISITA_LABELS.CANCELADO },
  { valor: 'TODAS', etiqueta: 'Todas' },
]

function leerEstado(valor: string | null): FiltroEstadoVisita {
  return FILTROS.find((filtro) => filtro.valor === valor)?.valor ?? FILTRO_POR_DEFECTO
}

function aParametros(estado: FiltroEstadoVisita, pagina: number): Record<string, string> {
  return {
    ...(estado !== FILTRO_POR_DEFECTO && { [PARAM_ESTADO]: estado }),
    ...(pagina > 0 && { [PARAM_PAGINA]: String(pagina) }),
  }
}

const columns: Column<VisitaResumen>[] = [
  { header: 'Fecha', cell: (row) => formatFechaHora(row.fechaHora) },
  { header: 'Estudiante', cell: (row) => row.estudianteNombreCompleto },
  { header: 'Matrícula', cell: (row) => row.estudianteMatricula },
  {
    header: 'Estado',
    cell: (row) => (
      <Badge variant={esVisitaAbierta(row.estadoVisita) ? 'default' : 'outline'}>
        {ESTADO_VISITA_LABELS[row.estadoVisita]}
      </Badge>
    ),
  },
  { header: 'Atendida por', cell: (row) => row.atendidoPor || '—' },
]

/**
 * Visitas por estado (RF-03). Solo identifica al estudiante: el motivo y la atención se leen al abrir la
 * visita, donde la bitácora registra de quién son (RNF-07, RF-08).
 */
export function VisitaListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const estado = leerEstado(searchParams.get(PARAM_ESTADO))
  const pagina = leerId(searchParams.get(PARAM_PAGINA)) ?? 0
  const { data, isPending, isError, error, refetch, isFetching } = useVisitas(estado, pagina)

  // Al finalizar visitas la lista encoge: una página que ya no existe se vería como «no hay visitas».
  if (data && data.totalPages > 0 && pagina >= data.totalPages) {
    const ultima = new URLSearchParams(aParametros(estado, data.totalPages - 1))
    return <Navigate to={{ search: ultima.toString() }} replace />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Visitas"
        action={
          <Button asChild>
            <Link to="/visitas/nueva">
              <PlusIcon /> Registrar visita
            </Link>
          </Button>
        }
      />

      <div className="max-w-xs space-y-2">
        <Label htmlFor="filtro-estado-visita">Estado</Label>
        <Select
          value={estado}
          onValueChange={(valor) => setSearchParams(aParametros(leerEstado(valor), 0), { replace: true })}
        >
          <SelectTrigger id="filtro-estado-visita" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FILTROS.map((filtro) => (
              <SelectItem key={filtro.valor} value={filtro.valor}>
                {filtro.etiqueta}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isError ? (
        <ErrorCarga
          error={error}
          contexto="No se pudieron cargar las visitas"
          onReintentar={() => void refetch()}
          reintentando={isFetching}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={data?.content ?? []}
            isLoading={isPending}
            emptyMessage="No hay visitas en este estado. Pulse «Registrar visita» para registrar una."
            rowActions={(row) => (
              <Button variant="link" size="sm" className="px-0" asChild>
                <Link
                  to={`/visitas/${row.id}`}
                  aria-label={`Abrir la visita de ${row.estudianteNombreCompleto}`}
                >
                  Abrir
                </Link>
              </Button>
            )}
          />
          <PaginationBar
            page={data?.number ?? 0}
            totalPages={data?.totalPages ?? 0}
            onPageChange={(nueva) => setSearchParams(aParametros(estado, nueva), { replace: true })}
          />
        </>
      )}
    </div>
  )
}
