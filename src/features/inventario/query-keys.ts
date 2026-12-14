/**
 * Claves de TanStack Query del inventario. Un movimiento o un cambio de existencia mínima invalida
 * los saldos y las alertas de existencia mínima para que se vean al momento (RF-05, criterio 2).
 */
export const CLAVES_INVENTARIO = {
  /** Prefijo de todo lo que sale de /insumos: lista de artículos y saldo de cada uno. */
  articulos: ['insumos'] as const,
  listaArticulos: ['insumos', 'list'] as const,
  existencia: (insumoId: number) => ['insumos', insumoId, 'existencia'] as const,
  medicamentos: ['medicamentos'] as const,
  listaMedicamentos: ['medicamentos', 'list'] as const,
  movimientos: ['movimientos'] as const,
  movimientosArticulo: (insumoId: number) => ['movimientos', 'articulo', insumoId] as const,
  /** La consulta vive en el Inicio de almacén (CDASH-02). */
  alertasExistenciaMinima: ['dashboard', 'alertas-existencia-minima'] as const,
}
