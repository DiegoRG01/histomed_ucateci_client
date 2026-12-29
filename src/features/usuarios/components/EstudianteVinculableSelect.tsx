import { useEffect, useId, useState } from 'react'
import { SearchIcon, XIcon } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { useListaConTeclado } from '@/hooks/use-lista-con-teclado'
import { getErrorMessage } from '@/lib/form-errors'
import { cn } from '@/lib/utils'
import { useEstudiantesVinculables } from '../hooks/useUsuarios'
import type { EstudianteVinculable } from '../types'

/** Sin `nombreCompleto` se muestra solo la matrícula: el nombre de la cuenta no lo sustituye. */
export type EstudianteSeleccionado = Pick<EstudianteVinculable, 'id' | 'matricula'> & { nombreCompleto: string | null }

type EstudianteVinculableSelectProps = {
  /** id del input de búsqueda, para enlazarlo con su etiqueta (FormControl lo inyecta). */
  id?: string
  value: EstudianteSeleccionado | null
  onChange: (estudiante: EstudianteSeleccionado | null) => void
  /** Estudiante ya vinculado a esta misma cuenta (edición): se puede volver a elegir aunque tenga cuenta. */
  estudiantePropioId?: number | null
  /** El estudiante elegido se ve, pero no se puede cambiar (la cuenta de quien inició sesión). */
  soloLectura?: boolean
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/**
 * Busca un estudiante por nombre o matrícula para vincular una cuenta con el rol ESTUDIANTE (D-07). Muestra solo
 * matrícula y nombre: administración no ve datos clínicos (D-05).
 */
export function EstudianteVinculableSelect({
  id,
  value,
  onChange,
  estudiantePropioId = null,
  soloLectura = false,
  'aria-invalid': invalid = false,
  'aria-describedby': describedBy,
}: EstudianteVinculableSelectProps) {
  const idPropio = useId()
  const inputId = id ?? idPropio
  const [filtro, setFiltro] = useState('')
  const [filtroDiferido, setFiltroDiferido] = useState('')
  const [open, setOpen] = useState(false)
  /** Al elegir o cambiar, el campo y el botón se sustituyen: sin esto, el foco del teclado se pierde. */
  const [moverFoco, setMoverFoco] = useState(false)

  useEffect(() => {
    const timeout = setTimeout(() => setFiltroDiferido(filtro.trim()), 300)
    return () => clearTimeout(timeout)
  }, [filtro])

  const { data, isLoading, isFetching, isError, error, refetch } =
    useEstudiantesVinculables(filtroDiferido)
  // Con error no se ve la lista: tampoco se puede marcar a nadie de una respuesta anterior.
  const resultados = isError ? [] : (data ?? [])

  function seleccionar(estudiante: EstudianteVinculable) {
    onChange({
      id: estudiante.id,
      matricula: estudiante.matricula,
      nombreCompleto: estudiante.nombreCompleto,
    })
    setOpen(false)
    setFiltro('')
    setMoverFoco(true)
  }

  const lista = useListaConTeclado({
    id: inputId,
    opciones: resultados,
    abierta: open,
    // Durante la pausa al escribir siguen a la vista los resultados del texto anterior.
    vigente: filtro.trim() === filtroDiferido,
    elegible: (e) => !e.tieneCuenta || e.id === estudiantePropioId,
    onElegir: seleccionar,
    onAbrir: () => setOpen(true),
  })

  if (value) {
    return (
      <div
        id={inputId}
        aria-describedby={describedBy}
        className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted px-3 py-2"
      >
        <div className="min-w-0">
          {value.nombreCompleto ? <p className="truncate text-sm font-medium">{value.nombreCompleto}</p> : null}
          <p className="text-xs text-muted-foreground">Matrícula {value.matricula}</p>
        </div>
        {soloLectura ? null : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setMoverFoco(true)
              onChange(null)
            }}
            autoFocus={moverFoco}
            aria-label="Cambiar el estudiante vinculado"
          >
            <XIcon className="size-4" />
            Cambiar
          </Button>
        )}
      </div>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            {...lista.propsCampo}
            id={inputId}
            value={filtro}
            onChange={(e) => {
              setFiltro(e.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            placeholder="Busque por nombre o matrícula"
            className="pl-9"
            autoComplete="off"
            autoFocus={moverFoco}
            aria-invalid={invalid}
            aria-describedby={describedBy}
          />
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        side="bottom"
        className="w-[var(--radix-popper-anchor-width)] p-0"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          const target = event.target as HTMLElement | null
          if (target?.closest('[data-slot="popover-anchor"]')) {
            event.preventDefault()
          }
        }}
      >
        {filtroDiferido.length < 2 ? (
          <p className="p-4 text-sm text-muted-foreground">
            Escriba al menos 2 caracteres del nombre o de la matrícula.
          </p>
        ) : isError ? (
          <div className="space-y-2 p-4">
            <p className="text-sm text-destructive">
              {getErrorMessage(error, 'No se pudo buscar estudiantes')}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              Reintentar
            </Button>
          </div>
        ) : isLoading ? (
          <div className="space-y-2 p-2">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : resultados.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            No hay estudiantes sin cuenta con ese nombre o matrícula. Revise lo escrito. Si ya tiene una cuenta, edítela
            y márquele los demás roles. Si no está registrado, pida a enfermería que lo registre.
          </p>
        ) : (
          <ul
            id={lista.idLista}
            role="listbox"
            aria-label="Estudiantes encontrados"
            className="max-h-64 overflow-auto p-1"
          >
            {resultados.map((estudiante, i) => {
              const ocupado = !!estudiante.tieneCuenta && estudiante.id !== estudiantePropioId
              return (
                <li
                  key={estudiante.id}
                  {...lista.propsOpcion(i)}
                  onClick={ocupado ? undefined : () => seleccionar(estudiante)}
                  className={cn(
                    'flex flex-col items-start rounded-md px-3 py-2',
                    ocupado ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-accent',
                    i === lista.indice && 'bg-primary/10 ring-2 ring-primary ring-inset',
                  )}
                >
                  <span className="text-sm font-medium">{estudiante.nombreCompleto}</span>
                  <span className="text-xs text-muted-foreground">
                    Matrícula {estudiante.matricula}
                    {ocupado ? ' · Ya tiene una cuenta; edite la existente.' : ''}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}
