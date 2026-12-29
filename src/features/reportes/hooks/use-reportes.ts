import { useQuery } from '@tanstack/react-query'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { getMedicamentosMasAdministrados, getVisitasPorMes } from '../api/reportes-api'
import type { Periodo } from '../periodo'
import { CLAVES_REPORTES } from '../query-keys'

// Reportes agregados, solo de administración (§3). Sin periodo, o con otro rol, no se pide nada: cada denegación deja
// una fila en la bitácora (RF-08).

export function useVisitasPorMes(periodo: Periodo | null) {
  const permitido = usePermiso('reportes')
  return useQuery({
    queryKey: CLAVES_REPORTES.visitasPorMes(periodo),
    queryFn: () => getVisitasPorMes(periodo as Periodo),
    enabled: permitido && periodo !== null,
  })
}

export function useMedicamentosMasAdministrados(periodo: Periodo | null) {
  const permitido = usePermiso('reportes')
  return useQuery({
    queryKey: CLAVES_REPORTES.medicamentos(periodo),
    queryFn: () => getMedicamentosMasAdministrados(periodo as Periodo),
    enabled: permitido && periodo !== null,
  })
}
