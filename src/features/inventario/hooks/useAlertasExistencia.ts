import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { apiClient } from '@/lib/api-client'
import { CLAVES_INVENTARIO } from '../query-keys'
import type { AlertaExistenciaMinima } from '../types'

const RUTA = '/insumos/alertas-existencia-minima'
/** El saldo puede bajar por una administración de enfermería: almacén debe verlo sin recargar (RF-05). */
const ACTUALIZAR_CADA_MS = 60_000

/** Pendientes y atendidas, en el orden del servidor (solo almacén). Con la pestaña oculta no se vuelven a pedir. */
export function useAlertasAbiertas() {
  return useQuery({
    queryKey: CLAVES_INVENTARIO.alertasAbiertas,
    queryFn: () => apiClient.get<AlertaExistenciaMinima[]>(RUTA).then((r) => r.data),
    enabled: usePermiso('alertasExistenciaMinima'),
    refetchInterval: ACTUALIZAR_CADA_MS,
  })
}

/** Alertas que ya se resolvieron (solo almacén). */
export function useAlertasResueltas() {
  return useQuery({
    queryKey: CLAVES_INVENTARIO.alertasResueltas,
    queryFn: () =>
      apiClient.get<AlertaExistenciaMinima[]>(RUTA, { params: { estado: 'RESUELTA' } }).then((r) => r.data),
    enabled: usePermiso('alertasExistenciaMinima'),
  })
}

/** Marca una alerta como atendida. No la resuelve: eso lo hace el servidor cuando el saldo supera el mínimo. */
export function useAtenderAlerta() {
  const qc = useQueryClient()
  return useMutation({
    // Sin red falla al momento; en pausa se enviaría sola al volver la red.
    networkMode: 'always',
    mutationFn: ({ id, nota }: { id: number; nota: string }) =>
      apiClient.post<AlertaExistenciaMinima>(`${RUTA}/${id}/atender`, nota ? { nota } : {}).then((r) => r.data),
    onSuccess: (atendida) => {
      // Se ve atendida al momento, aunque la nueva consulta tarde o falle.
      qc.setQueryData<AlertaExistenciaMinima[]>(CLAVES_INVENTARIO.alertasAbiertas, (lista) =>
        lista?.map((alerta) => (alerta.id === atendida.id ? atendida : alerta)),
      )
    },
    // También si falla: un 409 significa que la lista que se ve ya no es la actual. No se espera la nueva consulta: el
    // resultado se dice ya.
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.alertasExistenciaMinima })
    },
  })
}
