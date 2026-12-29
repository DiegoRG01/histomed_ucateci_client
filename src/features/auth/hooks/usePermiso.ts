import { puede, type Permiso } from '@/app/permissions'
import { useAuth } from './useAuth'

/** Verdadero si alguno de los roles de la cuenta tiene el permiso. */
export function usePermiso(permiso: Permiso): boolean {
  const { user } = useAuth()
  return puede(user?.roles, permiso)
}
