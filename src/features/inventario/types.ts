/**
 * Tipos del inventario (RF-05). Reflejan los DTO del backend: el saldo de cada artículo es la suma
 * de sus entradas menos sus salidas, sin partidas ni fechas de caducidad (exclusión f de la §5).
 */

export type TipoInsumo = 'MEDICAMENTO' | 'INSUMO'

/**
 * La interfaz solo registra ENTRADA y SALIDA. AJUSTE y MERMA siguen siendo valores válidos del
 * backend (restan, como una salida) y pueden aparecer en movimientos anteriores.
 */
export type TipoMovimiento = 'ENTRADA' | 'SALIDA' | 'AJUSTE' | 'MERMA'

/** InsumoResponse: artículo de inventario (medicamento o material) con su saldo. */
export type ArticuloInventario = {
  id: number
  nombre: string
  tipo: TipoInsumo
  unidadMedida: string
  unidadMedidaId: number
  /** Existencia mínima. */
  stockMinimo: number
  /** Saldo actual (suma de entradas menos salidas). */
  stockActual: number
  /** Saldo igual o inferior a la existencia mínima (regla <= del backend). */
  alertaExistenciaMinima: boolean
  activo?: boolean
}

/**
 * MedicamentoResponse: catálogo de medicamentos. No trae el saldo, porque enfermería también lee
 * este catálogo y la matriz §3 no le permite ver saldos.
 */
export type Medicamento = {
  id: number
  nombre: string
  tipo: TipoInsumo
  unidadMedida: string
  unidadMedidaId: number
  stockMinimo: number
  controlado: boolean
  concentracion: string | null
  viaAdministracion: string | null
  /** Nombres de los tipos de medicamento. */
  tiposMedicamento: string[]
  activo?: boolean
}

/** InsumoRequest para POST /insumos. El backend rechaza MEDICAMENTO aquí: va por /medicamentos. */
export type CreateInsumoRequest = {
  nombre: string
  tipo: 'INSUMO'
  unidadMedidaId: number
  stockMinimo: number
}

/** MedicamentoRequest para POST /medicamentos (sin campo tipo). */
export type CreateMedicamentoRequest = {
  nombre: string
  unidadMedidaId: number
  stockMinimo: number
  controlado: boolean
  concentracion: string
  viaAdministracion: string
  tiposMedicamentoIds: number[]
}

/** ExistenciaMinimaRequest para PUT /insumos/{id}/existencia-minima. */
export type ExistenciaMinimaRequest = {
  stockMinimo: number
}

/** StockResponse de GET /insumos/{id}/stock. */
export type ExistenciaArticulo = {
  insumoId: number
  nombre: string
  stockActual: number
  stockMinimo: number
  bajoMinimo: boolean
}

/** StockBajoAlertaResponse de GET /insumos/alertas-existencia-minima. */
export type AlertaExistenciaMinima = {
  insumoId: number
  insumoNombre: string
  stockActual: number
  stockMinimo: number
  unidadMedida?: string
}

/** MovimientoInventarioResponse. */
export type MovimientoInventario = {
  id: number
  insumoId: number
  insumoNombre: string
  tipo: TipoMovimiento
  cantidad: number
  /** Instant ISO-8601. */
  fecha: string
  motivo: string | null
  usuarioNombre: string
  /** Solo en la respuesta del POST: saldo del artículo después del movimiento. */
  saldoResultante?: number
  /** Solo en la respuesta del POST: el saldo quedó igual o inferior a la existencia mínima. */
  alertaExistenciaMinima?: boolean
}

/** MovimientoInventarioRequest para POST /movimientos. */
export type CreateMovimientoInventarioRequest = {
  insumoId: number
  tipo: TipoMovimiento
  cantidad: number
  motivo: string
}
