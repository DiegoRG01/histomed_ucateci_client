import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createCrudHooks } from '@/lib/crud-hooks-factory'
import { isApiError, type ApiError } from '@/lib/api-client'
import type {
  ContactoEstudianteRequest,
  ContactoEstudianteResponse,
  ContactoEstudianteUpdateRequest,
  ContactoResponse,
} from '../types'
import { contactosEstudianteApi } from '../api/contactos-estudiante-api'
import { createContacto, listContactos } from '../api/contactos-api'
import { CLAVES_ESTUDIANTE } from '../query-keys'

export function useContactosEstudiante(estudianteId: number) {
  return createCrudHooks<
    ContactoEstudianteResponse,
    ContactoEstudianteRequest,
    ContactoEstudianteUpdateRequest,
    ContactoEstudianteResponse[]
  >(CLAVES_ESTUDIANTE.contactos(estudianteId), contactosEstudianteApi(estudianteId), {
    // Los contactos forman parte de los datos críticos; no afectan la aptitud para donar.
    invalidarTambien: [CLAVES_ESTUDIANTE.datosCriticos(estudianteId)],
  })
}

export type NuevoContactoEmergencia = {
  nombre: string
  telefono: string
  email?: string
  parentesco?: string
  esPrincipal: boolean
}

function normalizarNombre(nombre: string) {
  return nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function soloDigitos(telefono: string) {
  return telefono.replace(/\D/g, '')
}

function errorDeTelefono(existente: ContactoResponse): ApiError {
  const message =
    `Ese teléfono ya está registrado para «${existente.nombre}». Si es la misma persona, ` +
    'escriba su nombre igual para vincularla; si no, revise el número.'
  return {
    timestamp: new Date().toISOString(),
    status: 409,
    error: 'Conflict',
    message,
    path: '/contactos',
    fieldErrors: [{ field: 'telefono', message, rejectedValue: existente.telefono }],
  }
}

/**
 * Crea la persona o, si el teléfono ya existe con el mismo nombre, la reutiliza (p. ej. el padre
 * de dos hermanos, o un intento anterior que creó el contacto y no llegó a vincularlo).
 */
async function crearOReutilizarContacto(datos: NuevoContactoEmergencia): Promise<ContactoResponse> {
  const telefono = datos.telefono.trim()
  try {
    return await createContacto({
      nombre: datos.nombre.trim(),
      telefono,
      email: datos.email,
    })
  } catch (error) {
    if (!isApiError(error) || error.status !== 409) throw error
    const existentes = await listContactos()
    const existente =
      existentes.find((c) => c.telefono.trim() === telefono) ??
      existentes.find((c) => soloDigitos(c.telefono) === soloDigitos(telefono))
    if (!existente) throw error
    if (normalizarNombre(existente.nombre) !== normalizarNombre(datos.nombre)) {
      throw errorDeTelefono(existente)
    }
    return existente
  }
}

/**
 * Alta de un contacto de emergencia con el flujo de dos llamadas del backend (contrato fijado):
 * POST /contactos y después POST /estudiantes/{id}/contactos.
 */
export function useAgregarContactoEmergencia(estudianteId: number) {
  const queryClient = useQueryClient()
  const api = contactosEstudianteApi(estudianteId)
  return useMutation({
    mutationFn: async (datos: NuevoContactoEmergencia) => {
      const contacto = await crearOReutilizarContacto(datos)
      return api.create({
        contactoId: contacto.id,
        parentesco: datos.parentesco,
        esPrincipal: datos.esPrincipal,
      })
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: CLAVES_ESTUDIANTE.contactos(estudianteId) }),
        queryClient.invalidateQueries({ queryKey: CLAVES_ESTUDIANTE.datosCriticos(estudianteId) }),
      ]),
  })
}
