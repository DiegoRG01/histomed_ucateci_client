import type { UseFormSetError, FieldValues, Path } from 'react-hook-form'
import { toast } from 'sonner'
import { isApiError, MENSAJES_ERROR } from './api-client'

const GENERICO = 'Ocurrió un error inesperado. Intente de nuevo; si se repite, avise a la persona encargada del sistema.'

/** Respaldo por código cuando el servidor no envió un mensaje propio. */
function mensajePorEstado(status: number): string {
  if (status === 0) return MENSAJES_ERROR.red
  if (status === 401) return MENSAJES_ERROR.sesion
  if (status === 403) return MENSAJES_ERROR.prohibido
  if (status === 404) {
    return 'El registro ya no existe o fue desactivado. Actualice la página para ver los datos actuales.'
  }
  if (status === 409) return 'Ya existe un registro con esos datos. Revise el valor repetido y corríjalo.'
  if (status >= 500) return MENSAJES_ERROR.servidor
  return GENERICO
}

/**
 * Texto único para toasts y estados de error (CA-04 + CEST-01, RNF-08). Usa el mensaje del
 * servidor, que ya dice cómo corregir; si falta, uno por código de estado. Con errores de campo,
 * los añade para que se vean aunque el formulario no tenga ese campo. `contexto` antecede al texto:
 * «No se pudo eliminar la alergia: …». Si no se sabe si se guardó, el contexto se omite: afirmaría que no.
 */
export function getErrorMessage(error: unknown, contexto?: string): string {
  let texto: string
  if (isApiError(error)) {
    // 5xx: el detalle técnico no ayuda al personal; se usa siempre el texto del cliente.
    const delServidor = error.status >= 500 ? '' : error.message.trim()
    texto = delServidor || mensajePorEstado(error.status)
    // Los mensajes de campo del servidor terminan en punto; se quita para unirlos sin «..».
    const deCampos = (error.fieldErrors ?? [])
      .map((fe) => (fe.message ?? '').trim().replace(/\.$/, ''))
      .filter(Boolean)
    if (deCampos.length) texto = `${texto.replace(/\.$/, '')}: ${deCampos.join('; ')}.`
  } else {
    texto = GENERICO
  }
  if (texto === MENSAJES_ERROR.sinConfirmar) return texto
  return contexto ? `${contexto}: ${texto.charAt(0).toLowerCase()}${texto.slice(1)}` : texto
}

/**
 * Pone los errores de campo del servidor en el formulario. Si no hay errores de campo, muestra un
 * toast con getErrorMessage. Acepta cualquier error rechazado por apiClient.
 *
 * Con `campos` (los nombres que el formulario muestra), los errores de campos que el formulario no
 * tiene no se pierden: van a un toast.
 */
export function mapApiErrorToForm<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  campos?: readonly Path<T>[],
) {
  if (isApiError(error) && error.fieldErrors?.length) {
    const sinCampo: string[] = []
    for (const fe of error.fieldErrors) {
      if (campos && !campos.includes(fe.field as Path<T>)) {
        sinCampo.push(fe.message)
        continue
      }
      setError(fe.field as Path<T>, { message: fe.message })
    }
    if (sinCampo.length) toast.error(sinCampo.join(' '))
    return
  }
  const texto = getErrorMessage(error)
  // Pide comprobar antes de repetir, y dos frases no se alcanzan a leer en el tiempo normal.
  toast.error(texto, texto === MENSAJES_ERROR.sinConfirmar ? { duration: 15_000 } : undefined)
}
