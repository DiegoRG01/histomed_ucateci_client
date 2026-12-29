import type { EstadoAlertaExistencia, TipoInsumo, TipoMovimiento } from './types'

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

export const ESTADO_ALERTA_LABELS: Record<EstadoAlertaExistencia, string> = {
  PENDIENTE: 'Pendiente',
  ATENDIDA: 'Atendida',
  RESUELTA: 'Resuelta',
}

export function esEntrada(tipo: TipoMovimiento): boolean {
  return tipo === 'ENTRADA'
}
