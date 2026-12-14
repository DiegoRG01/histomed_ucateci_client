import type { ReactNode } from 'react'
import { AccesoDenegado } from '@/components/shared/AccesoDenegado'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import type { Permiso } from '@/app/permissions'

/**
 * Protege una ruta con un permiso de PERMISOS. Si el rol no lo tiene, muestra
 * AccesoDenegado en el sitio (sin redirigir: no hay bucles posibles).
 */
export function RoleGuard({ permiso, children }: { permiso: Permiso; children: ReactNode }) {
  const permitido = usePermiso(permiso)
  return permitido ? <>{children}</> : <AccesoDenegado />
}
