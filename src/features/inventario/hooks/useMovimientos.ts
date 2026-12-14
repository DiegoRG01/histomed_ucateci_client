import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { CLAVES_INVENTARIO } from '../query-keys'
import type { MovimientoInventario, CreateMovimientoInventarioRequest } from '../types'

/**
 * Entradas y salidas de un artículo (GET /movimientos/insumo/{id}, solo almacén). El backend no
 * expone un listado global de movimientos.
 */
export function useMovimientosPorArticulo(insumoId: number | null | undefined) {
  return useQuery({
    queryKey: CLAVES_INVENTARIO.movimientosArticulo(insumoId ?? 0),
    queryFn: () =>
      apiClient
        .get<MovimientoInventario[]>(`/movimientos/insumo/${insumoId}`)
        .then((r) => r.data),
    enabled: !!insumoId,
  })
}

/**
 * Registra una entrada o una salida (POST /movimientos). Al terminar refresca los movimientos, los
 * saldos de los artículos y las alertas de existencia mínima.
 */
export function useCreateMovimiento() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateMovimientoInventarioRequest) =>
      apiClient.post<MovimientoInventario>('/movimientos', body).then((r) => r.data),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.movimientos }),
        // Incluye la lista de artículos y el saldo de cada uno (['insumos', id, 'existencia']).
        qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.articulos }),
        qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.alertasExistenciaMinima }),
      ]),
  })
}
