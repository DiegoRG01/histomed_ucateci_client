import { skipToken, useQuery } from '@tanstack/react-query'
import { useLocation } from 'react-router-dom'
import { apiClient } from '@/lib/api-client'

/**
 * Lleva al servidor un intento de abrir una pantalla prohibida; el servidor lo niega y lo guarda en la bitácora. No se
 * usa el resultado. Solo lo llama RoleGuard: un menú o una tarjeta nunca deben pedir lo que la cuenta no puede ver.
 */
export function useRegistrarIntentoDenegado(ruta: string | null) {
  const { key } = useLocation()
  useQuery({
    // `key` cambia en cada navegación: volver a abrir la dirección es otro intento.
    queryKey: ['intento-denegado', ruta, key],
    // Termina con un valor también si falla: una consulta sin datos se repetiría al volver a montar. Sin `signal`: salir
    // de la página no cancela el registro.
    queryFn:
      ruta === null
        ? skipToken
        : () =>
            apiClient.get(ruta).then(
              () => true,
              () => true,
            ),
    staleTime: 'static',
    retry: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
