import { z } from 'zod/v4'

const MSG = {
  participante: 'Escriba el código numérico de la persona, sin su nombre.',
  casos:
    'Escriba los números de caso en el orden del sorteo, separados por comas (por ejemplo, 12, 5, 8).',
} as const

/** Hasta tres cifras: así no cabe una matrícula. */
const NUMERO = /^\d{1,3}$/

/** «05» y «5» son el mismo número: se guarda sin ceros para no contar dos veces a una persona ni un caso. */
export function sinCeros(numero: string) {
  return String(Number(numero))
}

/** Los casos tal como se escribieron, separados por comas o espacios. */
export function separarCasos(texto: string): string[] {
  return texto
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((caso) => (NUMERO.test(caso) ? sinCeros(caso) : caso))
}

/** `usados`: casos ya medidos en este navegador, también los anulados (la persona ya los vio). */
export function sesionSchema(usados: readonly string[]) {
  return z.object({
    participante: z.string().trim().regex(NUMERO, MSG.participante),
    casos: z.string().superRefine((texto, ctx) => {
      const casos = separarCasos(texto)
      if (casos.length === 0 || !casos.every((caso) => NUMERO.test(caso))) {
        ctx.addIssue({ code: 'custom', message: MSG.casos })
        return
      }
      const repetido = casos.find((caso, i) => usados.includes(caso) || casos.indexOf(caso) !== i)
      if (repetido !== undefined) {
        ctx.addIssue({
          code: 'custom',
          message: `El caso ${repetido} ya se usó: cada consulta lleva un caso nuevo.`,
        })
      }
    }),
  })
}

export type SesionFormValues = z.infer<ReturnType<typeof sesionSchema>>
