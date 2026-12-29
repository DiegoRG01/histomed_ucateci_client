const CLAVES = ['usuario', 'rol', 'matricula', 'accion', 'resultado', 'recurso', 'desde', 'hasta'] as const

/** Filtros de la bitácora, tal como van en la URL y en la petición. '' = sin filtro. */
export type FiltrosBitacora = Record<(typeof CLAVES)[number], string>

export function leerFiltros(params: URLSearchParams): FiltrosBitacora {
  return Object.fromEntries(CLAVES.map((c) => [c, params.get(c)?.trim() ?? ''])) as FiltrosBitacora
}

export const SIN_FILTROS = leerFiltros(new URLSearchParams())

export function aParametros(filtros: FiltrosBitacora): Record<string, string> {
  return Object.fromEntries(Object.entries(filtros).filter(([, valor]) => valor !== ''))
}

export function sonIguales(a: FiltrosBitacora, b: FiltrosBitacora): boolean {
  return CLAVES.every((c) => a[c] === b[c])
}

/** Página de la URL, desde 0 como en el servidor. */
export function leerPagina(params: URLSearchParams): number {
  const pagina = Number(params.get('pagina'))
  return Number.isInteger(pagina) && pagina > 0 ? pagina : 0
}
