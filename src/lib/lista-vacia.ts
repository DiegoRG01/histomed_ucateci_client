export const COMPROBANDO = 'Comprobando…'
export const SIN_COMPROBAR = 'No se pudo comprobar.'

/**
 * Texto de una lista sin filas. Mientras se vuelve a leer, o si esa lectura falló, no se sabe si de verdad está vacía:
 * tras un guardado sin respuesta, «Sin alergias registradas» podría ser falso.
 */
export function textoListaVacia(consulta: { isFetching: boolean; isError: boolean }, vacia: string): string {
  if (consulta.isFetching) return COMPROBANDO
  return consulta.isError ? SIN_COMPROBAR : vacia
}
