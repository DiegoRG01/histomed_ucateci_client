import { z } from 'zod/v4'

/*
 * Validación del inventario antes de enviar (RNF-10) con mensajes que dicen cómo corregir (RNF-08).
 * El backend vuelve a validar y es la autoridad (por ejemplo, el saldo suficiente de una salida).
 */

const MSG = {
  nombre: 'Escriba el nombre del artículo.',
  tipoArticulo: 'Seleccione si el artículo es un medicamento o un material.',
  unidad:
    'Seleccione la unidad de medida; si no existe, créela en Catálogos > Unidades de medida.',
  existencia: 'Escriba una existencia mínima de 0 o más, sin decimales.',
  articulo: 'Seleccione el artículo de inventario.',
  tipoMovimiento: 'Seleccione si es una entrada o una salida.',
  cantidad: 'Escriba una cantidad entera mayor que 0.',
  motivo: 'Escriba el motivo del movimiento (por ejemplo, «Compra» o «Uso en dispensario»).',
  motivoLargo: 'El motivo admite como máximo 500 caracteres; acórtelo.',
} as const

export const EXISTENCIA_MINIMA_AYUDA =
  'Cuando el saldo sea igual o inferior a esta cantidad, almacén recibirá una alerta.'

/** Existencia mínima: entero >= 0 (coincide con @PositiveOrZero del backend). */
const existenciaMinima = z
  .number({ error: MSG.existencia })
  .int(MSG.existencia)
  .min(0, MSG.existencia)

export const articuloInventarioSchema = z.object({
  nombre: z.string().trim().min(1, MSG.nombre),
  tipo: z.enum(['MEDICAMENTO', 'INSUMO'], { error: MSG.tipoArticulo }),
  unidadMedidaId: z.number({ error: MSG.unidad }).int().min(1, MSG.unidad),
  stockMinimo: existenciaMinima,
  controlado: z.boolean(),
  concentracion: z.string().trim(),
  viaAdministracion: z.string().trim(),
  // Opcional, como en MedicamentoRequest del backend.
  tiposMedicamentoIds: z.array(z.number()),
})

export type ArticuloInventarioFormValues = z.infer<typeof articuloInventarioSchema>

export const existenciaMinimaSchema = z.object({ stockMinimo: existenciaMinima })

export type ExistenciaMinimaFormValues = z.infer<typeof existenciaMinimaSchema>

/** La interfaz solo registra entradas y salidas (RF-05). */
export const movimientoSchema = z.object({
  insumoId: z.number({ error: MSG.articulo }).int().min(1, MSG.articulo),
  tipo: z.enum(['ENTRADA', 'SALIDA'], { error: MSG.tipoMovimiento }),
  cantidad: z.number({ error: MSG.cantidad }).int(MSG.cantidad).min(1, MSG.cantidad),
  motivo: z.string().trim().min(1, MSG.motivo).max(500, MSG.motivoLargo),
})

export type MovimientoFormValues = z.infer<typeof movimientoSchema>
