/** GET /reportes/visitas-por-mes. `mes` es «AAAA-MM»; los meses sin visitas llegan con 0 y no cuenta canceladas. */
export type VisitasPorMes = {
  mes: string
  cantidad: number
}

/** GET /reportes/medicamentos-mas-administrados, de más a menos unidades. */
export type MedicamentoMasAdministrado = {
  medicamentoId: number
  medicamentoNombre: string
  administraciones: number
  /** Suma de las cantidades administradas, en `unidadMedida`. */
  unidades: number
  unidadMedida: string
}
