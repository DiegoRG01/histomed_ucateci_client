import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { isApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/form-errors'

/**
 * Muestra el rechazo del servidor dentro del formulario (RNF-08): cada error de campo junto a su
 * campo y el resto (por ejemplo, el 409 de saldo insuficiente o de nombre repetido) en
 * `root.servidor`, con el mensaje del servidor, que dice cómo corregir.
 */
export function mostrarErrorServidor<T extends FieldValues>(
  error: unknown,
  form: UseFormReturn<T>,
  campos: ReadonlyArray<Path<T>>,
) {
  const deCampos = isApiError(error) ? (error.fieldErrors ?? []) : []
  const sinCampo: string[] = []
  for (const fe of deCampos) {
    if ((campos as readonly string[]).includes(fe.field)) {
      form.setError(fe.field as Path<T>, { message: fe.message })
    } else if (fe.message) {
      sinCampo.push(fe.message)
    }
  }
  if (deCampos.length === 0 || sinCampo.length > 0) {
    form.setError('root.servidor', {
      message: deCampos.length === 0 ? getErrorMessage(error) : sinCampo.join(' '),
    })
  }
}
