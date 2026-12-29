import { z } from 'zod/v4'

export type ContactoFormValues = {
  nombre: string
  telefono: string
  email: string
  parentesco: string
  esPrincipal: boolean
}

/**
 * Validación del contacto de emergencia. No menciona a enfermería: el estudiante usa el mismo
 * formulario para actualizar sus contactos en /mi-historia (RF-10).
 */
export const contactoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, 'Escriba el nombre del contacto de emergencia.')
    .max(255, 'El nombre admite como máximo 255 caracteres; acórtelo.'),
  telefono: z
    .string()
    .trim()
    .min(1, 'Escriba el teléfono del contacto de emergencia.')
    .refine((v) => v === '' || (/^[\d\s()+-]+$/.test(v) && v.replace(/\D/g, '').length === 10), {
      message: 'Escriba el teléfono con 10 dígitos; puede usar guiones (por ejemplo, 809-555-0101).',
    }),
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || z.email().safeParse(v).success, {
      message: 'Escriba un correo válido, por ejemplo nombre@dominio.com, o deje el campo vacío.',
    }),
  parentesco: z.string().trim().max(100, 'El parentesco admite como máximo 100 caracteres; acórtelo.'),
  esPrincipal: z.boolean(),
})
