import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRightIcon, PencilIcon, PlusIcon, TagsIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { PageHeader } from '@/components/shared/PageHeader'
import { FormDialog } from '@/components/shared/FormDialog'
import { getErrorMessage } from '@/lib/form-errors'
import {
  useActualizarExistenciaMinima,
  useArticulosInventario,
  useClasificarMedicamento,
  useCrearArticulo,
  useMedicamentos,
} from '../hooks/useInventario'
import { TIPO_ARTICULO_LABELS } from '../labels'
import type { ArticuloInventarioFormValues, ExistenciaMinimaFormValues } from '../inventario-schemas'
import type { ArticuloInventario, ClasificacionMedicamentoRequest } from '../types'
import { ArticuloInventarioForm } from './ArticuloInventarioForm'
import { ClasificarMedicamentoForm } from './ClasificarMedicamentoForm'
import { ExistenciaMinimaForm } from './ExistenciaMinimaForm'

/**
 * Artículos de inventario (RF-05, §3: solo almacén). Muestra el saldo de cada artículo, su
 * existencia mínima (editable) y la alerta cuando el saldo es igual o inferior a ella. De un
 * medicamento muestra además su principio activo y permite clasificarlo (RF-04, D-13): esos datos salen
 * de GET /medicamentos, que comparte el id con GET /insumos. El backend no permite editar ni eliminar
 * el resto de los datos de un artículo.
 */
