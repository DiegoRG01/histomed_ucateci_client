/** Orden de la atención (RF-03, D5). Provisional: si el catálogo de requisitos lo cambia, se cambia solo aquí. */
export const PASOS_ATENCION = [
  { id: 'buscar', nombre: 'Buscar estudiante' },
  { id: 'datos-criticos', nombre: 'Revisar los datos críticos' },
  { id: 'registrar', nombre: 'Registrar la visita' },
  { id: 'administrar', nombre: 'Administrar medicamento, si corresponde' },
  { id: 'finalizar', nombre: 'Escribir la atención brindada y finalizar' },
] as const

/** 'terminado': todos los pasos hechos. */
export type PasoAtencion = (typeof PASOS_ATENCION)[number]['id'] | 'terminado'
