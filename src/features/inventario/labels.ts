import type { TipoInsumo, TipoMovimiento } from './types'

/** Etiquetas del glosario §12 (C4): nunca se muestran los códigos del backend. */
export const TIPO_MOVIMIENTO_LABELS: Record<TipoMovimiento, string> = {
  ENTRADA: 'Entrada',
  SALIDA: 'Salida',
  // Valores anteriores que el backend sigue aceptando; restan del saldo como una salida.
  AJUSTE: 'Salida (ajuste)',
  MERMA: 'Salida (merma)',
}

export const TIPO_ARTICULO_LABELS: Record<TipoInsumo, string> = {
  MEDICAMENTO: 'Medicamento',
  INSUMO: 'Material',
}

export function esEntrada(tipo: TipoMovimiento): boolean {
  return tipo === 'ENTRADA'
}

/** Fecha y hora local del dispensario a partir de un Instant ISO-8601. */
export function formatFechaHora(iso: string): string {
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return iso
  return fecha.toLocaleString('es-DO', { dateStyle: 'short', timeStyle: 'short' })
}
