export interface EstudianteResponse {
  id: number
  matricula: string
  cedula: string
  nombre: string
  apellido: string
  fechaNacimiento: string
  sexo: string
  grupoSanguineo: string
  email: string
  telefono: string | null
  carreraId: number
  carreraNombre: string
  seguroMedicoId: number | null
  seguroMedicoNombre: string | null
}

/** Fila de GET /estudiantes: identifica al estudiante, sin datos de salud, cédula ni contacto (RNF-07). */
export type EstudianteResumenResponse = Pick<
  EstudianteResponse,
  'id' | 'matricula' | 'nombre' | 'apellido' | 'carreraNombre'
>

export type Sexo = 'M' | 'F' | 'OTRO'
export type GrupoSanguineo =
  | 'O_POS'
  | 'O_NEG'
  | 'A_POS'
  | 'A_NEG'
  | 'B_POS'
  | 'B_NEG'
  | 'AB_POS'
  | 'AB_NEG'

export type CreateEstudianteRequest = {
  matricula: string
  cedula: string
  nombre: string
  apellido: string
  fechaNacimiento: string
  sexo: Sexo
  grupoSanguineo: GrupoSanguineo
  email: string
  telefono?: string
  carreraId: number
  seguroMedicoId?: number
}

export type Severidad = 'LEVE' | 'MODERADA' | 'GRAVE'
export type TipoAlergia = 'MEDICAMENTO' | 'ALIMENTO' | 'AMBIENTAL' | 'OTRO'

// ---------------------------------------------------------------------------------------------
// Datos críticos (RF-02, C1; glosario §12)
// ---------------------------------------------------------------------------------------------

/** Alergia tal como aparece en los datos críticos. `medicamento` es el nombre del medicamento vinculado. */
export interface AlergiaCritica {
  nombre: string
  tipo: TipoAlergia | null
  severidad: Severidad | null
  medicamento: string | null
}

export interface CondicionCritica {
  nombre: string
  esCronica: boolean | null
}

export interface ContactoEmergencia {
  nombre: string
  parentesco: string | null
  telefono: string
  esPrincipal: boolean
}

/**
 * GET /estudiantes/{id}/datos-criticos y GET /carne/{token}: tipo de sangre, todas las alergias, todas
 * las condiciones preexistentes y todos los contactos de emergencia, con el principal primero.
 */
export interface DatosCriticosResponse {
  estudianteId: number
  matricula: string
  nombreCompleto: string
  grupoSanguineo: GrupoSanguineo | null
  /** Cómo se muestra el tipo de sangre (p. ej. «O-»). */
  grupoSanguineoEtiqueta: string | null
  alergias: AlergiaCritica[]
  condicionesPreexistentes: CondicionCritica[]
  contactosEmergencia: ContactoEmergencia[]
}

/** GET /estudiantes/{id}/aptitud-donacion (valor agregado: campañas de donación). */
export interface AptitudDonacion {
  apto: boolean
  motivos: string[]
}

// ---------------------------------------------------------------------------------------------
// Alergias (RF-01, D4: se eligen del catálogo)
// ---------------------------------------------------------------------------------------------

/** Catálogo de alergias: GET /alergias. */
export type AlergiaCatalogo = {
  id: number
  nombre: string
  tipoAlergia: TipoAlergia
  medicamentoId: number | null
  activo: boolean | null
}

/** Cuerpo de POST y PUT /estudiantes/{id}/alergias. */
export type AlergiaEstudianteRequest = {
  alergiaId: number
  severidad: Severidad
  medicamentoId?: number
  impideDonacionOverride?: boolean | null
}

export type AlergiaEstudianteResponse = {
  id: number
  estudianteId: number
  alergiaId: number
  alergiaNombre: string
  tipoAlergia: TipoAlergia
  severidad: Severidad
  medicamentoId: number | null
  medicamentoNombre: string | null
  impideDonacionOverride: boolean | null
  /** true: este antecedente no puede generar ninguna alerta. Ausente (API anterior a B04) = false. */
  sinReglas?: boolean
}

// ---------------------------------------------------------------------------------------------
// Condiciones preexistentes (D-12: unifica enfermedades y condiciones físicas)
// ---------------------------------------------------------------------------------------------

/** Catálogo de condiciones preexistentes: GET /condiciones-preexistentes. */
export type CondicionPreexistenteCatalogo = {
  id: number
  nombre: string
  descripcion: string | null
  esCronica: boolean | null
  /** Se conserva de D-12: la aptitud para donar lo usa. */
  impideDonacionSangre?: boolean | null
  activo: boolean | null
}

/** Cuerpo de POST y PUT /estudiantes/{id}/condiciones-preexistentes. */
export type CondicionPreexistenteEstudianteRequest = {
  condicionId: number
  fechaDiagnostico?: string | null
  impideDonacionOverride?: boolean | null
}

export type CondicionPreexistenteEstudianteResponse = {
  id: number
  estudianteId: number
  condicionId: number
  condicionNombre: string
  esCronica: boolean | null
  /** Valor del catálogo; `impideDonacionOverride`, si no es nulo, lo sustituye para este estudiante. */
  impideDonacionSangre?: boolean | null
  fechaDiagnostico: string | null
  impideDonacionOverride: boolean | null
  activo: boolean | null
  /** true: este antecedente no puede generar ninguna alerta. Ausente (API anterior a B04) = false. */
  sinReglas?: boolean
}

// ---------------------------------------------------------------------------------------------
// Medicamentos habituales y médico de referencia (se conservan; decisión del usuario)
// ---------------------------------------------------------------------------------------------

export type MedicamentoHabitualRequest = { medicamentoId: number; dosis?: string; frecuencia?: string }
export type MedicamentoHabitualResponse = {
  id: number
  estudianteId: number
  medicamentoId: number
  medicamentoNombre: string
  dosis: string | null
  frecuencia: string | null
}

export type MedicoReferenciaRequest = {
  nombre: string
  especialidad?: string
  telefono?: string
  hospitalClinica?: string
}
export type MedicoReferenciaResponse = {
  id: number
  nombre: string
  especialidad: string | null
  telefono: string | null
  hospitalClinica: string | null
  estudianteId: number
}

// ---------------------------------------------------------------------------------------------
// Contactos de emergencia (flujo de dos llamadas del backend; el PUT edita todo)
// ---------------------------------------------------------------------------------------------

/** POST /contactos: primer paso del alta de un contacto de emergencia. */
export type ContactoRequest = { nombre: string; telefono: string; email?: string }
export type ContactoResponse = { id: number; nombre: string; telefono: string; email: string | null }

/** POST /estudiantes/{id}/contactos: segundo paso, vincula el contacto al estudiante. */
export type ContactoEstudianteRequest = { contactoId: number; parentesco?: string; esPrincipal?: boolean }

/** PUT /estudiantes/{id}/contactos/{id}: edita los datos del contacto y su vínculo con el estudiante. */
export type ContactoEstudianteUpdateRequest = {
  nombre: string
  telefono: string
  email?: string
  parentesco?: string
  esPrincipal: boolean
}

export type ContactoEstudianteResponse = {
  id: number
  estudianteId: number
  contactoId: number
  contactoNombre: string
  contactoTelefono: string
  contactoEmail: string | null
  parentesco: string | null
  esPrincipal: boolean
}
