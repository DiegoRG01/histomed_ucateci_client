type ErrorCampoProps = {
  /** Id que el campo referencia con `aria-describedby`, para que el lector de pantalla lo lea. */
  id: string
  mensaje?: string
}

/**
 * Mensaje de validación bajo un campo (RNF-08, RNF-10). Solo se pinta si hay mensaje. El campo debe
 * llevar `aria-invalid` y `aria-describedby` con este `id` mientras haya error.
 */
function ErrorCampo({ id, mensaje }: ErrorCampoProps) {
  return mensaje ? (
    <p id={id} className="text-sm text-destructive">
      {mensaje}
    </p>
  ) : null
}

export { ErrorCampo }
export type { ErrorCampoProps }
