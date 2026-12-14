import { useQuery } from '@tanstack/react-query'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { CLAVES_INVENTARIO } from '@/features/inventario/query-keys'
import {
  getAlertasExistenciaMinima,
  getDistribucionGrupoSanguineo,
  getVisitasPorCarrera,
  getTotalEstudiantes,
} from '../api/dashboard-api'

// Cada consulta solo se lanza si el rol puede llamar a su endpoint (§3). Además de no
// montar el widget, esto evita peticiones denegadas que llenarían la bitácora (RF-08).

/** Alertas de existencia mínima de almacén. Un movimiento invalida esta clave (CINV-03). */
export function useAlertasExistenciaMinima() {
  const enabled = usePermiso('alertasExistenciaMinima')
  return useQuery({
    queryKey: CLAVES_INVENTARIO.alertasExistenciaMinima,
    queryFn: getAlertasExistenciaMinima,
    enabled,
  })
}

export function useDistribucionGrupoSanguineo() {
  const enabled = usePermiso('reportes')
  return useQuery({
    queryKey: ['dashboard', 'distribucion-grupo-sanguineo'],
    queryFn: getDistribucionGrupoSanguineo,
    enabled,
  })
}

export function useVisitasPorCarrera() {
  const enabled = usePermiso('reportes')
  return useQuery({
    queryKey: ['dashboard', 'visitas-por-carrera'],
    queryFn: getVisitasPorCarrera,
    enabled,
  })
}

export function useTotalEstudiantes() {
  const enabled = usePermiso('estudiantesBuscarVer')
  return useQuery({
    queryKey: ['dashboard', 'total-estudiantes'],
    queryFn: getTotalEstudiantes,
    enabled,
  })
}
