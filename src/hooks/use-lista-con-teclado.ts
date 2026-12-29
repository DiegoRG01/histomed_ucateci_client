import { useState, type KeyboardEvent, type MouseEvent } from 'react'

type Opciones<T> = {
  /** Prefijo único (useId) para los id de la lista y de sus opciones. */
  id: string
  opciones: readonly T[]
  abierta: boolean
  /**
   * false mientras las opciones son las de un texto anterior (pausa al escribir). No se puede marcar ni
   * elegir con el teclado: Enter abriría a quien no coincide con lo escrito.
   */
  vigente?: boolean
  elegible?: (opcion: T) => boolean
  onElegir: (opcion: T) => void
  onAbrir: () => void
  /** Enter sin ninguna opción marcada. */
  onEnterSinOpcion?: () => void
}

const SIN_MARCAR = { clave: '', indice: -1 }

/**
 * Teclado de un campo con lista de resultados: flechas para marcar y Enter para elegir. El foco no sale
 * del campo (aria-activedescendant). Escape lo atiende el Popover de radix-ui, que cierra solo la lista.
 */
export function useListaConTeclado<T extends { id: number }>({
  id,
  opciones,
  abierta,
  vigente = true,
  elegible = () => true,
  onElegir,
  onAbrir,
  onEnterSinOpcion,
}: Opciones<T>) {
  const clave = opciones.map((o) => o.id).join()
  const [marcada, setMarcada] = useState(SIN_MARCAR)
  // Con otros resultados no queda nada marcado: Enter no puede abrir a quien ya no está en esa posición.
  const indice = vigente && marcada.clave === clave ? marcada.indice : -1
  const idLista = `${id}-lista`
  const idOpcion = (i: number) => `${id}-opcion-${i}`

  function mover(paso: 1 | -1) {
    if (!vigente) return
    const posibles = opciones.flatMap((o, i) => (elegible(o) ? [i] : []))
    if (posibles.length === 0) return
    const actual = posibles.indexOf(indice)
    const siguiente =
      actual === -1
        ? paso === 1
          ? 0
          : posibles.length - 1
        : (actual + paso + posibles.length) % posibles.length
    setMarcada({ clave, indice: posibles[siguiente] })
    document.getElementById(idOpcion(posibles[siguiente]))?.scrollIntoView({ block: 'nearest' })
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      onAbrir()
      mover(event.key === 'ArrowDown' ? 1 : -1)
    } else if (event.key === 'Enter') {
      // Nunca envía el formulario que contenga el campo.
      event.preventDefault()
      const opcion: T | undefined = abierta ? opciones[indice] : undefined
      if (opcion && elegible(opcion)) onElegir(opcion)
      else onEnterSinOpcion?.()
    }
  }

  return {
    indice,
    idLista,
    propsCampo: {
      role: 'combobox' as const,
      'aria-autocomplete': 'list' as const,
      'aria-expanded': abierta,
      'aria-controls': abierta && opciones.length > 0 ? idLista : undefined,
      'aria-activedescendant': abierta && indice >= 0 ? idOpcion(indice) : undefined,
      onKeyDown,
      // Al seguir escribiendo se desmarca en el acto: los resultados anteriores aún se ven un momento y
      // Enter abriría al marcado antes, no a quien se acaba de escribir.
      onInput: () => setMarcada(SIN_MARCAR),
    },
    propsOpcion: (i: number) => ({
      id: idOpcion(i),
      role: 'option' as const,
      'aria-selected': i === indice,
      'aria-disabled': !elegible(opciones[i]) || undefined,
      // El foco se queda en el campo al pulsar con el ratón.
      onMouseDown: (event: MouseEvent) => event.preventDefault(),
    }),
  }
}
