import { puede, type Permiso } from '@/app/permissions'
import { useAuth } from './useAuth'

export function usePermiso(permiso: Permiso): boolean {
  const { user } = useAuth()
  return puede(user?.rol, permiso)
}
