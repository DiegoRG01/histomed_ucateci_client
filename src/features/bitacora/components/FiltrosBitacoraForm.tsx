import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { useUsuarios } from '@/features/usuarios/hooks/useUsuarios'
import { ROL_ETIQUETAS } from '@/types/role'
import { SIN_FILTROS, sonIguales, type FiltrosBitacora } from '../filtros'
import { ACCION_LABELS, RECURSO_LABELS, RESULTADO_LABELS } from '../labels'

/** Los controles no admiten un valor vacío: es '' en el filtro. */
const TODOS = 'TODOS'

const ID_HASTA = 'bitacora-hasta'
const ID_ERROR_FECHAS = 'bitacora-fechas-error'

type FiltrosBitacoraFormProps = {
  /** Filtros aplicados. Si cambian (por ejemplo, con «Atrás»), el formulario los sigue. */
  inicial: FiltrosBitacora
  onFiltrar: (filtros: FiltrosBitacora) => void
  onLimpiar: () => void
}

/** Filtros de la bitácora (RF-08). No cambian nada hasta pulsar «Filtrar». */
export function FiltrosBitacoraForm({ inicial, onFiltrar, onLimpiar }: FiltrosBitacoraFormProps) {
  const [filtros, setFiltros] = useState(inicial)
  const [aplicados, setAplicados] = useState(inicial)
  const [fechasInvertidas, setFechasInvertidas] = useState(false)
  const [limpiezas, setLimpiezas] = useState(0)

  // Con una `key` en el formulario, «Filtrar» lo volvería a montar y el teclado perdería el foco.
  if (!sonIguales(inicial, aplicados)) {
    setAplicados(inicial)
    setFiltros(inicial)
    setFechasInvertidas(false)
  }

  function cambiar(campo: keyof FiltrosBitacora, valor: string) {
    setFiltros((actuales) => ({ ...actuales, [campo]: valor }))
    if (campo === 'desde' || campo === 'hasta') setFechasInvertidas(false)
  }

  function filtrar(evento: FormEvent) {
    evento.preventDefault()
    if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) {
      setFechasInvertidas(true)
      document.getElementById(ID_HASTA)?.focus()
      return
    }
    onFiltrar({ ...filtros, matricula: filtros.matricula.trim() })
  }

  function limpiar() {
    setFiltros(SIN_FILTROS)
    setFechasInvertidas(false)
    setLimpiezas((n) => n + 1)
    onLimpiar()
  }

  return (
    // Sin noValidate: el navegador no deja enviar una fecha a medio escribir, que llegaría vacía y no filtraría.
    <form onSubmit={filtrar} className="space-y-4">
      {/* La clave vacía también una fecha a medio escribir, que el estado no conoce. */}
      <div key={limpiezas} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CampoUsuario valor={filtros.usuario} onCambio={(v) => cambiar('usuario', v)} />
        <Selector
          id="bitacora-rol"
          etiqueta="Rol"
          opciones={ROL_ETIQUETAS}
          valor={filtros.rol}
          onCambio={(v) => cambiar('rol', v)}
        />
        <Selector
          id="bitacora-accion"
          etiqueta="Acción"
          opciones={ACCION_LABELS}
          valor={filtros.accion}
          onCambio={(v) => cambiar('accion', v)}
        />
        <Selector
          id="bitacora-resultado"
          etiqueta="Resultado"
          opciones={RESULTADO_LABELS}
          valor={filtros.resultado}
          onCambio={(v) => cambiar('resultado', v)}
        />
        <Selector
          id="bitacora-recurso"
          etiqueta="Tipo de dato"
          opciones={RECURSO_LABELS}
          valor={filtros.recurso}
          onCambio={(v) => cambiar('recurso', v)}
        />
        <div className="space-y-2">
          <Label htmlFor="bitacora-matricula">Matrícula del estudiante</Label>
          <Input
            id="bitacora-matricula"
            value={filtros.matricula}
            onChange={(e) => cambiar('matricula', e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bitacora-desde">Desde</Label>
          <Input
            id="bitacora-desde"
            type="date"
            value={filtros.desde}
            onChange={(e) => cambiar('desde', e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={ID_HASTA}>Hasta</Label>
          <Input
            id={ID_HASTA}
            type="date"
            value={filtros.hasta}
            onChange={(e) => cambiar('hasta', e.target.value)}
            aria-invalid={fechasInvertidas}
            aria-describedby={fechasInvertidas ? ID_ERROR_FECHAS : undefined}
          />
          <ErrorCampo
            id={ID_ERROR_FECHAS}
            mensaje={fechasInvertidas ? '«Desde» debe ser igual o anterior a «Hasta».' : undefined}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit">Filtrar</Button>
        <Button type="button" variant="outline" onClick={limpiar}>
          Limpiar filtros
        </Button>
      </div>
    </form>
  )
}

/** El servidor compara el nombre de usuario exacto: se elige, también entre las cuentas desactivadas. */
function CampoUsuario({ valor, onCambio }: { valor: string; onCambio: (valor: string) => void }) {
  const { data, isError, error, refetch, isFetching } = useUsuarios()
  const opciones: ComboboxOption[] = [
    { value: TODOS, label: 'Todos' },
    ...(data ?? []).map((u) => ({ value: u.username, label: `${u.nombreCompleto} (${u.username})` })),
  ]
  // El de la dirección se ve aunque no esté en la lista, o aunque esta no haya cargado: está filtrando.
  if (valor && !opciones.some((o) => o.value === valor)) opciones.push({ value: valor, label: valor })

  return (
    <div className="space-y-2">
      <Label htmlFor="bitacora-usuario">Usuario</Label>
      <Combobox
        id="bitacora-usuario"
        options={opciones}
        value={valor || TODOS}
        onChange={(v) => onCambio(v === TODOS ? '' : v)}
        searchPlaceholder="Buscar por nombre o usuario…"
        emptyText="Ninguna cuenta coincide."
      />
      {isError && (
        <ErrorCarga
          error={error}
          contexto={data ? 'No se pudieron actualizar los usuarios' : 'No se pudieron cargar los usuarios'}
          onReintentar={() => void refetch()}
          reintentando={isFetching}
        />
      )}
    </div>
  )
}

function Selector({ id, etiqueta, opciones, valor, onCambio }: {
  id: string
  etiqueta: string
  opciones: Record<string, string>
  valor: string
  onCambio: (valor: string) => void
}) {
  const lista = Object.entries(opciones)
  // Un valor desconocido de la dirección también se ve: está filtrando.
  if (valor && !lista.some(([codigo]) => codigo === valor)) lista.push([valor, valor])

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{etiqueta}</Label>
      <Select value={valor || TODOS} onValueChange={(v) => onCambio(v === TODOS ? '' : v)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={TODOS}>Todos</SelectItem>
          {lista.map(([codigo, texto]) => (
            <SelectItem key={codigo} value={codigo}>
              {texto}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
