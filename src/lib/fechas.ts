/** Fecha y hora local del dispensario a partir de un Instant ISO-8601. */
export function formatFechaHora(iso: string): string {
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return iso
  const texto = fecha.toLocaleString('es-DO', { dateStyle: 'short', timeStyle: 'short' })
  // Con espacios de no separación: «p. m.» no se parte entre dos líneas.
  return texto.replace(/\s([ap])\.\s?m\.$/, '\u00a0$1.\u00a0m.')
}

/** Fecha sin hora (es-DO) en la zona del equipo. */
export function formatFecha(fecha: Date): string {
  return fecha.toLocaleDateString('es-DO', { dateStyle: 'long' })
}

/** Fecha con el día de la semana: «lunes, 28 de diciembre de 2026». */
export function formatFechaCompleta(fecha: Date): string {
  return fecha.toLocaleDateString('es-DO', { dateStyle: 'full' })
}
