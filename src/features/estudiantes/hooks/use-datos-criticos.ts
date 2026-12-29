import { useQuery } from '@tanstack/react-query'
import { getCarne, getDatosCriticos } from '../api/estudiantes-api'
import { CLAVES_ESTUDIANTE } from '../query-keys'

/**
 * Política de las lecturas clínicas: cada GET queda en la bitácora (RF-08), así que no se vuelve
 * a pedir al enfocar la ventana y se reutiliza lo leído durante 30 s. Las mutaciones de la
 * historia invalidan estas claves.
 *
 * Sin red, la lectura falla y la pantalla lo dice. En pausa, que es lo normal en React Query, seguiría
 * mostrando lo anterior como si fuera de ahora. Al volver la red no se repite sola: se pulsa «Reintentar».
 */
export const POLITICA_LECTURA_CLINICA = {
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  networkMode: 'always',
  staleTime: 30_000,
} as const

function idValido(id: number | undefined): id is number {
  return id !== undefined && Number.isInteger(id) && id > 0
}

/** Datos críticos del estudiante: GET /estudiantes/{id}/datos-criticos. */
export function useDatosCriticos(id: number | undefined) {
  return useQuery({
    queryKey: CLAVES_ESTUDIANTE.datosCriticos(id ?? 0),
    queryFn: () => getDatosCriticos(id as number),
    enabled: idValido(id),
    ...POLITICA_LECTURA_CLINICA,
  })
}

/** Datos críticos a partir del token del carné QR: GET /carne/{token}. Un token inválido no se reintenta. */
export function useCarne(token: string | undefined) {
  return useQuery({
    queryKey: CLAVES_ESTUDIANTE.carne(token ?? ''),
    queryFn: () => getCarne(token as string),
    enabled: Boolean(token),
    retry: false,
    ...POLITICA_LECTURA_CLINICA,
  })
}
