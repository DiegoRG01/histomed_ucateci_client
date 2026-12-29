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

/** Referencia corta a una entrada de catálogo. */
export type ReferenciaCatalogo = { id: number; nombre: string }

/** PrincipioActivoResponse (contratos §4). */
export type PrincipioActivo = ReferenciaCatalogo & {
  gruposTerapeuticos: ReferenciaCatalogo[]
  activo: boolean
}

/** Lleva los grupos o `sinGrupoTerapeutico: true`, nunca las dos cosas ni ninguna: el servidor responde 400. */
export type CreatePrincipioActivoRequest = { nombre: string } & (
  | { gruposTerapeuticosIds: number[] }
  | { sinGrupoTerapeutico: true }
)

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
  /** Nombres de sus grupos terapéuticos. */
  tiposMedicamento: string[]
  principiosActivos: ReferenciaCatalogo[]
  /** Tiene al menos un principio activo; si no, sus contraindicaciones no se pueden comprobar (D-13). */
  clasificado: boolean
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
  principiosActivosIds: number[]
  tiposMedicamentoIds: number[]
}

/** PUT /medicamentos/{id}/clasificacion. Sin `tiposMedicamentoIds`, el medicamento conserva sus grupos. */
export type ClasificacionMedicamentoRequest = { principiosActivosIds: number[]; tiposMedicamentoIds?: number[] }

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

export type EstadoAlertaExistencia = 'PENDIENTE' | 'ATENDIDA' | 'RESUELTA'

/**
 * Alerta de existencia mínima (contratos §5). El servidor la abre cuando el saldo queda igual o inferior al mínimo y la
 * resuelve cuando lo supera; almacén solo la marca como atendida.
 */
export type AlertaExistenciaMinima = {
  id: number
  insumoId: number
  insumoNombre: string
  /** Saldo y existencia mínima de ahora. */
  stockActual: number
  stockMinimo: number
  unidadMedida: string | null
  estado: EstadoAlertaExistencia
  /** Saldo y existencia mínima que había al abrirse. */
  saldoAlAbrir: number
  minimoAlAbrir: number
  /** Instant ISO-8601, como las demás fechas. */
  fechaApertura: string
  fechaAtencion: string | null
  /** Nombre de usuario; puede faltar aunque la alerta se haya atendido. */
  atendidaPor: string | null
  notaAtencion: string | null
  fechaCierre: string | null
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
