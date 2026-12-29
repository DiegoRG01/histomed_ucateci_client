import { isApiError } from './api-client'

/** Sin respuesta o con un 5xx no se sabe si el servidor llegó a guardar: no se debe repetir a ciegas. */
export function esResultadoIncierto(error: unknown): boolean {
  return isApiError(error) && (error.status === 0 || error.status >= 500)
}

/** Cuánto se espera entre una lectura y la siguiente. */
const ESPERAS_MS = [1_000, 3_000]

/**
 * Relee tras un guardado sin respuesta. Una sola lectura no basta: cuando un servidor colgado se recupera, atiende a la vez
 * la lectura y el guardado atrasado, y puede contestar «Sin alergias registradas» justo antes de guardar la alergia. No se
 * espera, para que el aviso salga ya. `releer` debe terminar cuando termina la lectura, no al pedirla.
 */
export function releerVariasVeces(releer: () => Promise<unknown>): void {
  void (async () => {
    await releer()
    for (const ms of ESPERAS_MS) {
      await new Promise((seguir) => setTimeout(seguir, ms))
      await releer()
    }
  })()
}

/**
 * Qué volver a leer tras un guardado. También si no se sabe si se guardó: el aviso pide comprobarlo, y la lista que se
 * mira para eso no puede seguir atrasada.
 */
export function releerAlGuardar(releer: () => Promise<unknown>) {
  return {
    onSuccess: releer,
    onError: (error: unknown) => {
      if (esResultadoIncierto(error)) releerVariasVeces(releer)
    },
  }
}
