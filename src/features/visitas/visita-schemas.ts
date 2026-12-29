import { z } from 'zod/v4'

/*
 * Validación de la visita antes de enviar (RNF-10) con mensajes que dicen cómo corregir (RNF-08).
 * Los límites son los del backend, que vuelve a validar y es la autoridad.
 */

const MSG = {
  motivo: 'Escriba el motivo de la visita.',
  motivoLargo: 'El motivo admite como máximo 500 caracteres; resúmalo.',
  atencion: 'Escriba la atención brindada antes de finalizar la visita.',
  atencionLarga: 'La atención brindada admite como máximo 2000 caracteres; resúmala.',
} as const

export const visitaSchema = z.object({
  motivoConsulta: z.string().trim().min(1, MSG.motivo).max(500, MSG.motivoLargo),
})

export type VisitaFormValues = z.infer<typeof visitaSchema>

export const atencionSchema = z.object({
  atencionBrindada: z.string().trim().min(1, MSG.atencion).max(2000, MSG.atencionLarga),
})

export type AtencionFormValues = z.infer<typeof atencionSchema>