export function ArticuloInventarioListPage() {
  const [creando, setCreando] = useState(false)
  const [editando, setEditando] = useState<ArticuloInventario | null>(null)
  /** Medicamento que se clasifica y la lectura y el fallo que había al abrir: el formulario espera a los siguientes. */
  const [clasificando, setClasificando] = useState<{
    id: number
    lecturaAnterior: number
    falloAnterior: number
  } | null>(null)

  const { data, isLoading, isError, error, refetch } = useArticulosInventario()
  const medicamentos = useMedicamentos()
  const crearMutation = useCrearArticulo()
  const existenciaMutation = useActualizarExistenciaMinima()
  const clasificarMutation = useClasificarMedicamento()

  const articulos = [...(data ?? [])].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  const medicamentoPorId = new Map((medicamentos.data ?? []).map((m) => [m.id, m]))
  const medicamento = clasificando ? medicamentoPorId.get(clasificando.id) : undefined
  const sinClasificar = (medicamentos.data ?? []).filter((m) => !m.clasificado).length

  const columns: Column<ArticuloInventario>[] = [
    { header: 'Nombre', cell: (row) => row.nombre },
    { header: 'Tipo', cell: (row) => TIPO_ARTICULO_LABELS[row.tipo] ?? row.tipo },
    {
      header: 'Principio activo',
      cell: (row) => {
        if (row.tipo !== 'MEDICAMENTO') return '—'
        const medicamento = medicamentoPorId.get(row.id)
        // Sin respuesta todavía (o con error) no se afirma nada.
        if (!medicamento) return null
        return medicamento.clasificado ? (
          <span className="block max-w-60 whitespace-normal">
            {medicamento.principiosActivos.map((p) => p.nombre).join(', ')}
          </span>
        ) : (
          <Badge variant="outline" className="border-warning bg-warning/10 text-foreground">
            Sin clasificar
          </Badge>
        )
      },
    },
    { header: 'Unidad de medida', cell: (row) => row.unidadMedida },
    { header: 'Saldo', cell: (row) => row.stockActual },
    { header: 'Existencia mínima', cell: (row) => row.stockMinimo },
    {
      header: 'Alerta',
      cell: (row) =>
        row.alertaExistenciaMinima ? (
          <Badge variant="destructive">Alerta de existencia mínima</Badge>
        ) : null,
    },
  ]

  async function crear(values: ArticuloInventarioFormValues) {
    if (values.tipo === 'MEDICAMENTO') {
      await crearMutation.mutateAsync({
        tipo: 'MEDICAMENTO',
        datos: {
          nombre: values.nombre,
          unidadMedidaId: values.unidadMedidaId,
          stockMinimo: values.stockMinimo,
          controlado: values.controlado,
          concentracion: values.concentracion,
          viaAdministracion: values.viaAdministracion,
          principiosActivosIds: values.principiosActivosIds,
          tiposMedicamentoIds: values.tiposMedicamentoIds,
        },
      })
    } else {
      await crearMutation.mutateAsync({
        tipo: 'INSUMO',
        datos: {
          nombre: values.nombre,
          tipo: 'INSUMO',
          unidadMedidaId: values.unidadMedidaId,
          stockMinimo: values.stockMinimo,
        },
      })
    }
    toast.success('Artículo creado', {
      description: 'Su saldo es 0. Registre una entrada en «Entradas y salidas» para darle existencias.',
    })
    setCreando(false)
  }

  async function guardarExistenciaMinima(values: ExistenciaMinimaFormValues) {
    if (!editando) return
    await existenciaMutation.mutateAsync({ id: editando.id, body: values })
    toast.success('Artículo actualizado', {
      description: `La existencia mínima de «${editando.nombre}» ahora es ${values.stockMinimo}.`,
    })
    setEditando(null)
  }

  /**
   * Guardar sustituye la clasificación. Con la lista de hace un rato se borraría lo que otra persona haya
   * puesto después, así que se vuelve a leer antes de mostrar el formulario.
   */
  function abrirClasificacion(id: number) {
    setClasificando({
      id,
      lecturaAnterior: medicamentos.dataUpdatedAt,
      falloAnterior: medicamentos.errorUpdatedAt,
    })
    void medicamentos.refetch()
  }

  async function guardarClasificacion(body: ClasificacionMedicamentoRequest) {
    if (!clasificando) return
    await clasificarMutation.mutateAsync({ id: clasificando.id, body })
    toast.success('Medicamento clasificado')
    // Si mientras se guardaba se abrió otro, su ventana sigue abierta.
    setClasificando((abierto) => (abierto === clasificando ? null : abierto))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Artículos de inventario"
        action={
          <Button onClick={() => setCreando(true)}>
            <PlusIcon className="size-4" />
            Nuevo artículo
          </Button>
        }
      />

      {isError ? (
        <div className="space-y-2">
          <p className="text-sm text-destructive">
            {getErrorMessage(error, 'No se pudieron cargar los artículos')}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Reintentar
          </Button>
        </div>
      ) : (
        <>
          {medicamentos.isError && (
            <ErrorCarga
              error={medicamentos.error}
              contexto="No se pudo consultar la clasificación de los medicamentos"
              onReintentar={() => void medicamentos.refetch()}
              reintentando={medicamentos.isFetching}
            />
          )}
          {sinClasificar > 0 && (
            <p className="rounded-md border border-warning bg-warning/10 p-4 text-sm">
              {sinClasificar === 1
                ? '1 medicamento no tiene principio activo. El sistema no puede comprobar sus contraindicaciones y lo advertirá cada vez que se administre. Clasifíquelo con el botón de la etiqueta.'
                : `${sinClasificar} medicamentos no tienen principio activo. El sistema no puede comprobar sus contraindicaciones y lo advertirá cada vez que se administren. Clasifíquelos con el botón de la etiqueta.`}
            </p>
          )}
          <DataTable
            columns={columns}
            data={articulos}
            isLoading={isLoading}
            emptyMessage="No hay artículos de inventario. Pulse «Nuevo artículo» para registrar el primero."
            rowActions={(row) => {
              return (
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Editar la existencia mínima de ${row.nombre}`}
                    title="Editar existencia mínima"
                    onClick={() => setEditando(row)}
                  >
                    <PencilIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    asChild
                    aria-label={`Ver entradas y salidas de ${row.nombre}`}
                    title="Ver entradas y salidas"
                  >
                    <Link to={`/inventario/movimientos?articulo=${row.id}`}>
                      <ArrowLeftRightIcon />
                    </Link>
                  </Button>
                  {medicamentoPorId.has(row.id) && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Clasificar ${row.nombre}`}
                      title="Clasificar medicamento"
                      onClick={() => abrirClasificacion(row.id)}
                    >
                      <TagsIcon />
                    </Button>
                  )}
                </div>
              )
            }}
          />
        </>
      )}

      <FormDialog open={creando} onOpenChange={setCreando} title="Nuevo artículo de inventario">
        {creando ? (
          <ArticuloInventarioForm onSubmit={crear} onCancel={() => setCreando(false)} />
        ) : null}
      </FormDialog>

      <FormDialog
        open={editando !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setEditando(null)
        }}
        title="Editar existencia mínima"
        description={editando ? editando.nombre : undefined}
      >
        {editando ? (
          <ExistenciaMinimaForm
            key={editando.id}
            articulo={editando}
            onSubmit={guardarExistenciaMinima}
            onCancel={() => setEditando(null)}
          />
        ) : null}
      </FormDialog>

      <FormDialog
        open={clasificando !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setClasificando(null)
        }}
        title="Clasificar medicamento"
        description={medicamento?.nombre}
      >
        {clasificando === null ? null : medicamentos.dataUpdatedAt === clasificando.lecturaAnterior ? (
          medicamentos.isError && medicamentos.errorUpdatedAt !== clasificando.falloAnterior ? (
            <ErrorCarga
              error={medicamentos.error}
              contexto="No se pudo consultar la clasificación del medicamento"
              onReintentar={() => void medicamentos.refetch()}
              reintentando={medicamentos.isFetching}
            />
          ) : (
            <div className="space-y-4" aria-busy="true" aria-label="Cargando la clasificación">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          )
        ) : medicamento ? (
          <ClasificarMedicamentoForm
            key={clasificando.id}
            medicamento={medicamento}
            onReleer={() => void medicamentos.refetch()}
            releyendo={medicamentos.isFetching}
            errorAlReleer={medicamentos.error}
            onSubmit={guardarClasificacion}
            onCancel={() => setClasificando(null)}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Este medicamento ya no está en el inventario. Cierre esta ventana y revise la lista.
          </p>
        )}
      </FormDialog>
    </div>
  )
}
