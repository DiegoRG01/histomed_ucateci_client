import type { Role } from '@/types/role'

/**
 * Respuesta del backend (UsuarioResponse, SEC-08). `rol` es el contrato fijado; `roles` es el arreglo
 * de un elemento que el backend mantiene durante la transición. `habilitado` indica si la cuenta
 * puede iniciar sesión; `activo` es el borrado lógico de la fila y no se usa para el estado.
 */
export type UsuarioResponse = {
  id: number
  username: string
  nombreCompleto: string
  email: string
  rol?: string | null
  roles?: string[] | null
  habilitado?: boolean | null
  activo?: boolean | null
  estudianteId?: number | null
  estudianteMatricula?: string | null
  estudianteNombre?: string | null
}

/** Usuario tal como lo ve la interfaz: un solo rol y su estado de habilitación (RF-07, D-07). */
export type Usuario = {
  id: number
  username: string
  nombreCompleto: string
  email: string
  /** null si el backend envía un rol que ya no existe (por ejemplo, uno del diseño anterior). */
  rol: Role | null
  /** false si administración desactivó la cuenta: no puede iniciar sesión hasta que la reactive. */
  habilitado: boolean
  estudianteId: number | null
  estudianteMatricula: string | null
  estudianteNombre: string | null
}

/** POST /usuarios. Para el rol ESTUDIANTE, `estudianteId` es obligatorio y el backend fuerza usuario = matrícula. */
export type CreateUsuarioRequest = {
  username: string
  password: string
  nombreCompleto: string
  email: string
  /** Rol único del usuario (contrato fijado: un rol por usuario, RF-07). */
  rol: Role
  estudianteId: number | null
}

/**
 * PUT /usuarios/{id} (UsuarioUpdateRequest, SEC-08). El nombre de usuario no se edita. La contraseña
 * solo se envía si administración escribe una nueva.
 */
export type UpdateUsuarioRequest = {
  nombreCompleto: string
  email: string
  rol: Role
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
