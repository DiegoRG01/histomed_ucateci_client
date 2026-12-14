import { apiClient } from '@/lib/api-client'
import type { ContactoRequest, ContactoResponse } from '../types'

/** Primer paso del alta de un contacto de emergencia: crea la persona (POST /contactos). */
export function createContacto(body: ContactoRequest) {
  return apiClient.post<ContactoResponse>('/contactos', body).then((r) => r.data)
}

/**
 * Contactos ya registrados. Solo se consulta cuando el alta choca con un teléfono existente, para
 * vincular a la misma persona (p. ej. el padre de dos hermanos) en lugar de duplicarla.
 */
export function listContactos() {
  return apiClient.get<ContactoResponse[]>('/contactos').then((r) => r.data)
}
