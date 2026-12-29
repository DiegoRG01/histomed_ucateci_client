import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isApiError } from '@/lib/api-client'
import { createCrudHooks } from '@/lib/crud-hooks-factory'
import { esResultadoIncierto, releerVariasVeces } from '@/lib/resultado-incierto'
import type {
  ContactoEstudianteRequest,
  ContactoEstudianteResponse,
  ContactoEstudianteUpdateRequest,
} from '../types'
import { contactosEstudianteApi } from '../api/contactos-estudiante-api'
import { createContacto } from '../api/contactos-api'
import { CLAVES_ESTUDIANTE } from '../query-keys'
import { POLITICA_LECTURA_CLINICA } from './use-datos-criticos'

export function useContactosEstudiante(estudianteId: number) {
  return createCrudHooks<
    ContactoEstudianteResponse,
    ContactoEstudianteRequest,
    ContactoEstudianteUpdateRequest,
    ContactoEstudianteResponse[]
  >(CLAVES_ESTUDIANTE.contactos(estudianteId), contactosEstudianteApi(estudianteId), {
    // Los contactos forman parte de los datos críticos; no afectan la aptitud para donar.
    invalidarTambien: [CLAVES_ESTUDIANTE.datosCriticos(estudianteId)],
    politicaLectura: POLITICA_LECTURA_CLINICA,
  })
}

export type NuevoContactoEmergencia = {
  nombre: string
  telefono: string
  email?: string
  parentesco?: string
  esPrincipal: boolean
}

/**
 * Alta de un contacto de emergencia con el flujo de dos llamadas del backend (contrato fijado):
 * POST /contactos y después POST /estudiantes/{id}/contactos. Cada estudiante tiene sus propios
 * contactos: el mismo teléfono puede estar en historias distintas, pero no dos veces en la misma.
 */
export function useAgregarContactoEmergencia(estudianteId: number) {
  const queryClient = useQueryClient()
  const api = contactosEstudianteApi(estudianteId)

  function invalidar() {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: CLAVES_ESTUDIANTE.contactos(estudianteId) }),
      queryClient.invalidateQueries({ queryKey: CLAVES_ESTUDIANTE.datosCriticos(estudianteId) }),
    ])
  }

  return useMutation({
    mutationFn: async (datos: NuevoContactoEmergencia) => {
      const contacto = await createContacto({
        nombre: datos.nombre.trim(),
        telefono: datos.telefono.trim(),
        email: datos.email,
      })
      return api.create({
        contactoId: contacto.id,
        parentesco: datos.parentesco,
        esPrincipal: datos.esPrincipal,
      })
    },
    onSuccess: invalidar,
    // 409: el teléfono ya está en esta historia y la lista en pantalla no lo muestra (se agregó desde
    // otro equipo). Se vuelve a pedir para poder editarlo y no crear otro contacto suelto al repetir.
    onError: (error) => {
      if (isApiError(error) && error.status === 409) return invalidar()
      // Quizá se guardó: la lista debe decirlo. No se espera, para que el aviso salga ya.
      if (esResultadoIncierto(error)) releerVariasVeces(invalidar)
      return undefined
    },
  })
}
