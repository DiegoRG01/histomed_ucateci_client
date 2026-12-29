import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { releerAlGuardar } from '@/lib/resultado-incierto'
import { isRole } from '@/types/role'
import type { PageResponse } from '@/types/pagination'
import type {
  CreateUsuarioRequest,
  EstudianteVinculable,
  UpdateUsuarioRequest,
  Usuario,
  UsuarioResponse,
} from '../types'

const BASE = '/usuarios'

/** Normaliza la respuesta del backend: un solo rol (con respaldo en `roles`) y el estado `habilitado`. */
function aUsuario(r: UsuarioResponse): Usuario {
  const rol = r.rol ?? r.roles?.[0] ?? null
  return {
    id: r.id,
    username: r.username,
    nombreCompleto: r.nombreCompleto,
    email: r.email,
    rol: isRole(rol) ? rol : null,
    habilitado: r.habilitado !== false,
    estudianteId: r.estudianteId ?? null,
    estudianteMatricula: r.estudianteMatricula ?? null,
    estudianteNombre: r.estudianteNombre ?? null,
  }
}

const usuariosApi = {
  list: () => apiClient.get<UsuarioResponse[]>(BASE).then((r) => r.data.map(aUsuario)),
  create: (body: CreateUsuarioRequest) =>
    apiClient.post<UsuarioResponse>(BASE, body).then((r) => aUsuario(r.data)),
  update: (id: number, body: UpdateUsuarioRequest) =>
    apiClient.put<UsuarioResponse>(`${BASE}/${id}`, body).then((r) => aUsuario(r.data)),
  desactivar: (id: number) => apiClient.patch(`${BASE}/${id}/desactivar`).then(() => undefined),
  activar: (id: number) => apiClient.patch(`${BASE}/${id}/activar`).then(() => undefined),
  estudiantesVinculables: (filtro: string) =>
    apiClient
      .get<PageResponse<EstudianteVinculable> | EstudianteVinculable[]>(
        `${BASE}/estudiantes-vinculables`,
        { params: { filtro, page: 0, size: 10 } },
      )
      // El backend puede responder una página o un arreglo plano; la interfaz solo ve el arreglo.
      .then((r) => (Array.isArray(r.data) ? r.data : (r.data?.content ?? []))),
}

export function useUsuarios() {
  return useQuery({ queryKey: ['usuarios', 'list'], queryFn: usuariosApi.list })
}

export function useCreateUsuario() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: usuariosApi.create,
    ...releerAlGuardar(() => qc.invalidateQueries({ queryKey: ['usuarios'] })),
  })
}

export function useUpdateUsuario() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UpdateUsuarioRequest }) =>
      usuariosApi.update(id, body),
    ...releerAlGuardar(() => qc.invalidateQueries({ queryKey: ['usuarios'] })),
  })
}

/** PATCH /usuarios/{id}/desactivar: la cuenta deja de poder iniciar sesión y sus tokens se revocan. */
export function useDesactivarUsuario() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: usuariosApi.desactivar,
    ...releerAlGuardar(() => qc.invalidateQueries({ queryKey: ['usuarios'] })),
  })
}

/** PATCH /usuarios/{id}/activar. */
export function useActivarUsuario() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: usuariosApi.activar,
    ...releerAlGuardar(() => qc.invalidateQueries({ queryKey: ['usuarios'] })),
  })
}

/**
 * Búsqueda de estudiantes por nombre o matrícula para vincular una cuenta ESTUDIANTE (D-07). Solo
 * datos de identificación. Se activa con al menos 2 caracteres.
 */
export function useEstudiantesVinculables(filtro: string) {
  const trimmed = filtro.trim()
  return useQuery({
    queryKey: ['usuarios', 'estudiantes-vinculables', trimmed],
    queryFn: () => usuariosApi.estudiantesVinculables(trimmed),
    enabled: trimmed.length >= 2,
  })
}
