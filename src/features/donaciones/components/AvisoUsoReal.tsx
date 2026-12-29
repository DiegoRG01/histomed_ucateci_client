/**
 * Aviso fijo de las campañas. Falta que enfermería valide la compatibilidad entre tipos de sangre (plan B09, tarea 6):
 * no lo quite sin que el usuario lo confirme y exista tesis/evidencias/compatibilidad-sanguinea-campanias.md en el backend.
 */
export function AvisoUsoReal() {
  return (
    <p role="note" className="rounded-md border border-warning bg-warning/10 p-4 text-sm">
      No use las campañas con personas reales. Falta que enfermería valide qué tipos de sangre son compatibles; hasta
      entonces, son solo para pruebas con datos sintéticos. En cualquier caso, el banco de sangre hace sus propias
      pruebas.
    </p>
  )
}
