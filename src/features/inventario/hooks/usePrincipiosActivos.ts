import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, isApiError } from '@/lib/api-client'
import { esResultadoIncierto, releerVariasVeces } from '@/lib/resultado-incierto'
import { CLAVES_INVENTARIO } from '../query-keys'
import type { CreatePrincipioActivoRequest, PrincipioActivo } from '../types'

/** Catálogo de principios activos con sus grupos terapéuticos (enfermería y almacén, contratos §4). */
export function usePrincipiosActivos() {
  return useQuery({
    queryKey: CLAVES_INVENTARIO.listaPrincipiosActivos,
    queryFn: () => apiClient.get<PrincipioActivo[]>('/principios-activos').then((r) => r.data),
  })
}

/** Nombres, sin repetir, de los grupos que un medicamento hereda de esos principios activos. */
export function useGruposHeredados(principiosActivosIds: number[]): string[] {
  const { data } = usePrincipiosActivos()
  const elegidos = (data ?? []).filter((p) => principiosActivosIds.includes(p.id))
  return [...new Set(elegidos.flatMap((p) => p.gruposTerapeuticos.map((g) => g.nombre)))]
}

/**
 * Solo almacén. El contrato no tiene edición ni borrado: el nombre no se puede corregir después. Por eso, sin red
 * falla al momento; en pausa se crearía solo al volver la red, aunque ya se hubiera cancelado.
 */
export function useCrearPrincipioActivo() {
  const qc = useQueryClient()
  return useMutation({
    networkMode: 'always',
    mutationFn: (body: CreatePrincipioActivoRequest) =>
      apiClient.post<PrincipioActivo>('/principios-activos', body).then((r) => r.data),
    onSuccess: (nuevo) => {
      // Se ve al momento en el selector, sin esperar la nueva consulta.
      qc.setQueryData<PrincipioActivo[]>(
        CLAVES_INVENTARIO.listaPrincipiosActivos,
        (lista) => lista && [...lista, nuevo].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
      )
      void qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.listaPrincipiosActivos })
    },
    onError: (error) => {
      // «Ya existe, selecciónelo en la lista»: si no estaba a la vista, la lista está atrasada. Sin respuesta, quizá se
      // guardó y hay que verlo en la lista.
      const releer = () => qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.listaPrincipiosActivos })
      if (esResultadoIncierto(error)) releerVariasVeces(releer)
      else if (isApiError(error) && error.status === 409) void releer()
    },
  })
}
