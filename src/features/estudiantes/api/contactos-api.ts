import { apiClient } from '@/lib/api-client'
import type { ContactoRequest, ContactoResponse } from '../types'

/** Primer paso del alta de un contacto de emergencia: crea la persona (POST /contactos). */
export function createContacto(body: ContactoRequest) {
  return apiClient.post<ContactoResponse>('/contactos', body).then((r) => r.data)
}
