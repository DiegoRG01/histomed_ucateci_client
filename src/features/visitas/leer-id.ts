/** Id numérico positivo de la URL, o undefined. */
export function leerId(valor: string | null | undefined): number | undefined {
  const id = Number(valor)
  return valor && Number.isInteger(id) && id > 0 ? id : undefined
}
