import type { GrupoSanguineo, Severidad, Sexo, TipoAlergia } from './types'

/** Cómo se muestra el tipo de sangre (glosario §12: «tipo de sangre»). */
export const TIPO_SANGRE_LABELS: Record<GrupoSanguineo, string> = {
  O_POS: 'O+',
  O_NEG: 'O-',
  A_POS: 'A+',
  A_NEG: 'A-',
  B_POS: 'B+',
  B_NEG: 'B-',
  AB_POS: 'AB+',
  AB_NEG: 'AB-',
}

/** Orden en que se ofrecen los tipos de sangre en los formularios. */
export const TIPOS_SANGRE: GrupoSanguineo[] = [
  'O_POS',
  'O_NEG',
  'A_POS',
  'A_NEG',
  'B_POS',
  'B_NEG',
  'AB_POS',
  'AB_NEG',
]

export function etiquetaTipoSangre(valor: string | null | undefined): string {
  if (!valor) return '—'
  return TIPO_SANGRE_LABELS[valor as GrupoSanguineo] ?? valor
}

export const SEVERIDADES: Severidad[] = ['LEVE', 'MODERADA', 'GRAVE']

export const SEVERIDAD_LABELS: Record<Severidad, string> = {
  LEVE: 'Leve',
  MODERADA: 'Moderada',
  GRAVE: 'Grave',
}

export const TIPO_ALERGIA_LABELS: Record<TipoAlergia, string> = {
  MEDICAMENTO: 'Medicamento',
  ALIMENTO: 'Alimento',
  AMBIENTAL: 'Ambiental',
  OTRO: 'Otro',
}

export const SEXOS: Sexo[] = ['M', 'F', 'OTRO']

export const SEXO_LABELS: Record<Sexo, string> = {
  M: 'Masculino',
  F: 'Femenino',
  OTRO: 'Otro',
}
