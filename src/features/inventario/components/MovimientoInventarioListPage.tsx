import { useSearchParams } from 'react-router-dom'
import { ArrowDownToLineIcon, ArrowUpFromLineIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { PageHeader } from '@/components/shared/PageHeader'
import { FormDialog } from '@/components/shared/FormDialog'
import { formatFechaHora } from '@/lib/fechas'
import { getErrorMessage } from '@/lib/form-errors'
import { textoListaVacia } from '@/lib/lista-vacia'
import { useArticulosInventario, useExistenciaArticulo } from '../hooks/useInventario'
import { useCreateMovimiento, useMovimientosPorArticulo } from '../hooks/useMovimientos'
import { avisoExistencia } from '../aviso-existencia'
import { TIPO_MOVIMIENTO_LABELS, esEntrada } from '../labels'
import type { MovimientoFormValues } from '../inventario-schemas'
import type { MovimientoInventario } from '../types'
import { MovimientoForm } from './MovimientoForm'

/** Parámetros de la URL: `articulo` (id) y `registrar` (entrada|salida) abre el diálogo. */
const PARAM_ARTICULO = 'articulo'
const PARAM_REGISTRAR = 'registrar'

type Registro = 'entrada' | 'salida'

function leerArticulo(valor: string | null): number | null {
  const id = Number(valor)
  return Number.isInteger(id) && id > 0 ? id : null
}

function leerRegistro(valor: string | null): Registro | null {
  return valor === 'entrada' || valor === 'salida' ? valor : null
}

const columns: Column<MovimientoInventario>[] = [
  { header: 'Fecha', cell: (row) => formatFechaHora(row.fecha) },
  {
    header: 'Tipo',
    cell: (row) => (
      <Badge variant={esEntrada(row.tipo) ? 'default' : 'secondary'}>
        {TIPO_MOVIMIENTO_LABELS[row.tipo] ?? row.tipo}
      </Badge>
    ),
  },
  {
    header: 'Cantidad',
    cell: (row) => (esEntrada(row.tipo) ? `+${row.cantidad}` : `−${row.cantidad}`),
  },
  { header: 'Motivo', cell: (row) => row.motivo || '—' },
  { header: 'Registrado por', cell: (row) => row.usuarioNombre },
]

/**
 * Entradas y salidas por artículo (RF-05, criterio 2; §3: solo almacén). Al elegir un artículo se ven
 * su saldo (calculado por el backend como la suma de los movimientos), su existencia mínima y sus
 * movimientos. Admite enlaces directos: `?articulo=<id>` y `&registrar=entrada` desde la alerta.
 */
export function MovimientoInventarioListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const articuloId = leerArticulo(searchParams.get(PARAM_ARTICULO))
  const registro = leerRegistro(searchParams.get(PARAM_REGISTRAR))

  const articulosQuery = useArticulosInventario()
  const articulos = [...(articulosQuery.data ?? [])].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, 'es'),
  )
  const articulo = articulos.find((a) => a.id === articuloId) ?? null

  const existenciaQuery = useExistenciaArticulo(articuloId)
  const movimientosQuery = useMovimientosPorArticulo(articuloId)
  const createMutation = useCreateMovimiento()

  // Más reciente primero. Se compara la fecha como instante (no como texto: un Instant ISO puede
  // traer o no fracción de segundo) y, a igualdad, por id, como ordena el backend.
  const movimientos = [...(movimientosQuery.data ?? [])].sort(
    (a, b) => Date.parse(b.fecha) - Date.parse(a.fecha) || b.id - a.id,
  )

  const articuloOptions: ComboboxOption[] = articulos.map((a) => ({
    value: String(a.id),
    label: a.nombre,
  }))

  function actualizarParams(cambios: Record<string, string | null>) {
    setSearchParams(
      (actuales) => {
        const nuevos = new URLSearchParams(actuales)
        for (const [clave, valor] of Object.entries(cambios)) {
          if (valor === null) nuevos.delete(clave)
          else nuevos.set(clave, valor)
        }
        return nuevos
      },
      { replace: true },
    )
  }

  function abrirRegistro(tipo: Registro) {
    actualizarParams({ [PARAM_REGISTRAR]: tipo })
  }

  function cerrarRegistro() {
    actualizarParams({ [PARAM_REGISTRAR]: null })
  }

  async function registrar(values: MovimientoFormValues) {
    // Antes de guardar: la respuesta y la nueva consulta ya traen el saldo cambiado.
    const estabaEnAlerta = articulos.find((a) => a.id === values.insumoId)?.alertaExistenciaMinima ?? false
    const creado = await createMutation.mutateAsync({
      insumoId: values.insumoId,
      tipo: values.tipo,
      cantidad: values.cantidad,
      motivo: values.motivo,
    })
    const nombre = creado.insumoNombre ?? articulos.find((a) => a.id === values.insumoId)?.nombre ?? ''
    toast.success(values.tipo === 'ENTRADA' ? 'Entrada registrada' : 'Salida registrada', {
      description:
        creado.saldoResultante !== undefined
          ? `Saldo de «${nombre}»: ${creado.saldoResultante}.`
          : undefined,
    })
    const aviso = avisoExistencia({
      tipo: values.tipo,
      nombre,
      estabaEnAlerta,
      enAlerta: creado.alertaExistenciaMinima,
    })
    if (aviso?.nivel === 'alerta') {
      toast.warning('Alerta de existencia mínima', { description: aviso.texto })
    } else if (aviso) {
      toast.success('Alerta resuelta', { description: aviso.texto })
    }
    // Muestra el artículo del movimiento con su saldo ya actualizado.
    actualizarParams({ [PARAM_ARTICULO]: String(values.insumoId), [PARAM_REGISTRAR]: null })
  }

  const existencia = existenciaQuery.data
  const errorArticulos = articulosQuery.isError && (
    <ErrorCarga
      error={articulosQuery.error}
      contexto="No se pudieron cargar los artículos"
      onReintentar={() => void articulosQuery.refetch()}
      reintentando={articulosQuery.isFetching}
    />
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Entradas y salidas"
        action={
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => abrirRegistro('entrada')}>
              <ArrowDownToLineIcon className="size-4" />
              Registrar entrada
            </Button>
            <Button variant="outline" onClick={() => abrirRegistro('salida')}>
              <ArrowUpFromLineIcon className="size-4" />
              Registrar salida
            </Button>
          </div>
        }
      />

      <div className="max-w-md space-y-2">
        <Label htmlFor="filtro-articulo">Artículo de inventario</Label>
        <Combobox
          id="filtro-articulo"
          options={articuloOptions}
          value={articuloId ? String(articuloId) : ''}
          onChange={(valor) => actualizarParams({ [PARAM_ARTICULO]: valor || null })}
          placeholder={articulosQuery.isPending ? 'Cargando artículos…' : 'Seleccione un artículo'}
          searchPlaceholder="Buscar artículo…"
          emptyText="No hay artículos con ese nombre."
          disabled={articulosQuery.data === undefined}
        />
        {errorArticulos}
      </div>

      {!articuloId ? (
        <p className="text-sm text-muted-foreground">
          Seleccione un artículo para ver su saldo y sus movimientos.
        </p>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{existencia?.nombre ?? articulo?.nombre ?? 'Artículo'}</CardTitle>
              <CardDescription>
                El saldo es la suma de las entradas menos las salidas registradas.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {existenciaQuery.isLoading ? (
                <Skeleton className="h-10 w-64" />
              ) : existenciaQuery.isError ? (
                <div className="space-y-2">
                  <p className="text-sm text-destructive">
                    {getErrorMessage(existenciaQuery.error, 'No se pudo cargar el saldo')}
                  </p>
                  <Button variant="outline" size="sm" onClick={() => existenciaQuery.refetch()}>
                    Reintentar
                  </Button>
                </div>
              ) : existencia ? (
                <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
                  <p>
                    <span className="text-sm text-muted-foreground">Saldo actual: </span>
                    <span className="text-2xl font-semibold">{existencia.stockActual}</span>{' '}
                    <span className="text-sm text-muted-foreground">{articulo?.unidadMedida}</span>
                  </p>
                  <p>
                    <span className="text-sm text-muted-foreground">Existencia mínima: </span>
                    <span className="font-medium">{existencia.stockMinimo}</span>
                  </p>
                  {existencia.bajoMinimo ? (
                    <Badge variant="destructive">Alerta de existencia mínima</Badge>
                  ) : null}
                </div>
              ) : null}
            </CardContent>
          </Card>

          {movimientosQuery.isError ? (
            <div className="space-y-2">
              <p className="text-sm text-destructive">
                {getErrorMessage(movimientosQuery.error, 'No se pudieron cargar los movimientos')}
              </p>
              <Button variant="outline" size="sm" onClick={() => movimientosQuery.refetch()}>
                Reintentar
              </Button>
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={movimientos}
              isLoading={movimientosQuery.isLoading}
              emptyMessage={textoListaVacia(
                movimientosQuery,
                'Este artículo aún no tiene entradas ni salidas. Pulse «Registrar entrada» para darle saldo.',
              )}
            />
          )}
        </>
      )}

      <FormDialog
        open={registro !== null}
        onOpenChange={(abierto) => {
          if (!abierto) cerrarRegistro()
        }}
        title={registro === 'salida' ? 'Registrar salida' : 'Registrar entrada'}
      >
        {registro ? (
          <MovimientoForm
            articulos={articulosQuery.data && articulos}
            errorArticulos={errorArticulos}
            valoresIniciales={{
              insumoId: articuloId ?? 0,
              tipo: registro === 'salida' ? 'SALIDA' : 'ENTRADA',
            }}
            onTipoChange={(tipo) => abrirRegistro(tipo === 'SALIDA' ? 'salida' : 'entrada')}
            onSubmit={registrar}
            onCancel={cerrarRegistro}
          />
        ) : null}
      </FormDialog>
    </div>
  )
}
