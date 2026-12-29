import type { ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { AccesoDenegado } from '@/components/shared/AccesoDenegado'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { useRegistrarIntentoDenegado } from '@/hooks/use-registrar-intento-denegado'
import type { Permiso } from '@/app/permissions'
import { SONDAS_DENEGACION } from '@/app/sondas-denegacion'

/** Página denegada: deja el intento en la bitácora (una petición, la única excepción a «no pedir lo prohibido»). */
function PaginaDenegada({ permiso }: { permiso: Permiso }) {
  const params = useParams()
  useRegistrarIntentoDenegado(SONDAS_DENEGACION[permiso](params))
  return <AccesoDenegado />
}

/**
 * Protege una ruta con un permiso de PERMISOS. Si ningún rol de la cuenta lo tiene, muestra AccesoDenegado en el
 * sitio (sin redirigir: no hay bucles posibles). La página prohibida no se monta; solo sale una petición, para que el
 * servidor registre el intento (RF-08).
 */
export function RoleGuard({ permiso, children }: { permiso: Permiso; children: ReactNode }) {
  const permitido = usePermiso(permiso)
  return permitido ? <>{children}</> : <PaginaDenegada permiso={permiso} />
}
