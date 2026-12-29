/**
 * Claves de React Query del portal del estudiante. El id sale de los datos críticos y nunca se envía: si administración
 * vincula la cuenta a otro registro con la página abierta, evita mostrar los contactos o las visitas del anterior.
 */
export const CLAVES_MI_HISTORIA = {
  datosCriticos: ['mi-historia', 'datos-criticos'] as const,
  contactos: ['mi-historia', 'contactos'] as const,
  contactosDe: (estudianteId: number) => ['mi-historia', 'contactos', estudianteId] as const,
  visitasDe: (estudianteId: number, pagina: number) => ['mi-historia', 'visitas', estudianteId, pagina] as const,
}
