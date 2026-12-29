import { z } from 'zod/v4'
import { ROLES, type Role } from '@/types/role'

/** Mínimo de la contraseña; coincide con @Size(min = 8) de UsuarioRequest en el backend (SEC-08). */
export const PASSWORD_MIN = 8

const MSG = {
  username: 'Escriba el nombre de usuario (para estudiantes, su matrícula).',
  password: `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres; agregue más caracteres.`,
  nombreCompleto: 'Escriba el nombre y los apellidos.',
  emailVacio: 'Escriba el correo electrónico.',
  email: 'Escriba un correo válido, por ejemplo nombre@ucateci.edu.do.',
  roles: 'Marque al menos un rol.',
  estudiante: 'Seleccione el estudiante al que pertenece esta cuenta.',
} as const

const campos = {
  // Con el rol ESTUDIANTE el nombre de usuario es la matrícula del estudiante elegido (D-07); se valida abajo.
  username: z.string().trim(),
  nombreCompleto: z.string().trim().min(1, MSG.nombreCompleto),
  email: z.string().trim().min(1, MSG.emailVacio).email(MSG.email),
  roles: z.array(z.enum(ROLES)).min(1, MSG.roles),
  estudianteId: z.number().int().positive().nullable(),
}

type Vinculo = { username: string; roles: readonly Role[]; estudianteId: number | null }

/**
 * Una cuenta con el rol ESTUDIANTE, solo o con otros, queda vinculada 1:1 a su registro y, al crearla, su nombre de
 * usuario es la matrícula (D-07); las demás cuentas necesitan un nombre de usuario escrito.
 */
function validarVinculo(valores: Vinculo, ctx: z.RefinementCtx) {
  if (valores.roles.includes('ESTUDIANTE')) {
    if (valores.estudianteId == null) {
      ctx.addIssue({ code: 'custom', path: ['estudianteId'], message: MSG.estudiante })
    }
  } else if (!valores.username) {
    ctx.addIssue({ code: 'custom', path: ['username'], message: MSG.username })
  }
}

/** La regla del vínculo se evalúa aunque otros campos fallen, para mostrar todos los errores a la vez. */
const SIEMPRE = { when: (p: { value: unknown }) => typeof p.value === 'object' && p.value !== null }

/** Alta: la contraseña es obligatoria. */
export const crearUsuarioSchema = z
  .object({
    ...campos,
    password: z.string().min(PASSWORD_MIN, MSG.password),
  })
  .superRefine(validarVinculo, SIEMPRE)

/** Edición: el nombre de usuario no cambia y la contraseña solo se valida si se escribe una nueva. */
export const editarUsuarioSchema = z
  .object({
    ...campos,
    password: z.string().refine((v) => v === '' || v.length >= PASSWORD_MIN, MSG.password),
  })
  .superRefine(validarVinculo, SIEMPRE)

export type UsuarioFormValues = z.input<typeof crearUsuarioSchema>
