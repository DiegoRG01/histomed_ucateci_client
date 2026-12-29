import { useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { PlusIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { FormDialog } from '@/components/shared/FormDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { PaginationBar } from '@/components/shared/Pagination'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { leerId } from '@/features/visitas/leer-id'
import { useEnPantalla } from '@/hooks/use-en-pantalla'
import { formatFechaHora } from '@/lib/fechas'
import type { CampaniaFormValues } from '../campania-schema'
import { useCampanias, useCrearCampania } from '../hooks/use-campanias'
import { ESTADO_CAMPANIA_LABELS, ESTADO_CAMPANIA_VARIANTES, etiquetaCampania } from '../labels'
import type { CampaniaDonacion, EstadoCampania } from '../types'
import { AvisoUsoReal } from './AvisoUsoReal'
import { CampaniaDetalle } from './CampaniaDetalle'
import { CampaniaForm } from './CampaniaForm'

/** Parámetros de la URL: `estado` (todas si falta) y `pagina` (desde 0, como en el servidor). */
const PARAM_ESTADO = 'estado'
const PARAM_PAGINA = 'pagina'

const TODAS = 'TODAS'

/** El servidor filtra por estado, y una campaña rechazada queda en CANCELADA. */
const FILTROS: Record<EstadoCampania, string> = { ...ESTADO_CAMPANIA_LABELS, CANCELADA: 'Cancelada o rechazada' }
const ESTADOS = Object.keys(FILTROS) as EstadoCampania[]

function leerEstado(valor: string | null): EstadoCampania | null {
  return ESTADOS.find((estado) => estado === valor) ?? null
}

function aParametros(estado: EstadoCampania | null, pagina: number): Record<string, string> {
  return { ...(estado && { [PARAM_ESTADO]: estado }), ...(pagina > 0 && { [PARAM_PAGINA]: String(pagina) }) }
}

/** Los avisos y el detalle nombran cada campaña por su número. */
const numero: Column<CampaniaDonacion> = { header: 'N.º', cell: (row) => row.id }
const fecha: Column<CampaniaDonacion> = { header: 'Fecha', cell: (row) => formatFechaHora(row.fechaSolicitud) }
const estudiante: Column<CampaniaDonacion> = { header: 'Estudiante', cell: (row) => row.estudianteObjetivoNombre }
const resto: Column<CampaniaDonacion>[] = [
  { header: 'Solicitada por', cell: (row) => row.solicitadaPor },
  {
    header: 'Mensaje',
    // Entero en el detalle: con 500 caracteres, una fila ocuparía media pantalla.
    cell: (row) => <span className="line-clamp-2 min-w-40 break-words whitespace-normal">{row.mensaje || '—'}</span>,
  },
  {
    header: 'Estado',
    cell: (row) => <Badge variant={ESTADO_CAMPANIA_VARIANTES[row.estado]}>{etiquetaCampania(row)}</Badge>,
  },
]
/** Con el rol de enfermería, también si la cuenta tiene además el de administración. */
const COLUMNAS_ENFERMERIA = [numero, fecha, estudiante, ...resto]
/** Sin ningún dato del estudiante (D-05). */
const COLUMNAS_ADMINISTRACION = [numero, fecha, ...resto]

/**
 * Campañas de donación (valor agregado, D-15): enfermería las solicita, cierra y cancela, y administración las aprueba o
 * rechaza sin ver al estudiante (D-05). No son para uso real: `AvisoUsoReal` está siempre a la vista.
 */
export function CampaniaListPage() {
  const gestiona = usePermiso('donacionesGestionar')
  const enPantalla = useEnPantalla()
  const [searchParams, setSearchParams] = useSearchParams()
  const estado = leerEstado(searchParams.get(PARAM_ESTADO))
  const pagina = leerId(searchParams.get(PARAM_PAGINA)) ?? 0
  const { data, isPending, isError, error, refetch, isFetching, isPlaceholderData } = useCampanias(estado, pagina)
  const crear = useCrearCampania()
  /** Formulario abierto, con un número propio de cada vez que se abre. */
  const [formulario, setFormulario] = useState<number | null>(null)
  /** Campaña abierta, como se leyó la última vez o como respondió el servidor al decidir. */
  const [abierta, setAbierta] = useState<CampaniaDonacion | null>(null)
  // Manda la lista, que se vuelve a leer tras cada decisión. Se guarda lo último que dijo: con un filtro, la campaña
  // puede salir de ella, y el detalle no debe volver a un estado anterior.
  const fila = abierta && data?.content.find((campania) => campania.id === abierta.id)
  if (fila && fila !== abierta) setAbierta(fila)

  const hayFilas = (data?.content.length ?? 0) > 0
  // Al decidir campañas la lista filtrada encoge: una página que ya no existe se vería como «no hay campañas».
  const fueraDeRango = data !== undefined && !isPlaceholderData && data.totalPages > 0 && pagina >= data.totalPages

  function irA(nuevoEstado: EstadoCampania | null, nuevaPagina: number) {
    setSearchParams(aParametros(nuevoEstado, nuevaPagina), { replace: true })
  }

  async function solicitar(values: CampaniaFormValues) {
    await crear.mutateAsync(values)
    toast.success('Campaña solicitada', {
      description: 'Administración debe aprobarla antes de avisar a los donantes.',
    })
    // Si mientras se enviaba se cerró y se abrió otro formulario, ese sigue abierto.
    setFormulario((abierto) => (abierto === formulario ? null : abierto))
  }

  function cerrarDetalle(id: number) {
    setAbierta((actual) => (actual?.id === id ? null : actual))
  }

  /** Decisión sin respuesta: si la campaña ya no sale en la lista releída, el detalle muestra un estado anterior. */
  async function comprobar(id: number) {
    // Fuera de esta página no hay nada que cerrar, y volver a pedir la lista sobraría.
    if (!enPantalla.current) return
    // Se une a la lectura que ya empezó al fallar la decisión.
    const releida = await refetch({ cancelRefetch: false })
    if (releida.isSuccess && !releida.data.content.some((campania) => campania.id === id)) cerrarDetalle(id)
  }

  function textoSinFilas() {
    if (estado) return 'No hay campañas con ese estado.'
    return gestiona ? 'No hay campañas. Use «Nueva campaña» para solicitar una.' : 'No hay campañas.'
  }

  return (
    <div className="space-y-6">
      {fueraDeRango && (
        <Navigate to={{ search: new URLSearchParams(aParametros(estado, data.totalPages - 1)).toString() }} replace />
      )}
      <PageHeader
        title="Campañas de donación"
        action={
          gestiona && (
            <Button onClick={() => setFormulario(Date.now())}>
              <PlusIcon /> Nueva campaña
            </Button>
          )
        }
      />
      <AvisoUsoReal />

      <div className="max-w-xs space-y-2">
        <Label htmlFor="filtro-estado-campania">Estado</Label>
        <Select value={estado ?? TODAS} onValueChange={(valor) => irA(leerEstado(valor), 0)}>
          <SelectTrigger id="filtro-estado-campania" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODAS}>Todas</SelectItem>
            {ESTADOS.map((valor) => (
              <SelectItem key={valor} value={valor}>
                {FILTROS[valor]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isError && (
        <ErrorCarga
          error={error}
          contexto={data ? 'No se pudieron actualizar las campañas' : 'No se pudieron cargar las campañas'}
          onReintentar={() => void refetch()}
          reintentando={isFetching}
        />
      )}
      {/* Si falla una actualización, las filas ya leídas siguen a la vista. Una lista vacía no: ya no se sabe si es cierta. */}
      {isError && !hayFilas ? (
        pagina > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={() => irA(estado, 0)}>
            Volver a la primera página
          </Button>
        )
      ) : (
        <>
          <DataTable
            columns={gestiona ? COLUMNAS_ENFERMERIA : COLUMNAS_ADMINISTRACION}
            data={data?.content ?? []}
            isLoading={isPending || fueraDeRango}
            emptyMessage={textoSinFilas()}
            rowActions={(row) => (
              <Button
                variant="link"
                size="sm"
                className="px-0"
                aria-label={`Ver la campaña ${row.id}`}
                onClick={() => setAbierta(row)}
              >
                Ver
              </Button>
            )}
          />
          <PaginationBar
            page={data?.number ?? 0}
            totalPages={data?.totalPages ?? 0}
            onPageChange={(nueva) => irA(estado, nueva)}
          />
        </>
      )}

      <FormDialog
        open={formulario !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setFormulario(null)
        }}
        title="Nueva campaña"
      >
        {formulario !== null && (
          <CampaniaForm key={formulario} onSubmit={solicitar} onCancel={() => setFormulario(null)} />
        )}
      </FormDialog>

      <FormDialog
        open={abierta !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setAbierta(null)
        }}
        title={abierta ? `Campaña N.º ${abierta.id}` : 'Campaña'}
      >
        {abierta && (
          <CampaniaDetalle
            key={abierta.id}
            fila={abierta}
            // Una respuesta lenta no reabre el detalle ni cambia el de otra campaña.
            onCambio={(campania) => setAbierta((actual) => (actual?.id === campania.id ? campania : actual))}
            onConflicto={() => cerrarDetalle(abierta.id)}
            onSinRespuesta={() => void comprobar(abierta.id)}
          />
        )}
      </FormDialog>
    </div>
  )
}
