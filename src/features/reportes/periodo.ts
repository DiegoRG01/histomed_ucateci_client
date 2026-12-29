import { z } from 'zod/v4'

/*
 * Meses civiles como texto «AAAA-MM». Los objetos Date se crean con año, mes y día locales: convertir desde un texto
 * ISO pasaría por UTC y cambiaría de mes.
 */

/** Los que se pueden elegir. Es también el periodo máximo que acepta el servidor. */
export const MESES_DISPONIBLES = 24

export const periodoSchema = z
  .object({ desde: z.string(), hasta: z.string() })
  .refine((p) => p.desde <= p.hasta, {
    path: ['hasta'],
    message: 'El mes inicial debe ser anterior o igual al mes final.',
  })

export type Periodo = z.infer<typeof periodoSchema>

function mesDe(fecha: Date): string {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`
}

/** Del mes actual hacia atrás. */
export function ultimosMeses(cantidad: number, hoy: Date): string[] {
  return Array.from({ length: cantidad }, (_, i) => mesDe(new Date(hoy.getFullYear(), hoy.getMonth() - i, 1)))
}

export function primerDia(mes: string): string {
  return `${mes}-01`
}

export function ultimoDia(mes: string): string {
  const [anio, numero] = mes.split('-').map(Number)
  return `${mes}-${String(new Date(anio, numero, 0).getDate()).padStart(2, '0')}`
}

/** «Diciembre de 2026». */
export function etiquetaMes(mes: string): string {
  const [anio, numero] = mes.split('-').map(Number)
  const texto = new Date(anio, numero - 1, 1).toLocaleDateString('es-DO', { month: 'long', year: 'numeric' })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Periodo de la URL, o null si falta, está invertido o no es de los meses que se pueden elegir. */
export function leerPeriodo(params: URLSearchParams, meses: string[]): Periodo | null {
  const desde = params.get('desde') ?? ''
  const hasta = params.get('hasta') ?? ''
  return meses.includes(desde) && meses.includes(hasta) && desde <= hasta ? { desde, hasta } : null
}
