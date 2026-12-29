import type { Role } from '@/types/role'

/**
 * Respuesta del backend (UsuarioResponse, contratos §13). `roles` llega vacía si la cuenta se quedó sin un rol válido.
 * `habilitado` indica si la cuenta puede iniciar sesión; `activo` es el borrado lógico de la fila y no se usa para el
 * estado.
 */
export type UsuarioResponse = {
  id: number
  username: string
  nombreCompleto: string
  email: string
  roles: string[]
  habilitado?: boolean | null
  activo?: boolean | null
  estudianteId?: number | null
  estudianteMatricula?: string | null
  estudianteNombre?: string | null
}

/** Usuario tal como lo ve la interfaz: sus roles y su estado de habilitación (RF-07, D-07, D-17). */
export type Usuario = {
  id: number
  username: string
  nombreCompleto: string
  email: string
  /** En el orden de ROLES. Vacía si no tiene ninguno válido (por ejemplo, una cuenta con un rol del diseño anterior). */
  roles: Role[]
  /** false si administración desactivó la cuenta: no puede iniciar sesión hasta que la reactive. */
  habilitado: boolean
  estudianteId: number | null
  estudianteMatricula: string | null
  /** Nombre del estudiante vinculado: puede no ser el de la cuenta (`nombreCompleto`). */
  estudianteNombre: string | null
}

/**
 * POST /usuarios. `estudianteId` es obligatorio si `roles` incluye ESTUDIANTE, y entonces el backend fuerza usuario =
 * matrícula; sin ese rol va en null.
 */
export type CreateUsuarioRequest = {
  username: string
  password: string
  nombreCompleto: string
  email: string
  /** Al menos uno (RF-07). */
  roles: Role[]
  estudianteId: number | null
}

/**
 * PUT /usuarios/{id} (UsuarioUpdateRequest, SEC-08). `roles` sustituye a todos los que tenía la cuenta: hay que enviarlos
 * todos. El nombre de usuario no se edita. La contraseña solo se envía si administración escribe una nueva.
 */
export type UpdateUsuarioRequest = {
  nombreCompleto: string
  email: string
  roles: Role[]
  estudianteId: number | null
  password?: string
}

/**
 * GET /usuarios/estudiantes-vinculables (SEC-08). Solo datos de identificación, sin ningún dato
 * clínico (D-05, D-07). El backend solo devuelve estudiantes sin cuenta; `tieneCuenta` es opcional
 * y hoy no llega.
 */
export type EstudianteVinculable = {
  id: number
  matricula: string
  nombreCompleto: string
  tieneCuenta?: boolean | null
}
