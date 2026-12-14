import { useEffect, useId, useState } from 'react'
import { SearchIcon, XIcon } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { getErrorMessage } from '@/lib/form-errors'
import { useEstudiantesVinculables } from '../hooks/useUsuarios'
import type { EstudianteVinculable } from '../types'

export type EstudianteSeleccionado = Pick<EstudianteVinculable, 'id' | 'matricula' | 'nombreCompleto'>

type EstudianteVinculableSelectProps = {
  /** id del input de búsqueda, para enlazarlo con su etiqueta (FormControl lo inyecta). */
  id?: string
  value: EstudianteSeleccionado | null
  onChange: (estudiante: EstudianteSeleccionado | null) => void
  /** Estudiante ya vinculado a esta misma cuenta (edición): se puede volver a elegir aunque tenga cuenta. */
  estudiantePropioId?: number | null
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/**
 * Busca un estudiante por nombre o matrícula para vincular la cuenta ESTUDIANTE (D-07). Muestra solo
 * matrícula y nombre: administración no ve datos clínicos (D-05).
 */
export function EstudianteVinculableSelect({
  id,
  value,
  onChange,
  estudiantePropioId = null,
  'aria-invalid': invalid = false,
  'aria-describedby': describedBy,
}: EstudianteVinculableSelectProps) {
  const idPropio = useId()
  const inputId = id ?? idPropio
  const listboxId = `${inputId}-resultados`
  const [filtro, setFiltro] = useState('')
  const [filtroDiferido, setFiltroDiferido] = useState('')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const timeout = setTimeout(() => setFiltroDiferido(filtro.trim()), 300)
    return () => clearTimeout(timeout)
  }, [filtro])

  const { data, isLoading, isFetching, isError, error, refetch } =
    useEstudiantesVinculables(filtroDiferido)
  const resultados = data ?? []

  function seleccionar(estudiante: EstudianteVinculable) {
    onChange({
      id: estudiante.id,
      matricula: estudiante.matricula,
      nombreCompleto: estudiante.nombreCompleto,
    })
    setOpen(false)
    setFiltro('')
  }

  if (value) {
    return (
      <div
        id={inputId}
        aria-describedby={describedBy}
        className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted px-3 py-2"
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{value.nombreCompleto}</p>
          <p className="text-xs text-muted-foreground">Matrícula {value.matricula}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onChange(null)}
          aria-label="Cambiar el estudiante vinculado"
        >
          <XIcon className="size-4" />
          Cambiar
        </Button>
      </div>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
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
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            aria-controls={resultados.length > 0 ? listboxId : undefined}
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
            No hay estudiantes con ese nombre o matrícula. Revise lo escrito; si el estudiante no
            está registrado, pida a enfermería que lo registre primero.
          </p>
        ) : (
          <ul
            id={listboxId}
            role="listbox"
            aria-label="Estudiantes encontrados"
            className="max-h-64 overflow-auto p-1"
          >
            {resultados.map((estudiante) => {
              const ocupado = !!estudiante.tieneCuenta && estudiante.id !== estudiantePropioId
              return (
                <li key={estudiante.id} role="option" aria-selected={false} aria-disabled={ocupado}>
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => seleccionar(estudiante)}
                    className="flex w-full flex-col items-start rounded-md px-3 py-2 text-left hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent"
                  >
                    <span className="text-sm font-medium">{estudiante.nombreCompleto}</span>
                    <span className="text-xs text-muted-foreground">
                      Matrícula {estudiante.matricula}
                      {ocupado ? ' · Ya tiene una cuenta; edite la existente.' : ''}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}
