import { z } from 'zod/v4'

/*
 * Validación de la administración antes de enviar (RNF-10) con mensajes que dicen cómo corregir (RNF-08).
 * El backend vuelve a validar, comprueba el saldo y evalúa las alertas clínicas: es la autoridad.
 */

const MSG = {
  medicamento: 'Seleccione el medicamento que va a administrar.',
  dosis: 'Escriba la dosis administrada (por ejemplo, 500 mg).',
  dosisLarga: 'La dosis admite como máximo 200 caracteres; acórtela.',
  cantidad: 'Escriba una cantidad entera mayor que 0.',
} as const

/** Por qué se administra pese a una alerta clínica (D-03). */
export const motivoConfirmacionSchema = z
  .string()
  .trim()
  .min(1, 'Escriba por qué decide administrarlo pese a la alerta.')
  .max(500, 'El motivo admite como máximo 500 caracteres; resúmalo.')

export const administracionSchema = z.object({
  medicamentoId: z.number({ error: MSG.medicamento }).int().min(1, MSG.medicamento),
  dosis: z.string().trim().min(1, MSG.dosis).max(200, MSG.dosisLarga),
  cantidad: z.number({ error: MSG.cantidad }).int(MSG.cantidad).min(1, MSG.cantidad),
})

export type AdministracionFormValues = z.infer<typeof administracionSchema>
