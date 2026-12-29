export type AccionAuditoria = 'LECTURA' | 'CREAR' | 'ACTUALIZAR' | 'ELIMINAR' | 'ACCESO_DENEGADO'
export type ResultadoAuditoria = 'PERMITIDO' | 'DENEGADO' | 'FALLIDO'

/** Fila de GET /auditoria. Acción, resultado y recurso son texto: un valor nuevo del servidor se muestra tal cual. */
export type RegistroAuditoria = {
  id: number
  fechaHora: string
  usuario: string | null
  rol: string | null
  accion: string
  resultado: string
  recurso: string
  entidadId: number | null
  estudianteId: number | null
  estudianteMatricula: string | null
  metodoHttp: string | null
  ruta: string | null
  detalle: string | null
}
