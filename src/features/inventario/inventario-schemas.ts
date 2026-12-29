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
  principioActivo: 'Seleccione al menos un principio activo.',
  notaLarga: 'La nota admite como máximo 500 caracteres; resúmala.',
} as const

export const EXISTENCIA_MINIMA_AYUDA =
  'Cuando el saldo sea igual o inferior a esta cantidad, almacén recibirá una alerta.'

/** Evita guardar el medicamento sin el principio activo que se estaba creando. */
export const PRINCIPIO_SIN_AGREGAR =
  'Hay un principio activo nuevo sin agregar. Pulse «Crear y elegir» o «Cancelar» en ese recuadro y guarde de nuevo.'

/** Existencia mínima: entero >= 0 (coincide con @PositiveOrZero del backend). */
const existenciaMinima = z
  .number({ error: MSG.existencia })
  .int(MSG.existencia)
  .min(0, MSG.existencia)

export const articuloInventarioSchema = z
  .object({
    nombre: z.string().trim().min(1, MSG.nombre),
    tipo: z.enum(['MEDICAMENTO', 'INSUMO'], { error: MSG.tipoArticulo }),
    unidadMedidaId: z.number({ error: MSG.unidad }).int().min(1, MSG.unidad),
    stockMinimo: existenciaMinima,
    controlado: z.boolean(),
    concentracion: z.string().trim(),
    viaAdministracion: z.string().trim(),
    principiosActivosIds: z.array(z.number()),
    // Opcional, como en MedicamentoRequest del backend.
    tiposMedicamentoIds: z.array(z.number()),
  })
  .refine((v) => v.tipo !== 'MEDICAMENTO' || (v.principiosActivosIds?.length ?? 0) > 0, {
    path: ['principiosActivosIds'],
    message: MSG.principioActivo,
    // Sin esto, zod omite la regla cuando otro campo no se pudo leer y la persona corrige en dos vueltas.
    when: () => true,
  })

export type ArticuloInventarioFormValues = z.infer<typeof articuloInventarioSchema>

/** Clasificación de un medicamento que ya existe (RF-04, D-13). */
export const clasificacionSchema = z.object({
  principiosActivosIds: z.array(z.number()).min(1, MSG.principioActivo),
  /** null = la persona no tocó los grupos: no se envían y el medicamento conserva los suyos. */
  tiposMedicamentoIds: z.array(z.number()).nullable(),
})

export type ClasificacionFormValues = z.infer<typeof clasificacionSchema>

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

/** Atender una alerta (RF-05). La nota es opcional. */
export const atenderAlertaSchema = z.object({ nota: z.string().trim().max(500, MSG.notaLarga) })

export type AtenderAlertaFormValues = z.infer<typeof atenderAlertaSchema>
