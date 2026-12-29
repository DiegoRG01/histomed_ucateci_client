/** Elemento de `alertas` en el 409 `ALERTA_CLINICA` (AlertaClinicaResponse del backend; RF-06). */
export type AlertaClinica = {
  /** Estable y opaca: solo se devuelve para confirmar. Cambia si cambia lo que se muestra. */
  clave: string
  tipo: 'ALERGIA' | 'CONDICION_PREEXISTENTE' | 'SIN_CLASIFICAR'
  /** «RG-001»; null si es un vínculo directo con el medicamento o SIN_CLASIFICAR. */
  reglaCodigo: string | null
  /** Nombre de la alergia o de la condición; null si es SIN_CLASIFICAR. */
  antecedente: string | null
  /** Solo en las alergias. */
  severidad: 'LEVE' | 'MODERADA' | 'GRAVE' | null
  /** null al registrar la visita. */
  medicamentoId: number | null
  medicamentoNombre: string | null
  /** Principio activo o grupo terapéutico; al registrar la visita, la lista separada por comas. */
  contraindicado: string | null
  recomendacion: string | null
  /** Texto listo para mostrar. */
  mensaje: string
}
