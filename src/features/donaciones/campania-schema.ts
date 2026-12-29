import { z } from 'zod/v4'

/* Validación antes de enviar (RNF-10), con mensajes que dicen cómo corregir (RNF-08). El backend vuelve a validar. */

const MSG = {
  estudiante: 'Busque y elija al estudiante que necesita la donación.',
  mensajeLargo: 'El mensaje admite como máximo 500 caracteres; resúmalo.',
} as const

export const campaniaSchema = z.object({
  estudianteObjetivoId: z.number({ error: MSG.estudiante }).int().min(1, MSG.estudiante),
  mensaje: z.string().trim().max(500, MSG.mensajeLargo),
})

export type CampaniaFormValues = z.infer<typeof campaniaSchema>
