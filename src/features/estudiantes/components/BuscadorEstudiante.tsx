import { useEffect, useId, useRef, useState, type ComponentProps } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { SearchIcon } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { useListaConTeclado } from '@/hooks/use-lista-con-teclado'
import { iniciarMedicion } from '@/lib/cronometraje'
import { getErrorMessage } from '@/lib/form-errors'
import { cn } from '@/lib/utils'
import {
  MIN_CARACTERES,
  coincidenciaUnica,
  normalizarFiltro,
  type OrigenBusqueda,
} from '../busqueda'
import { opcionesBusqueda, useEstudianteSearch } from '../hooks/use-estudiante-search'
import type { EstudianteResumenResponse } from '../types'

type BuscadorEstudianteProps = {
  /** Desde dónde se busca. Solo lo usa el cronometraje; «visita» y «campania» no se miden. */
  origen: OrigenBusqueda
  autoFocus?: boolean
  className?: string
  /** Sin esto, elegir abre la historia clínica. */
  onSeleccionar?: (estudiante: EstudianteResumenResponse) => void
  // Dentro de un formulario: su id, para la etiqueta; si es obligatorio, y su error.
} & Pick<ComponentProps<'input'>, 'id' | 'aria-required' | 'aria-invalid' | 'aria-describedby'>

const ESPERA_MS = 200

/**
 * Búsqueda de un estudiante por nombre o matrícula (RF-02, C2), también solo con el teclado: flechas y
 * Enter eligen; Enter sin marcar a nadie abre la matrícula exacta o la única coincidencia. Con dudas no
 * abre a nadie: abrir la historia equivocada es un error clínico y queda en la bitácora (RF-08).
 */
