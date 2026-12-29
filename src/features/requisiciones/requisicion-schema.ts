import { z } from 'zod/v4'

/* Validación antes de enviar (RNF-10), con mensajes que dicen cómo corregir (RNF-08). El backend vuelve a validar. */

const MSG = {
  articulo: 'Seleccione el artículo de inventario.',
  cantidad: 'Escriba una cantidad entera mayor que 0.',
  cantidadGrande: 'La cantidad es demasiado grande; revísela.',
  repetido: 'Este artículo ya está en la requisición; sume la cantidad en una sola línea.',
  motivo: 'Escriba el motivo del rechazo para que quien hizo la solicitud sepa qué corregir.',
  motivoLargo: 'El motivo admite como máximo 500 caracteres; resúmalo.',
} as const

/** El servidor guarda la cantidad como Integer. */
const CANTIDAD_MAXIMA = 2_147_483_647

export const requisicionSchema = z
  .object({
    detalles: z.array(
      z.object({
        insumoId: z.number({ error: MSG.articulo }).int().min(1, MSG.articulo),
        // El tope va primero: `int` también rechaza los números enormes, y su mensaje diría que falta un entero.
        cantidadPedida: z
          .number({ error: MSG.cantidad })
          .max(CANTIDAD_MAXIMA, MSG.cantidadGrande)
          .int(MSG.cantidad)
          .min(1, MSG.cantidad),
      }),
    ),
  })
  .superRefine(
    ({ detalles }, ctx) => {
      const vistos = new Set<number>()
      detalles.forEach(({ insumoId }, i) => {
        if (vistos.has(insumoId)) {
          ctx.addIssue({ code: 'custom', path: ['detalles', i, 'insumoId'], message: MSG.repetido })
        }
        vistos.add(insumoId)
      })
    },
    // Sin esto, zod omite la regla mientras falte alguna cantidad y la persona corrige en dos vueltas.
    { when: () => true },
  )

export type RequisicionFormValues = z.infer<typeof requisicionSchema>

export const motivoRechazoSchema = z.object({
  motivo: z.string().trim().min(1, MSG.motivo).max(500, MSG.motivoLargo),
})

export type MotivoRechazoFormValues = z.infer<typeof motivoRechazoSchema>
