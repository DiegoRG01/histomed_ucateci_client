import { apiClient } from '@/lib/api-client'
import type { PageResponse } from '@/types/pagination'
import { aParametros, type FiltrosBitacora } from '../filtros'
import type { RegistroAuditoria } from '../types'

const FILAS_POR_PAGINA = 20

/** Consulta de la bitácora (RF-08, contratos §7). No añade filas en ella. */
export function buscarEnBitacora(filtros: FiltrosBitacora, pagina: number) {
  return apiClient
    .get<PageResponse<RegistroAuditoria>>('/auditoria', {
      // El id desempata filas de la misma fecha: sin él, una fila podría repetirse o faltar entre páginas.
      params: { ...aParametros(filtros), page: pagina, size: FILAS_POR_PAGINA, sort: ['fechaHora,desc', 'id,desc'] },
      // Spring espera sort=…&sort=…; axios enviaría sort[]=…
      paramsSerializer: { indexes: null },
    })
    .then((r) => r.data)
}

function nombrePorDefecto(): string {
  const hoy = new Date()
  const mes = String(hoy.getMonth() + 1).padStart(2, '0')
  const dia = String(hoy.getDate()).padStart(2, '0')
  return `bitacora_${hoy.getFullYear()}-${mes}-${dia}.csv`
}

/** Más que el tiempo máximo de las demás peticiones: la exportación puede traer 50 000 filas. */
const TIEMPO_MAXIMO_EXPORTACION_MS = 120_000

/**
 * La bitácora en CSV con los mismos filtros, sin paginar (LINEAMIENTOS §7, punto 3). Se recibe como `blob` para
 * conservar la marca que Excel necesita para los acentos.
 */
export function exportarBitacora(filtros: FiltrosBitacora) {
  return apiClient
    .get<Blob>('/auditoria/exportacion', {
      params: aParametros(filtros),
      responseType: 'blob',
      timeout: TIEMPO_MAXIMO_EXPORTACION_MS,
    })
    .then((r) => {
      const cabecera = String(r.headers['content-disposition'] ?? '')
      return { contenido: r.data, nombre: /filename="?([^";]+)"?/i.exec(cabecera)?.[1] ?? nombrePorDefecto() }
    })
}
