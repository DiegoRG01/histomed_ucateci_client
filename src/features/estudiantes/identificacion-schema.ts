import { z } from 'zod/v4'

import type { GrupoSanguineo, Sexo } from './types'
import { SEXOS, TIPOS_SANGRE } from './labels'

/**
 * Validación de la identificación del estudiante (RF-01, RNF-08, RNF-10). Cada mensaje dice cómo
 * corregir. El campo vacío se comprueba antes que el formato, para que un campo vacío diga que falta
 * y no que tiene un formato incorrecto. El backend vuelve a validar y es la autoridad.
 *
 * Los formatos admiten los datos sintéticos sembrados (matrícula «DEMO-0001», cédula con guiones).
 */
export const MENSAJES_IDENTIFICACION = {
  matricula: 'Escriba la matrícula del estudiante.',
  matriculaFormato: 'Escriba la matrícula solo con letras, números y guiones, sin espacios.',
  cedula: 'Escriba la cédula del estudiante.',
  cedulaFormato: 'Escriba la cédula solo con números y guiones, por ejemplo 001-1234567-8.',
  nombre: 'Escriba el nombre.',
  apellido: 'Escriba el apellido.',
  fechaNacimiento: 'Seleccione la fecha de nacimiento en el calendario.',
  fechaFutura: 'La fecha de nacimiento debe ser anterior a hoy; selecciónela en el calendario.',
  sexo: 'Seleccione el sexo en la lista.',
  tipoSangre: 'Seleccione el tipo de sangre en la lista.',
  email: 'Escriba el correo electrónico del estudiante.',
  emailFormato: 'Escriba un correo válido, por ejemplo nombre@dominio.com.',
  telefonoLargo: 'El teléfono admite como máximo 20 caracteres; escríbalo sin texto adicional.',
  carrera: 'Seleccione la carrera en la lista.',
  matriculaRepetida:
    'Ya hay un estudiante registrado con esta matrícula. Revise el valor; si es el mismo estudiante, búsquelo en Estudiantes.',
  cedulaRepetida:
    'Ya hay un estudiante registrado con esta cédula. Revise el valor; si es el mismo estudiante, búsquelo en Estudiantes.',
} as const

const M = MENSAJES_IDENTIFICACION

export type EstudianteFormValues = {
  matricula: string
  cedula: string
  nombre: string
  apellido: string
  fechaNacimiento: string
  sexo: '' | Sexo
  grupoSanguineo: '' | GrupoSanguineo
  email: string
  telefono: string
  carreraId: number
  seguroMedicoId: number | null
}

/** Campos que el formulario muestra; los errores de otros campos del servidor van a un aviso. */
export const CAMPOS_IDENTIFICACION = [
  'matricula',
  'nombre',
  'apellido',
  'grupoSanguineo',
  'cedula',
  'fechaNacimiento',
  'sexo',
  'email',
  'telefono',
  'carreraId',
  'seguroMedicoId',
] as const satisfies readonly (keyof EstudianteFormValues)[]

function fechaIso(fecha: Date): string {
  const mm = String(fecha.getMonth() + 1).padStart(2, '0')
  const dd = String(fecha.getDate()).padStart(2, '0')
  return `${fecha.getFullYear()}-${mm}-${dd}`
}

/** Hoy en la zona horaria del equipo, como AAAA-MM-DD (el formato de `<input type="date">`). */
export function hoyIso(): string {
  return fechaIso(new Date())
}

/**
 * Última fecha de nacimiento admitida: ayer. El backend exige una fecha anterior a hoy (`@Past`),
 * así que hoy tampoco se ofrece en el calendario.
 */
export function ultimaFechaNacimientoIso(): string {
  const ayer = new Date()
  ayer.setDate(ayer.getDate() - 1)
  return fechaIso(ayer)
}

export const identificacionSchema = z.object({
  matricula: z.string().trim().min(1, M.matricula).regex(/^[A-Za-z0-9-]+$/, M.matriculaFormato),
  cedula: z.string().trim().min(1, M.cedula).regex(/^[0-9-]+$/, M.cedulaFormato),
  nombre: z.string().trim().min(1, M.nombre),
  apellido: z.string().trim().min(1, M.apellido),
  fechaNacimiento: z
    .string()
    .min(1, M.fechaNacimiento)
    // AAAA-MM-DD se compara bien como texto.
    .refine((v) => v < hoyIso(), { message: M.fechaFutura }),
  sexo: z.enum(['', ...SEXOS]).refine((v) => v !== '', { message: M.sexo }),
  grupoSanguineo: z
    .enum(['', ...TIPOS_SANGRE])
    .refine((v) => v !== '', { message: M.tipoSangre }),
  email: z.string().trim().min(1, M.email).email(M.emailFormato),
  telefono: z.string().trim().max(20, M.telefonoLargo),
  carreraId: z.number({ message: M.carrera }).min(1, M.carrera),
  seguroMedicoId: z.number().nullable(),
})