export function BuscadorEstudiante({
  origen,
  autoFocus = false,
  className,
  onSeleccionar,
  ...atributosCampo
}: BuscadorEstudianteProps) {
  const navigate = useNavigate()
  // Solo la ruta: si la propia pantalla corrige sus parámetros, la persona no ha salido de ella.
  const { pathname: paginaActual } = useLocation()
  const queryClient = useQueryClient()
  const id = useId()
  const [texto, setTexto] = useState('')
  const [filtro, setFiltro] = useState('')
  /** Página en la que se abrió la lista: el buscador de la cabecera no se desmonta al pasar a otra. */
  const [abiertaEn, setAbiertaEn] = useState<string | null>(null)
  const abierta = abiertaEn === paginaActual
  const setAbierta = (abrir: boolean) => setAbiertaEn(abrir ? paginaActual : null)
  /**
   * Búsqueda confirmada con Enter que aún espera respuesta. Escribir, mover la marca, cerrar la lista,
   * salir del campo, elegir o pasar a otra página la cancela.
   */
  const pendiente = useRef<string | null>(null)
  const campo = useRef<HTMLInputElement>(null)
  const botonReintentar = useRef<HTMLButtonElement>(null)
  const normalizado = normalizarFiltro(texto)
  const visible = abierta && normalizado.length > 0

  useEffect(() => {
    const espera = setTimeout(() => setFiltro(normalizado), ESPERA_MS)
    return () => clearTimeout(espera)
  }, [normalizado])
  useEffect(
    () => () => {
      pendiente.current = null
      // Sin esto, al volver con «Atrás» o «Adelante» la lista se abriría sola.
      setAbiertaEn(null)
    },
    [paginaActual],
  )

  const { data, isPending, isFetching, isError, error, refetch } = useEstudianteSearch(filtro)
  // Con error no se ve la lista: tampoco se puede marcar a nadie de una respuesta anterior.
  const resultados =
    normalizado.length >= MIN_CARACTERES && !isError ? (data?.content ?? []) : []
  const total = data?.totalElements ?? 0
  const buscando = isPending || normalizado !== filtro

  function elegir(estudiante: EstudianteResumenResponse) {
    pendiente.current = null
    setAbierta(false)
    setTexto('')
    setFiltro('')
    if (onSeleccionar) onSeleccionar(estudiante)
    else navigate(`/estudiantes/${estudiante.id}`)
  }

  async function abrirCoincidencia() {
    if (normalizado.length < MIN_CARACTERES) return
    pendiente.current = normalizado
    setFiltro(normalizado)
    setAbierta(true)
    try {
      const pagina = await queryClient.fetchQuery(opcionesBusqueda(normalizado))
      if (pendiente.current !== normalizado) return
      pendiente.current = null
      const unica = coincidenciaUnica(pagina, normalizado)
      if (unica) elegir(unica)
    } catch {
      // El fallo ya se muestra en la lista, con «Reintentar».
    }
  }

  const lista = useListaConTeclado({
    id,
    opciones: resultados,
    abierta: visible,
    // Durante la pausa al escribir siguen a la vista los resultados del texto anterior.
    vigente: !buscando,
    onElegir: elegir,
    onAbrir: () => {
      pendiente.current = null
      setAbierta(true)
    },
    onEnterSinOpcion: () => void abrirCoincidencia(),
  })

  return (
    <Popover
      open={visible}
      onOpenChange={(abrir) => {
        if (!abrir) pendiente.current = null
        setAbierta(abrir)
      }}
    >
      <PopoverAnchor asChild>
        <div className={cn('relative', className)}>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            {...lista.propsCampo}
            {...atributosCampo}
            ref={campo}
            onKeyDown={(event) => {
              const boton = botonReintentar.current
              // La lista se dibuja al final de la página: sin esto, Tab pasaría al control siguiente, la
              // cerraría y con el teclado no se llegaría a «Reintentar».
              if (event.key === 'Tab' && !event.shiftKey && visible && boton && !boton.disabled) {
                event.preventDefault()
                boton.focus()
                return
              }
              lista.propsCampo.onKeyDown(event)
            }}
            value={texto}
            onChange={(e) => {
              const valor = e.target.value
              if (origen !== 'visita' && origen !== 'campania' && texto === '' && valor !== '') iniciarMedicion(origen)
              pendiente.current = null
              setTexto(valor)
              setAbierta(true)
            }}
            onFocus={() => {
              if (texto !== '') setAbierta(true)
            }}
            onBlur={() => {
              pendiente.current = null
            }}
            aria-label="Buscar estudiante por nombre o matrícula"
            placeholder="Nombre o matrícula"
            className="pl-9"
            autoComplete="off"
            autoFocus={autoFocus}
          />
          <p role="status" className="sr-only">
            {visible && !isError && !buscando
              ? `${resultados.length} ${resultados.length === 1 ? 'resultado' : 'resultados'}.`
              : ''}
          </p>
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
        {normalizado.length < MIN_CARACTERES ? (
          <p className="p-4 text-sm text-muted-foreground">
            Escriba al menos 2 caracteres para buscar.
          </p>
        ) : isError ? (
          <div className="space-y-2 p-4">
            <p className="text-sm text-destructive">
              {getErrorMessage(error, 'No se pudo completar la búsqueda')}
            </p>
            <Button
              ref={botonReintentar}
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              // Y a la vuelta: la lista retiene el foco. Mayús+Tab vuelve al campo; Tab sigue desde él.
              onKeyDown={(event) => {
                if (event.key !== 'Tab') return
                event.stopPropagation()
                if (event.shiftKey) event.preventDefault()
                campo.current?.focus()
              }}
              disabled={isFetching}
            >
              Reintentar
            </Button>
          </div>
        ) : resultados.length === 0 && buscando ? (
          <div className="space-y-2 p-2">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : resultados.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            No se encontraron estudiantes. Revise lo escrito o busque por matrícula.
          </p>
        ) : (
          <>
            <ul
              id={lista.idLista}
              role="listbox"
              aria-label="Resultados de búsqueda"
              className="max-h-64 overflow-auto p-1"
            >
              {resultados.map((estudiante, i) => (
                <li
                  key={estudiante.id}
                  {...lista.propsOpcion(i)}
                  onClick={() => elegir(estudiante)}
                  className={cn(
                    'flex cursor-pointer flex-col items-start rounded-md px-3 py-2 hover:bg-accent',
                    i === lista.indice && 'bg-primary/10 ring-2 ring-primary ring-inset',
                  )}
                >
                  <span className="text-sm font-medium">
                    {estudiante.nombre} {estudiante.apellido}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Matrícula {estudiante.matricula} · {estudiante.carreraNombre}
                  </span>
                </li>
              ))}
            </ul>
            {total > resultados.length && (
              <p className="border-t px-4 py-2 text-xs text-muted-foreground">
                Hay {total} coincidencias. Escriba más para reducirlas.
              </p>
            )}
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}
